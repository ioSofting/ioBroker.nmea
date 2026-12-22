import { appendFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { appendFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { haversine } from './anchorTracker';

const DAY_MS = 24 * 3_600_000;
const MS_TO_KN = 3600 / 1852;

/** The bus sends up to 10 positions per second */
const MIN_INTERVAL_MS = 1000;
/** On a straight way with the same speed there is a point at least this often */
const MAX_INTERVAL_MS = 60_000;
/** The track leaves the line between two points at most so far, m */
const TOLERANCE_M = 8;
/** Another speed is another color on the chart, kn */
const SPEED_STEP = 0.7;
/** The waves change the speed all the time: its average over about so long counts */
const SPEED_SMOOTH_MS = 10_000;
/** A SOG that is older says nothing */
const SPEED_AGE_MS = 5000;
/** Slower than this (kn) the boat lies in the harbor or swings at anchor: only a larger way counts, m */
const MOORED = { speed: 0.5, distance: 100 };
/** Without a position for so long the way in between is unknown */
const GAP_MS = 5 * 60_000;
/** The points are written together: a memory card does not like many small writes */
const WRITE_MS = 60_000;
/** At most so many points for a chart */
const MAX_POINTS = 5000;

/** Time stamp, latitude, longitude and speed over ground in kn; null: unknown */
export type TrackRecord = [ts: number, lat: number, lon: number, sog: number | null];

export type TrackRecorderAdapter = Pick<
    ioBroker.Adapter,
    | 'namespace'
    | 'log'
    | 'setObjectNotExistsAsync'
    | 'getStateAsync'
    | 'setState'
    | 'subscribeStatesAsync'
    | 'setInterval'
    | 'clearInterval'
>;

export interface TrackRecorderOptions {
    /** Where the tracks are kept: a file per day */
    folder: string;
    /** Older tracks are deleted, days; 0: never */
    days?: number;
}

const NAMES = {
    track: {
        en: 'Track of the boat',
        de: 'Gefahrener Weg',
        ru: 'Пройденный путь',
        pt: 'Trajeto do barco',
        nl: 'Gevaren spoor',
        fr: 'Trace du bateau',
        it: 'Traccia della barca',
        es: 'Recorrido del barco',
        pl: 'Ślad łodzi',
        uk: 'Пройдений шлях',
        'zh-cn': '船舶航迹',
    },
    recording: {
        en: 'Record the track',
        de: 'Gefahrenen Weg aufzeichnen',
        ru: 'Записывать пройденный путь',
        pt: 'Gravar o trajeto',
        nl: 'Spoor opnemen',
        fr: 'Enregistrer la trace',
        it: 'Registra la traccia',
        es: 'Grabar el recorrido',
        pl: 'Zapisuj ślad',
        uk: 'Записувати пройдений шлях',
        'zh-cn': '记录航迹',
    },
} as const;

/** How far a point is from the line between two others, m */
function deviation(point: TrackRecord, from: TrackRecord, to: TrackRecord): number {
    const east = Math.cos((from[1] * Math.PI) / 180);
    const x = (to[2] - from[2]) * east;
    const y = to[1] - from[1];
    const px = (point[2] - from[2]) * east;
    const py = point[1] - from[1];
    const length = x * x + y * y;
    const t = length ? Math.max(0, Math.min(1, (px * x + py * y) / length)) : 0;
    return Math.hypot(px - t * x, py - t * y) * 111_195;
}

/**
 * Leaves out the points of a track that one would not see (Ramer, Douglas, Peucker). The ends of a gap stay.
 *
 * @param points the track
 * @param max at most so many points
 */
export function simplifyTrack(points: TrackRecord[], max: number): TrackRecord[] {
    let result = points;
    for (let tolerance = TOLERANCE_M; result.length > max && tolerance < 100_000; tolerance *= 1.6) {
        const keep = new Uint8Array(points.length);
        const parts: [number, number][] = [];
        let start = 0;
        for (let i = 1; i <= points.length; i++) {
            if (i === points.length || points[i][0] - points[i - 1][0] > GAP_MS) {
                keep[start] = 1;
                keep[i - 1] = 1;
                parts.push([start, i - 1]);
                start = i;
            }
        }
        for (let part = parts.pop(); part; part = parts.pop()) {
            const [from, to] = part;
            let farthest = 0;
            let distance = tolerance;
            for (let i = from + 1; i < to; i++) {
                const d = deviation(points[i], points[from], points[to]);
                if (d > distance) {
                    distance = d;
                    farthest = i;
                }
            }
            if (farthest) {
                keep[farthest] = 1;
                parts.push([from, farthest], [farthest, to]);
            }
        }
        result = points.filter((_point, i) => keep[i]);
    }
    return result.length > max ? result.slice(-max) : result;
}

/**
 * Records where the boat was and how fast, in one file per day. Only the points that are needed are kept: on a
 * straight way one per minute, in a curve or when the speed changes more.
 */
export class TrackRecorder {
    isRecording = false;

    /** The last point that was kept */
    private last: TrackRecord | null = null;

    /** The points since then: they decide if the line to the next one is still the way */
    private since: TrackRecord[] = [];

    /** Not written yet */
    private buffer: TrackRecord[] = [];

    private sog: { value: number; ts: number } | null = null;

    private writeInterval: ioBroker.Interval | undefined | null = null;

    private writing: Promise<void> = Promise.resolve();

    /**
     * @param adapter the adapter
     * @param options the settings
     */
    constructor(
        private readonly adapter: TrackRecorderAdapter,
        private readonly options: TrackRecorderOptions,
    ) {}

    async start(): Promise<void> {
        await this.adapter.setObjectNotExistsAsync('track', {
            type: 'channel',
            common: { name: NAMES.track },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('track.recording', {
            type: 'state',
            common: { name: NAMES.recording, type: 'boolean', role: 'switch', read: true, write: true, def: true },
            native: {},
        });
        await this.adapter.subscribeStatesAsync('track.recording');
        const state = await this.adapter.getStateAsync('track.recording');
        this.isRecording = state ? !!state.val : true;
        try {
            mkdirSync(this.options.folder, { recursive: true });
            this.deleteOld(Date.now());
        } catch (e) {
            this.adapter.log.warn(`Cannot record the track: ${(e as Error).message}`);
            this.isRecording = false;
        }
        this.writeInterval = this.adapter.setInterval(() => void this.write(), WRITE_MS);
    }

    async onStateChange(id: string, state: ioBroker.State | null | undefined): Promise<void> {
        if (!state || state.ack || id !== `${this.adapter.namespace}.track.recording`) {
            return;
        }
        this.isRecording = !!state.val;
        if (!this.isRecording) {
            this.finishPart();
            await this.write();
        }
        await this.adapter.setState('track.recording', this.isRecording, true);
    }

    /**
     * The speed over ground
     *
     * @param sog m/s
     * @param now time stamp
     */
    onSog(sog: number, now = Date.now()): void {
        const value = sog * MS_TO_KN;
        if (!(value >= 0 && value < 100)) {
            return;
        }
        const age = this.sog ? now - this.sog.ts : Infinity;
        const weight = age > SPEED_AGE_MS ? 1 : 1 - Math.exp(-Math.max(0, age) / SPEED_SMOOTH_MS);
        this.sog = {
            value: this.sog && weight < 1 ? this.sog.value + (value - this.sog.value) * weight : value,
            ts: now,
        };
    }

    /**
     * Where the boat is
     *
     * @param lat latitude
     * @param lon longitude
     * @param now time stamp
     */
    onPosition(lat: number, lon: number, now = Date.now()): void {
        if (!this.isRecording || !Number.isFinite(lat) || !Number.isFinite(lon) || (!lat && !lon)) {
            return;
        }
        const { last } = this;
        const before = this.since[this.since.length - 1] || last;
        if (before && now - before[0] < MIN_INTERVAL_MS) {
            return;
        }
        if (before && now - before[0] > GAP_MS) {
            // where the boat was in the meantime is not known
            this.finishPart();
        }
        const sog = this.sog && now - this.sog.ts <= SPEED_AGE_MS ? this.sog.value : null;
        const point: TrackRecord = [now, lat, lon, sog];
        if (!last || !this.last) {
            this.keep(point);
            return;
        }
        const distance = haversine(last[1], last[2], lat, lon);
        const speed = sog ?? (distance / Math.max(1, (now - last[0]) / 1000)) * MS_TO_KN;
        if (speed < MOORED.speed && distance < MOORED.distance) {
            // it lies: the next way begins where and when it starts
            this.since = [point];
            return;
        }
        const { since } = this;
        const isCorner = since.some(p => deviation(p, last, point) > TOLERANCE_M);
        if (
            since.length > (isCorner ? 1 : 0) &&
            now - last[0] > 2 * MAX_INTERVAL_MS &&
            haversine(since[0][1], since[0][2], lat, lon) > TOLERANCE_M
        ) {
            // it lay before: without this point it would have drifted here for hours
            this.buffer.push(since[0]);
        }
        if (isCorner) {
            // the line would cut the corner: the point before is the corner
            this.keep(since[since.length - 1]);
            this.since = [point];
        } else if (now - last[0] >= MAX_INTERVAL_MS || Math.abs(speed - (last[3] ?? speed)) >= SPEED_STEP) {
            this.keep(point);
        } else {
            since.push(point);
        }
    }

    private keep(point: TrackRecord): void {
        this.buffer.push(point);
        this.last = point;
        this.since = [];
    }

    /** The way ends here: the last point is known, even if it was not needed for the line */
    private finishPart(): void {
        const end = this.since[this.since.length - 1];
        if (end && this.last && haversine(this.last[1], this.last[2], end[1], end[2]) > TOLERANCE_M) {
            this.buffer.push(end);
        }
        this.last = null;
        this.since = [];
    }

    // ---- the files --------------------------------------------------------------------------------------------

    private file(day: string): string {
        return join(this.options.folder, `${day}.csv`);
    }

    /** What has to be added to which file */
    private take(): Map<string, string> {
        const texts = new Map<string, string>();
        for (const [ts, lat, lon, sog] of this.buffer) {
            const file = this.file(new Date(ts).toISOString().substring(0, 10));
            const line = `${ts};${lat.toFixed(6)};${lon.toFixed(6)};${sog === null ? '' : sog.toFixed(1)}\n`;
            texts.set(file, (texts.get(file) || '') + line);
        }
        this.buffer = [];
        return texts;
    }

    /** Writes the points that are not on the disk yet */
    async write(): Promise<void> {
        const texts = this.take();
        this.writing = this.writing.then(async () => {
            for (const [file, text] of texts) {
                try {
                    await appendFile(file, text);
                } catch (e) {
                    this.adapter.log.warn(`Cannot write the track: ${(e as Error).message}`);
                }
            }
        });
        await this.writing;
    }

    private deleteOld(now: number): void {
        const days = Number(this.options.days);
        if (!(days > 0)) {
            return;
        }
        const first = new Date(now - days * DAY_MS).toISOString().substring(0, 10);
        for (const name of readdirSync(this.options.folder)) {
            if (/^\d{4}-\d\d-\d\d\.csv$/.test(name) && name.substring(0, 10) < first) {
                unlinkSync(join(this.options.folder, name));
            }
        }
    }

    /**
     * The track between two times
     *
     * @param from time stamp
     * @param to time stamp
     * @param max at most so many points
     */
    async read(from: number, to: number, max = MAX_POINTS): Promise<TrackRecord[]> {
        await this.write();
        const points: TrackRecord[] = [];
        const days = [new Date(from), new Date(to)].map(date => date.toISOString().substring(0, 10));
        let names: string[] = [];
        try {
            names = readdirSync(this.options.folder)
                .filter(name => /^\d{4}-\d\d-\d\d\.csv$/.test(name))
                .filter(name => name.substring(0, 10) >= days[0] && name.substring(0, 10) <= days[1])
                .sort();
        } catch {
            // nothing was recorded yet
        }
        for (const name of names) {
            for (const line of (await readFile(join(this.options.folder, name), 'utf8')).split('\n')) {
                const [ts, lat, lon, sog] = line.split(';');
                const point: TrackRecord = [Number(ts), parseFloat(lat), parseFloat(lon), sog ? Number(sog) : null];
                // a line may be cut off if the power was lost
                if (point[0] >= from && point[0] <= to && sog !== undefined && !point.some(v => Number.isNaN(v))) {
                    points.push(point);
                }
            }
        }
        // the newest place, also if it was not needed for the line yet
        const now = this.since[this.since.length - 1];
        if (now && now[0] <= to && now[0] >= from) {
            points.push(now);
        }
        return simplifyTrack(points, Math.max(2, Math.min(max, MAX_POINTS)));
    }

    stop(): void {
        if (this.writeInterval) {
            this.adapter.clearInterval(this.writeInterval);
            this.writeInterval = null;
        }
        this.finishPart();
        // the adapter ends right after this
        for (const [file, text] of this.take()) {
            try {
                appendFileSync(file, text);
            } catch {
                // the last minute is lost
            }
        }
    }
}
