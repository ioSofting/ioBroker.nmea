import { mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

/** EMODnet Bathymetry: the seas of Europe, the North Atlantic and the Caribbean, without an API key */
const EMODNET_WCS = 'https://ows.emodnet-bathymetry.eu/wcs';
const COVERAGE = { south: 11, north: 90, west: -70.5, east: 43 };

/** A tile has so many cells in both directions */
const TILE = 480;
/** The number of a cell where nothing is known */
const UNKNOWN = -32768;
/** Decimeters: the depths fit into 16 bits, deeper than 3 km is all the same */
const PER_METER = 10;

const TIMEOUT_MS = 45_000;
/** The depths change with a new edition, every two years */
const CACHE_MS = 365 * 24 * 3_600_000;
/** About 200 kB each */
const MAX_FILES = 500;
/** 460 kB each */
const MAX_TILES = 150;

export type GridLevel = 'fine' | 'coarse';

/** What a level of the grid is made of: fine cells are about 100 m wide, coarse ones 0.5 NM */
const LEVELS: Record<GridLevel, { cellsPerDegree: number; scale: string }> = {
    fine: { cellsPerDegree: 960, scale: '' },
    coarse: { cellsPerDegree: 120, scale: '&scalefactor=0.125' },
};

/** Depths in cells of the same size in degrees; column 0 is at 180° W, row 0 at the north pole */
export interface DepthGrid {
    readonly cellsPerDegree: number;
    /**
     * The depth of a cell, m: negative on land; NaN: unknown or not loaded
     *
     * @param col column
     * @param row row
     */
    depth: (col: number, row: number) => number;
    /**
     * Are the depths around a cell loaded?
     *
     * @param col column
     * @param row row
     * @param margin cells in every direction
     */
    isReady: (col: number, row: number, margin: number) => boolean;
    /** Loads the depths around a cell */
    prepare: (col: number, row: number, margin: number) => Promise<void>;
}

/** The depths cannot be loaded, e.g. without internet */
export class DepthsNotAvailable extends Error {}

/** The fields of a GeoTIFF file that are needed */
const TAG = {
    width: 256,
    height: 257,
    bits: 258,
    compression: 259,
    stripOffsets: 273,
    rowsPerStrip: 278,
    tileWidth: 322,
    tileHeight: 323,
    tileOffsets: 324,
    sampleFormat: 339,
    transform: 34264,
} as const;

export interface Raster {
    width: number;
    height: number;
    /** The corner in the north west, degrees */
    west: number;
    north: number;
    /** The heights in m, row by row from the north */
    data: Float32Array;
}

/**
 * Reads the GeoTIFF of the server: one band of 32 bit floating point numbers without compression
 *
 * @param file the content of the file
 */
export function readGeoTiff(file: Buffer): Raster {
    const order = file.toString('latin1', 0, 2);
    if (order !== 'MM' && order !== 'II') {
        throw new Error(`no TIFF file: ${file.toString('utf8', 0, 200).replace(/\s+/g, ' ')}`);
    }
    const big = order === 'MM';
    const u16 = (at: number): number => (big ? file.readUInt16BE(at) : file.readUInt16LE(at));
    const u32 = (at: number): number => (big ? file.readUInt32BE(at) : file.readUInt32LE(at));
    const f64 = (at: number): number => (big ? file.readDoubleBE(at) : file.readDoubleLE(at));
    const f32 = (at: number): number => (big ? file.readFloatBE(at) : file.readFloatLE(at));

    const tags = new Map<number, number[]>();
    const start = u32(4);
    for (let i = 0; i < u16(start); i++) {
        const at = start + 2 + i * 12;
        const type = u16(at + 2);
        const count = u32(at + 4);
        const size = type === 3 ? 2 : type === 4 ? 4 : type === 12 ? 8 : 0;
        if (size) {
            const from = size * count <= 4 ? at + 8 : u32(at + 8);
            const read = type === 3 ? u16 : type === 4 ? u32 : f64;
            tags.set(
                u16(at),
                Array.from({ length: count }, (_v, n) => read(from + n * size)),
            );
        }
    }
    const width = tags.get(TAG.width)?.[0] || 0;
    const height = tags.get(TAG.height)?.[0] || 0;
    const transform = tags.get(TAG.transform);
    if (
        !width ||
        !height ||
        !transform ||
        tags.get(TAG.bits)?.[0] !== 32 ||
        tags.get(TAG.sampleFormat)?.[0] !== 3 ||
        (tags.get(TAG.compression)?.[0] ?? 1) !== 1
    ) {
        throw new Error('unknown format of the depths');
    }
    const data = new Float32Array(width * height).fill(NaN);
    // the file consists of blocks: tiles or strips over the whole width
    const isTiled = tags.has(TAG.tileOffsets);
    const blockWidth = (isTiled && tags.get(TAG.tileWidth)?.[0]) || width;
    const blockHeight = tags.get(isTiled ? TAG.tileHeight : TAG.rowsPerStrip)?.[0] || height;
    const across = Math.ceil(width / blockWidth);
    (tags.get(isTiled ? TAG.tileOffsets : TAG.stripOffsets) || []).forEach((offset, block) => {
        const x0 = (block % across) * blockWidth;
        const y0 = Math.floor(block / across) * blockHeight;
        for (let y = 0; y < blockHeight && y0 + y < height; y++) {
            for (let x = 0; x < blockWidth && x0 + x < width; x++) {
                data[(y0 + y) * width + x0 + x] = f32(offset + (y * blockWidth + x) * 4);
            }
        }
    });
    return { width, height, west: transform[3], north: transform[7], data };
}

/**
 * The depths of the sea charts, loaded in tiles as they are needed. A loaded tile stays on the disk, so a route in
 * known waters needs no internet.
 */
export class EmodnetGrid implements DepthGrid {
    readonly cellsPerDegree: number;

    private readonly tiles = new Map<number, Int16Array>();

    private readonly loading = new Map<number, Promise<void>>();

    private last: { key: number; tile: Int16Array } | null = null;

    /**
     * @param level how fine
     * @param folder where the tiles are kept; empty: only in the memory
     * @param download loads a URL
     */
    constructor(
        private readonly level: GridLevel,
        private readonly folder: string,
        private readonly download: (url: string) => Promise<Buffer> = EmodnetGrid.fetch,
    ) {
        this.cellsPerDegree = LEVELS[level].cellsPerDegree;
        if (folder) {
            mkdirSync(folder, { recursive: true });
            this.cleanUp();
        }
    }

    private static async fetch(this: void, url: string): Promise<Buffer> {
        const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return Buffer.from(await response.arrayBuffer());
    }

    private static key(col: number, row: number): number {
        return Math.floor(row / TILE) * 1000 + Math.floor(col / TILE);
    }

    depth(col: number, row: number): number {
        const key = EmodnetGrid.key(col, row);
        let last = this.last;
        if (last?.key !== key) {
            const tile = this.tiles.get(key);
            if (!tile) {
                return NaN;
            }
            last = { key, tile };
            this.last = last;
        }
        const value = last.tile[(row % TILE) * TILE + (col % TILE)];
        return value === UNKNOWN ? NaN : value / PER_METER;
    }

    private static around(col: number, row: number, margin: number): number[] {
        const keys = new Set<number>();
        for (const c of [col - margin, col + margin]) {
            for (const r of [row - margin, row + margin]) {
                keys.add(EmodnetGrid.key(c, r));
            }
        }
        return [...keys];
    }

    isReady(col: number, row: number, margin: number): boolean {
        const x = col % TILE;
        const y = row % TILE;
        if (x >= margin && y >= margin && x < TILE - margin && y < TILE - margin) {
            return this.tiles.has(EmodnetGrid.key(col, row));
        }
        return EmodnetGrid.around(col, row, margin).every(key => this.tiles.has(key));
    }

    async prepare(col: number, row: number, margin: number): Promise<void> {
        await Promise.all(
            EmodnetGrid.around(col, row, margin)
                .filter(key => !this.tiles.has(key))
                .map(key => {
                    let loading = this.loading.get(key);
                    if (!loading) {
                        loading = this.load(key).finally(() => this.loading.delete(key));
                        this.loading.set(key, loading);
                    }
                    return loading;
                }),
        );
    }

    /** Forgets the tiles in the memory */
    clear(): void {
        this.tiles.clear();
        this.last = null;
    }

    private keep(key: number, tile: Int16Array): void {
        this.tiles.set(key, tile);
        if (this.tiles.size > MAX_TILES) {
            this.tiles.delete(this.tiles.keys().next().value!);
        }
    }

    private async load(key: number): Promise<void> {
        const degrees = TILE / this.cellsPerDegree;
        const north = 90 - Math.floor(key / 1000) * degrees;
        const west = (key % 1000) * degrees - 180;
        const box = {
            south: Math.max(north - degrees, COVERAGE.south),
            north: Math.min(north, COVERAGE.north),
            west: Math.max(west, COVERAGE.west),
            east: Math.min(west + degrees, COVERAGE.east),
        };
        const tile = new Int16Array(TILE * TILE).fill(UNKNOWN);
        if (box.south >= box.north || box.west >= box.east) {
            this.keep(key, tile);
            return;
        }
        const file = this.folder && join(this.folder, `${this.level}_${key}.gz`);
        const old = file ? await EmodnetGrid.readFile(file) : null;
        if (old?.isFresh) {
            this.keep(key, old.tile);
            return;
        }
        try {
            const raster = readGeoTiff(
                await this.download(
                    `${EMODNET_WCS}?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean` +
                        `&format=image/tiff&subset=Lat(${box.south},${box.north})&subset=Long(${box.west},${box.east})${
                            LEVELS[this.level].scale
                        }`,
                ),
            );
            const x0 = Math.round((raster.west - west) * this.cellsPerDegree);
            const y0 = Math.round((north - raster.north) * this.cellsPerDegree);
            for (let y = 0; y < raster.height; y++) {
                for (let x = 0; x < raster.width; x++) {
                    const height = raster.data[y * raster.width + x];
                    if (Number.isFinite(height) && y0 + y >= 0 && y0 + y < TILE && x0 + x >= 0 && x0 + x < TILE) {
                        // rounded to the shallower side: 2.99 m are not 3 m
                        const depth = Math.floor(-height * PER_METER + 0.001);
                        tile[(y0 + y) * TILE + x0 + x] = Math.max(-32000, Math.min(32000, depth));
                    }
                }
            }
        } catch (e) {
            if (old) {
                // no internet: the last edition is better than nothing
                this.keep(key, old.tile);
                return;
            }
            throw new DepthsNotAvailable((e as Error).message);
        }
        this.keep(key, tile);
        if (file) {
            await writeFile(file, gzipSync(Buffer.from(tile.buffer))).catch(() => {
                // it is loaded again the next time
            });
        }
    }

    private static async readFile(file: string): Promise<{ tile: Int16Array; isFresh: boolean } | null> {
        try {
            const bytes = gunzipSync(await readFile(file));
            if (bytes.length !== TILE * TILE * 2) {
                return null;
            }
            const tile = new Int16Array(TILE * TILE);
            Buffer.from(tile.buffer).set(bytes);
            return { tile, isFresh: Date.now() - (await stat(file)).mtimeMs < CACHE_MS };
        } catch {
            return null;
        }
    }

    /** Deletes the oldest tiles if there are too many */
    private cleanUp(): void {
        try {
            readdirSync(this.folder)
                .filter(name => name.startsWith(`${this.level}_`) && name.endsWith('.gz'))
                .map(name => join(this.folder, name))
                .map(name => ({ name, time: statSync(name).mtimeMs }))
                .sort((a, b) => b.time - a.time)
                .slice(MAX_FILES)
                .forEach(({ name }) => unlinkSync(name));
        } catch {
            // the files stay
        }
    }
}
