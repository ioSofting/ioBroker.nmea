import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * The satellite pictures of the chart plotter: Esri World Imagery, Bing aerial and Google satellite. The chart plotter
 * asks the adapter for them (`sendTo` `getSatelliteTile`), so that all devices on board share one store: every tile
 * fetched once is kept in the data folder of the instance, `satellite/<source>/<z>/<x>/<y>`, and an area looked at
 * once is there without internet too. No size limit and no expiry: to get newer pictures, delete the folder.
 *
 * A tile the server has not is no tile and is not kept: Google answers 404, Bing a picture with the header
 * `X-VE-Tile-Info: no-tile`. Esri closes now and then a connection (ECONNRESET): a failed request is tried
 * {@link RETRIES} times more, and at most {@link PARALLEL} tiles are loaded at the same time. When it fails all the
 * same (no internet, timeout), the downloads pause for {@link OFFLINE_PAUSE_MS}, so that a tile that is not kept answers
 * at once instead of waiting for the timeout.
 *
 * Bing and Google are asked without an API key, which their terms do not allow.
 */

export type SatelliteName = 'esri' | 'bing' | 'google';

/** `{q}`: the quadkey of Bing, `{s}`: 0 to 3, the numbered servers */
export const SATELLITE_URLS: Record<SatelliteName, string> = {
    esri: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    bing: 'https://ecn.t{s}.tiles.virtualearth.net/tiles/a{q}.jpeg?g=15000',
    google: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
};

/** The deepest zoom that is asked for */
export const MAX_SATELLITE_ZOOM = 21;
const TIMEOUT_MS = 15_000;
export const OFFLINE_PAUSE_MS = 30_000;
/** A failed request is tried so many times more, after 250 ms, then 500 ms */
export const RETRIES = 2;
const RETRY_MS = 250;
/** So many tiles are loaded at the same time */
export const PARALLEL = 6;
/** A picture larger than this is no tile */
const MAX_BYTES = 4 << 20;

export interface SatelliteTile {
    /** `image/jpeg`, `image/png` or `image/webp` */
    type: string;
    data: Buffer;
}

/** What a server answered: null, it has no tile there */
export type Download = (url: string) => Promise<SatelliteTile | null>;

/**
 * The quadkey of Bing: a digit per zoom level, the bit of x plus twice the bit of y
 *
 * @param z zoom
 * @param x column
 * @param y row
 */
export function quadKey(z: number, x: number, y: number): string {
    let key = '';
    for (let i = z; i > 0; i--) {
        const bit = 1 << (i - 1);
        key += String((x & bit ? 1 : 0) + (y & bit ? 2 : 0));
    }
    return key;
}

/**
 * The URL of a tile
 *
 * @param name the source
 * @param z zoom
 * @param x column
 * @param y row
 */
export function satelliteUrl(name: SatelliteName, z: number, x: number, y: number): string {
    return SATELLITE_URLS[name]
        .replace('{z}', String(z))
        .replace('{x}', String(x))
        .replace('{y}', String(y))
        .replace('{q}', quadKey(z, x, y))
        .replace('{s}', String((x + y) & 3));
}

/** The kind of a picture by its first bytes; null: no picture */
export function imageType(data: Buffer): string | null {
    if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8) {
        return 'image/jpeg';
    }
    if (data.length > 8 && data.readUInt32BE(0) === 0x89504e47) {
        return 'image/png';
    }
    if (data.length > 12 && data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}

/** Asks a tile server; an error: it cannot be reached */
const download: Download = async url => {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok || response.headers.get('x-ve-tile-info') === 'no-tile') {
        await response.body?.cancel();
        return null;
    }
    const data = Buffer.from(await response.arrayBuffer());
    const type = data.length <= MAX_BYTES ? imageType(data) : null;
    return type ? { type, data } : null;
};

export class SatelliteTiles {
    /** Until then the servers are not asked: the last request failed */
    private pausedUntil = 0;
    /** The tiles that are being loaded: a second request waits for the first one */
    private readonly loading = new Map<string, Promise<SatelliteTile | null>>();
    /** Downloads that wait for one of the {@link PARALLEL} places */
    private readonly queue: (() => void)[] = [];
    private running = 0;

    /**
     * @param folder where the tiles are kept; empty: they are only passed on
     * @param fetchTile asks a tile server
     * @param now the clock
     * @param wait waits so many ms
     */
    constructor(
        private readonly folder: string,
        private readonly fetchTile: Download = download,
        private readonly now: () => number = Date.now,
        private readonly wait: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms)),
    ) {}

    /** Is the source known and the tile in the world? */
    static isValid(name: unknown, z: unknown, x: unknown, y: unknown): name is SatelliteName {
        if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(SATELLITE_URLS, name)) {
            return false;
        }
        if (!Number.isInteger(z) || (z as number) < 0 || (z as number) > MAX_SATELLITE_ZOOM) {
            return false;
        }
        const size = 2 ** (z as number);
        return [x, y].every(v => Number.isInteger(v) && (v as number) >= 0 && (v as number) < size);
    }

    /**
     * A tile from the store, else from its server, which is then kept
     *
     * @param name the source
     * @param z zoom
     * @param x column
     * @param y row
     * @returns null: the tile is not there, or not without internet
     */
    get(name: SatelliteName, z: number, x: number, y: number): Promise<SatelliteTile | null> {
        const key = `${name}/${z}/${x}/${y}`;
        let tile = this.loading.get(key);
        if (!tile) {
            tile = this.load(name, z, x, y).finally(() => this.loading.delete(key));
            this.loading.set(key, tile);
        }
        return tile;
    }

    private async load(name: SatelliteName, z: number, x: number, y: number): Promise<SatelliteTile | null> {
        const file = this.folder ? join(this.folder, name, String(z), String(x), String(y)) : '';
        if (file) {
            const kept = await readFile(file).catch(() => null);
            const type = kept && imageType(kept);
            if (kept && type) {
                return { type, data: kept };
            }
        }
        const tile = await this.download(satelliteUrl(name, z, x, y));
        if (tile && file) {
            // under another name first: a tile that is read meanwhile is never half written
            const temp = `${file}.${process.pid}.tmp`;
            try {
                await mkdir(dirname(file), { recursive: true });
                await writeFile(temp, tile.data);
                await rename(temp, file);
            } catch {
                // the disk is full or read only: the tile is still shown
            }
        }
        return tile;
    }

    /** A tile from its server, with a place among the downloads; null: not there, or the server is not reached */
    private async download(url: string): Promise<SatelliteTile | null> {
        if (this.running >= PARALLEL) {
            // the download that ends hands its place over
            await new Promise<void>(resolve => this.queue.push(resolve));
        } else {
            this.running++;
        }
        try {
            for (let attempt = 0; ; attempt++) {
                // a download that waited may come after the start of a pause
                if (this.now() < this.pausedUntil) {
                    return null;
                }
                try {
                    return await this.fetchTile(url);
                } catch {
                    if (attempt >= RETRIES) {
                        this.pausedUntil = this.now() + OFFLINE_PAUSE_MS;
                        return null;
                    }
                    await this.wait(RETRY_MS * (attempt + 1));
                }
            }
        } finally {
            const next = this.queue.shift();
            if (next) {
                next();
            } else {
                this.running--;
            }
        }
    }
}
