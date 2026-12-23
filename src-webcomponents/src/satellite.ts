/**
 * The satellite pictures of the chart plotter: Esri World Imagery, Bing aerial and Google satellite. They come from the
 * adapter (`sendTo` `getSatelliteTile`), which keeps every tile it fetched, so that all devices on board share one
 * store and an area looked at once is there without internet too. A tile is an object URL of its picture; while it
 * loads it is empty, and the coarse tiles below are seen.
 *
 * Without the adapter (an older version that does not know the command, or no right to send it) the tiles come from
 * the internet as before. A tile the adapter has not (no internet on board) is asked for on the internet by the
 * browser, which may have its own connection.
 */
import type { WebComponentSocket } from '@iobroker/web-components';

import type { TileSource } from './MapTiles.tsx';

export type SatelliteName = 'esri' | 'bing' | 'google';

export const SATELLITE_NAMES: SatelliteName[] = ['esri', 'bing', 'google'];

/** As in the adapter (`satelliteTiles.ts`): `{q}` the quadkey of Bing, `{s}` 0 to 3 */
const SATELLITES: Record<SatelliteName, { url: string; maxZoom: number; attribution: string; label: string }> = {
    esri: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        maxZoom: 19,
        attribution: '© Esri',
        label: 'Esri',
    },
    bing: {
        url: 'https://ecn.t{s}.tiles.virtualearth.net/tiles/a{q}.jpeg?g=15000',
        maxZoom: 19,
        attribution: 'Imagery © Microsoft',
        label: 'Bing',
    },
    google: {
        url: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        maxZoom: 20,
        attribution: 'Imagery © Google',
        label: 'Google',
    },
};

/** So many tiles are asked for at the same time */
const PARALLEL = 6;
/** So many pictures are kept in the memory of the browser */
const MAX_KEPT = 600;
/** An adapter that does not answer within this time does not know the command */
const ANSWER_MS = 10_000;

export function getSatelliteLabel(name: SatelliteName): string {
    return SATELLITES[name].label;
}

export function isSatelliteName(name: unknown): name is SatelliteName {
    return typeof name === 'string' && (SATELLITE_NAMES as string[]).includes(name);
}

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
 * The URL of a tile on the internet
 *
 * @param name the source
 * @param z zoom
 * @param x column
 * @param y row
 */
export function satelliteUrl(name: SatelliteName, z: number, x: number, y: number): string {
    return SATELLITES[name].url
        .replace('{z}', String(z))
        .replace('{x}', String(x))
        .replace('{y}', String(y))
        .replace('{q}', quadKey(z, x, y))
        .replace('{s}', String((x + y) & 3));
}

/** The picture of an answer of the adapter */
function toBlob(answer: { type?: unknown; data?: unknown } | null | undefined): Blob | null {
    if (typeof answer?.type !== 'string' || typeof answer.data !== 'string' || !answer.data) {
        return null;
    }
    const text = atob(answer.data);
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) {
        bytes[i] = text.charCodeAt(i);
    }
    return new Blob([bytes], { type: answer.type });
}

type Answer = { type?: unknown; data?: unknown } | null;

/** The tiles of the three sources, through the adapter */
export class SatelliteLoader {
    /** Key `<name>/<z>/<x>/<y>`: the URL of the picture; the newest last */
    readonly #urls = new Map<string, string>();
    readonly #waiting: { key: string; name: SatelliteName; z: number; x: number; y: number }[] = [];
    /** The keys of `#waiting` */
    readonly #isWaiting = new Set<string>();
    readonly #loading = new Set<string>();
    /** The adapter answered at least once: it knows the command */
    #isKnown = false;
    /** The adapter does not answer: everything from the internet */
    #isDirect = false;

    readonly #getSocket: () => { socket: WebComponentSocket; instance: string } | null;
    readonly #onLoad: () => void;

    /**
     * @param getSocket the connection to ioBroker and the instance of the adapter; null: none
     * @param onLoad a tile is there
     */
    constructor(getSocket: () => { socket: WebComponentSocket; instance: string } | null, onLoad: () => void) {
        this.#getSocket = getSocket;
        this.#onLoad = onLoad;
    }

    /**
     * The tiles of a source for `MapTiles`
     *
     * @param name the source
     */
    source(name: SatelliteName): TileSource {
        const { maxZoom, attribution } = SATELLITES[name];
        return { maxZoom, attribution, url: (z, x, y) => this.#get(name, z, x, y) };
    }

    /** Frees the pictures */
    clear(): void {
        for (const url of this.#urls.values()) {
            if (url.startsWith('blob:')) {
                URL.revokeObjectURL(url);
            }
        }
        this.#urls.clear();
        this.#waiting.length = 0;
        this.#isWaiting.clear();
    }

    #get(name: SatelliteName, z: number, x: number, y: number): string {
        if (this.#isDirect || !this.#getSocket()) {
            return satelliteUrl(name, z, x, y);
        }
        const key = `${name}/${z}/${x}/${y}`;
        const url = this.#urls.get(key);
        if (url !== undefined) {
            // used again: it is kept longest
            this.#urls.delete(key);
            this.#urls.set(key, url);
            return url;
        }
        if (!this.#loading.has(key) && !this.#isWaiting.has(key)) {
            // the newest request first: the tiles of the last drawing are the ones that are seen
            this.#waiting.push({ key, name, z, x, y });
            this.#isWaiting.add(key);
            if (this.#waiting.length > 4 * MAX_KEPT) {
                this.#isWaiting.delete(this.#waiting.shift()!.key);
            }
            this.#next();
        }
        return '';
    }

    #next(): void {
        while (this.#loading.size < PARALLEL && this.#waiting.length) {
            const tile = this.#waiting.pop()!;
            this.#isWaiting.delete(tile.key);
            this.#loading.add(tile.key);
            void this.#load(tile).finally(() => {
                this.#loading.delete(tile.key);
                this.#next();
            });
        }
    }

    async #load(tile: { key: string; name: SatelliteName; z: number; x: number; y: number }): Promise<void> {
        const connection = this.#getSocket();
        if (!connection) {
            return;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        let answer: Answer | 'late';
        try {
            answer = await Promise.race([
                connection.socket.sendTo<Answer>(connection.instance, 'getSatelliteTile', {
                    source: tile.name,
                    z: tile.z,
                    x: tile.x,
                    y: tile.y,
                }),
                new Promise<'late'>(resolve => {
                    timer = setTimeout(resolve, ANSWER_MS, 'late');
                }),
            ]);
        } catch {
            // the user may not send messages
            answer = 'late';
        } finally {
            clearTimeout(timer);
        }
        if (answer === 'late' && !this.#isKnown) {
            this.#isDirect = true;
            this.#onLoad();
            return;
        }
        this.#isKnown ||= answer !== 'late';
        const blob = answer === 'late' ? null : toBlob(answer);
        // not with the adapter: perhaps the browser reaches the server
        this.#urls.set(tile.key, blob ? URL.createObjectURL(blob) : satelliteUrl(tile.name, tile.z, tile.x, tile.y));
        while (this.#urls.size > MAX_KEPT) {
            const [oldest, url] = this.#urls.entries().next().value as [string, string];
            this.#urls.delete(oldest);
            if (url.startsWith('blob:')) {
                URL.revokeObjectURL(url);
            }
        }
        this.#onLoad();
    }
}
