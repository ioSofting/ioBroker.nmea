/**
 * The own position goes to noforeignland.com, so that the boat moves on its map by itself. The track is sent every
 * 10 minutes, as noforeignland's own plugin does it: an HTTP POST of a form with the key of the boat (from the
 * account on the website: Settings > Boat tracking > API Key), the track as JSON `[[ms, lat, lon], ...]`, the oldest
 * point first, and the time of its last point. The key of the application goes in the header `X-NFL-API-Key`:
 * noforeignland gives every program its own one.
 *
 * Not every position is sent. One is looked at every 10 s, and it is kept when the boat went at least 1.5 kn since the
 * one looked at before, it is at least 80 m from the last one kept and at least a minute later: swinging at anchor is
 * not sent. When nothing was sent for a day, the position goes once, so that the boat stays active where it is.
 * Points that could not be sent wait in a file of the instance, at most a week of them, and go with the next try.
 * A track that went is never sent again: noforeignland would show it twice.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import https from 'node:https';

export const NFL_URL = 'https://www.noforeignland.com/api/v1/boat/tracking/track';

/** So often a position is looked at, ms */
export const LOOK_MS = 10_000;

/** At least so long between two points that are kept, ms */
export const MIN_INTERVAL_MS = 60_000;

/** At least so far from the last point kept, m */
export const MIN_MOVE_M = 80;

/** At least so fast since the position looked at before, kn */
export const MIN_SPEED_KN = 1.5;

/** So often the points are sent, ms */
export const SEND_MS = 10 * 60_000;

/** After so long without sending, the position goes once, ms */
export const KEEP_ALIVE_MS = 24 * 3_600_000;

/** So many points a request carries at most */
export const MAX_POINTS = 1000;

/** So many points wait at most while nothing can be sent, a week at one a minute: the oldest go */
export const MAX_WAITING = 7 * 24 * 60;

/** So old the last position may be to go as the one of the day, ms */
const KEEP_ALIVE_AGE_MS = 60_000;

/** So long a request may take, ms */
const TIMEOUT_MS = 30_000;

/** So often a request is tried when the server fails or cannot be reached */
const TRIES = 3;

/** So long before the second try, ms; the third waits twice as long */
const RETRY_MS = 2_000;

/** So much of an answer is read at most */
const MAX_ANSWER = 64 * 1024;

const EARTH_M = 6_371_000;

const MS_TO_KN = 3600 / 1852;

/** A position with its time */
export interface Fix {
    /** ms since 1970 */
    time: number;
    lat: number;
    lon: number;
}

/**
 * Whether a position can be one: not 0/0, which a GPS without a fix gives
 *
 * @param lat latitude in degrees
 * @param lon longitude in degrees
 */
export function isPosition(lat: unknown, lon: unknown): lat is number {
    return (
        typeof lat === 'number' &&
        typeof lon === 'number' &&
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lon) <= 180 &&
        !(lat === 0 && lon === 0)
    );
}

/**
 * The distance of two positions in m, good enough for a few kilometers, also across 180°
 *
 * @param a one position
 * @param b the other one
 */
export function distanceM(a: Fix, b: Fix): number {
    const rad = Math.PI / 180;
    let dLon = b.lon - a.lon;
    if (dLon > 180) {
        dLon -= 360;
    } else if (dLon < -180) {
        dLon += 360;
    }
    const x = dLon * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
    const y = (b.lat - a.lat) * rad;
    return Math.hypot(x, y) * EARTH_M;
}

/** Chooses the points of the track that are worth sending */
export class PointChooser {
    /** The position looked at before: the speed is measured from it, not from the last one kept */
    private previous: Fix | null = null;

    /** @param kept the last point kept, also from before a restart */
    constructor(public kept: Fix | null = null) {}

    /**
     * Looks at a position
     *
     * @param fix the position, later than the one before
     * @returns whether it is kept
     */
    take(fix: Fix): boolean {
        const previous = this.previous;
        this.previous = fix;
        let isFast = true;
        if (previous) {
            const seconds = (fix.time - previous.time) / 1000;
            isFast = seconds > 0 && (distanceM(previous, fix) / seconds) * MS_TO_KN >= MIN_SPEED_KN;
        }
        const kept = this.kept;
        if (isFast && (!kept || (fix.time - kept.time >= MIN_INTERVAL_MS && distanceM(kept, fix) >= MIN_MOVE_M))) {
            this.kept = fix;
            return true;
        }
        return false;
    }
}

/**
 * The body of a request: a form with the points, the time of the last one and the key of the boat
 *
 * @param points the points, the oldest first
 * @param boatKey the key of the boat
 */
export function trackBody(points: Fix[], boatKey: string): string {
    const round = (v: number): number => Math.round(v * 1e7) / 1e7;
    return new URLSearchParams({
        timestamp: String(points[points.length - 1].time),
        track: JSON.stringify(points.map(p => [p.time, round(p.lat), round(p.lon)])),
        boatApiKey: boatKey,
    }).toString();
}

/** What the server answered */
export interface Answer {
    status: number;
    text: string;
}

/** Sends a request: the body and the headers, gives the answer or throws when the server cannot be reached */
export type Post = (body: string, headers: Record<string, string>) => Promise<Answer>;

/**
 * Each address of the server gets 5 s to connect and not the 250 ms of node: noforeignland has IPv6 and IPv4
 * addresses, and on a slow link at sea every try would end before it has begun.
 */
const agent = new https.Agent({ keepAlive: false, autoSelectFamily: true, autoSelectFamilyAttemptTimeout: 5_000 });

/**
 * Sends the request to noforeignland, without compression: the answer is a few bytes of JSON
 *
 * @param body the form
 * @param headers the headers
 */
export function postToNfl(body: string, headers: Record<string, string>): Promise<Answer> {
    return new Promise((resolve, reject) => {
        const request = https.request(
            NFL_URL,
            {
                method: 'POST',
                agent,
                timeout: TIMEOUT_MS,
                headers: { ...headers, 'Content-Length': Buffer.byteLength(body) },
            },
            response => {
                let text = '';
                response.setEncoding('utf8');
                response.on('data', (chunk: string) => {
                    if (text.length < MAX_ANSWER) {
                        text += chunk;
                    }
                });
                // the server got the track as soon as it answers: an answer cut off is still an answer
                response.on('end', () => resolve({ status: response.statusCode || 0, text }));
                response.on('error', () => resolve({ status: response.statusCode || 0, text }));
            },
        );
        request.on('timeout', () => request.destroy(new Error(`no answer within ${TIMEOUT_MS / 1000} s`)));
        request.on('error', reject);
        request.end(body);
    });
}

export type NoForeignLandAdapter = Pick<
    ioBroker.Adapter,
    'log' | 'setObjectNotExistsAsync' | 'setState' | 'setTimeout' | 'clearTimeout' | 'setInterval' | 'clearInterval'
>;

export interface NoForeignLandOptions {
    /** the key of the boat, from the account on noforeignland.com */
    boatKey: string;
    /** the key of the application, that noforeignland gave for this program */
    appKey: string;
    /** the file where the points wait that could not be sent yet */
    file: string;
    /** who sends, e.g. ioBroker.nmea/3.4.3 */
    userAgent: string;
}

/** For the tests */
export interface NoForeignLandDeps {
    post?: Post;
    now?: () => number;
    /** waits before the next try */
    wait?: (ms: number) => Promise<void>;
}

/** What the file keeps */
interface Saved {
    lastSent?: number;
    kept?: Fix | null;
    waiting?: Fix[];
}

/** The result of one request */
type Sent = 'ok' | 'failed';

/** Sends the own position to noforeignland.com */
export class NoForeignLand {
    private readonly chooser = new PointChooser();

    private waiting: Fix[] = [];

    /** When a track went last, ms */
    private lastSent = 0;

    /** The last position, for the one of the day */
    private last: Fix | null = null;

    private lastLook = 0;

    private error = '';

    private hasSent = false;

    private sending: Promise<void> | null = null;

    private firstTimer: ioBroker.Timeout | undefined;

    private timer: ioBroker.Interval | undefined;

    private readonly post: Post;

    private readonly now: () => number;

    private readonly wait: (ms: number) => Promise<void>;

    /**
     * @param adapter the adapter
     * @param options the keys and the file
     * @param deps for the tests
     */
    constructor(
        private readonly adapter: NoForeignLandAdapter,
        private readonly options: NoForeignLandOptions,
        deps: NoForeignLandDeps = {},
    ) {
        this.post = deps.post || postToNfl;
        this.now = deps.now || Date.now;
        this.wait =
            deps.wait ||
            (ms =>
                new Promise(resolve => {
                    this.adapter.setTimeout(resolve, ms);
                }));
    }

    /** How many points wait to be sent */
    get waitingCount(): number {
        return this.waiting.length;
    }

    /**
     * Creates the states, reads the points that wait and sends them every 10 minutes
     *
     * @param isScheduled false for the tests: nothing is sent by itself
     */
    async start(isScheduled = true): Promise<void> {
        await this.adapter.setObjectNotExistsAsync('noForeignLand', {
            type: 'channel',
            common: { name: 'Position to noforeignland' },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('noForeignLand.lastSent', {
            type: 'state',
            common: { name: 'Last track sent', type: 'number', role: 'date', read: true, write: false },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('noForeignLand.waiting', {
            type: 'state',
            common: {
                name: 'Points waiting to be sent',
                type: 'number',
                role: 'value',
                read: true,
                write: false,
                def: 0,
            },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('noForeignLand.error', {
            type: 'state',
            common: {
                name: 'Why nothing can be sent',
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },
            native: {},
        });
        this.load();
        await this.adapter.setState('noForeignLand.waiting', this.waiting.length, true);
        await this.adapter.setState('noForeignLand.error', '', true);
        if (this.lastSent) {
            await this.adapter.setState('noForeignLand.lastSent', this.lastSent, true);
        }
        if (isScheduled) {
            // not all boats at the same second: the first time within 1 to 2 minutes, then every 10 minutes
            this.firstTimer = this.adapter.setTimeout(
                () => {
                    this.firstTimer = undefined;
                    void this.send();
                    this.timer = this.adapter.setInterval(() => void this.send(), SEND_MS);
                },
                60_000 + Math.round(Math.random() * 60_000),
            );
        }
    }

    /**
     * A position of the own boat, as often as it comes
     *
     * @param lat latitude in degrees
     * @param lon longitude in degrees
     */
    onPosition(lat: unknown, lon: unknown): void {
        if (!isPosition(lat, lon)) {
            return;
        }
        const now = this.now();
        const fix: Fix = { time: now, lat, lon: lon as number };
        this.last = fix;
        if (now - this.lastLook < LOOK_MS) {
            return;
        }
        this.lastLook = now;
        if (this.chooser.take(fix)) {
            this.waiting.push(fix);
            if (this.waiting.length > MAX_WAITING) {
                this.waiting.splice(0, this.waiting.length - MAX_WAITING);
            }
        }
    }

    /** Sends what waits; at most one sending at a time */
    send(): Promise<void> {
        this.sending ??= this.sendWaiting().finally(() => {
            this.sending = null;
        });
        return this.sending;
    }

    stop(): void {
        if (this.firstTimer) {
            this.adapter.clearTimeout(this.firstTimer);
            this.firstTimer = undefined;
        }
        if (this.timer) {
            this.adapter.clearInterval(this.timer);
            this.timer = undefined;
        }
        this.save();
    }

    private async sendWaiting(): Promise<void> {
        const now = this.now();
        if (
            !this.waiting.length &&
            this.last &&
            now - this.lastSent >= KEEP_ALIVE_MS &&
            now - this.last.time <= KEEP_ALIVE_AGE_MS
        ) {
            // nothing for a day: the position goes once, so that the boat stays active on the map
            this.waiting.push(this.last);
            this.chooser.kept = this.last;
        }
        while (this.waiting.length) {
            const points = this.waiting.slice(0, MAX_POINTS);
            if ((await this.sendPoints(points)) !== 'ok') {
                break;
            }
            this.waiting.splice(0, points.length);
            this.lastSent = this.now();
            await this.adapter.setState('noForeignLand.lastSent', this.lastSent, true);
            if (!this.hasSent) {
                this.hasSent = true;
                this.adapter.log.info('The position goes to noforeignland');
            }
            if (this.error) {
                this.error = '';
                await this.adapter.setState('noForeignLand.error', '', true);
            }
        }
        await this.adapter.setState('noForeignLand.waiting', this.waiting.length, true);
        this.save();
    }

    /**
     * One request; tried again only when the server failed or could not be reached
     *
     * @param points at most MAX_POINTS points
     */
    private async sendPoints(points: Fix[]): Promise<Sent> {
        const body = trackBody(points, this.options.boatKey);
        const headers = {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-NFL-API-Key': this.options.appKey,
            'User-Agent': this.options.userAgent,
        };
        for (let attempt = 1; attempt <= TRIES; attempt++) {
            let answer: Answer;
            try {
                answer = await this.post(body, headers);
            } catch (e) {
                if (attempt === TRIES) {
                    await this.fail((e as Error).message || String(e));
                    return 'failed';
                }
                await this.wait(RETRY_MS * attempt);
                continue;
            }
            if (answer.status >= 200 && answer.status < 300) {
                let reply: { status?: string; message?: string } | null = null;
                try {
                    reply = JSON.parse(answer.text) as { status?: string; message?: string };
                } catch {
                    // the server stored the track as soon as it said 2xx: sending it again would show it twice
                    return 'ok';
                }
                if (reply?.status === 'error') {
                    await this.fail(reply.message || 'noforeignland did not take the track');
                    return 'failed';
                }
                return 'ok';
            }
            if (answer.status < 500 || attempt === TRIES) {
                // a wrong key or a wrong request does not get better by trying again now
                await this.fail(`HTTP ${answer.status}${answer.text ? `: ${answer.text.slice(0, 200)}` : ''}`);
                return 'failed';
            }
            await this.wait(RETRY_MS * attempt);
        }
        return 'failed';
    }

    private async fail(text: string): Promise<void> {
        if (text !== this.error) {
            this.error = text;
            this.adapter.log.warn(`The position cannot be sent to noforeignland: ${text}`);
            await this.adapter.setState('noForeignLand.error', text, true);
        }
    }

    private load(): void {
        let saved: Saved;
        try {
            saved = JSON.parse(readFileSync(this.options.file, 'utf8')) as Saved;
        } catch {
            return;
        }
        const isFix = (f: unknown): f is Fix =>
            !!f && typeof (f as Fix).time === 'number' && isPosition((f as Fix).lat, (f as Fix).lon);
        this.lastSent = typeof saved.lastSent === 'number' ? saved.lastSent : 0;
        this.chooser.kept = isFix(saved.kept) ? saved.kept : null;
        this.waiting = Array.isArray(saved.waiting) ? saved.waiting.filter(isFix).slice(-MAX_WAITING) : [];
    }

    private save(): void {
        const saved: Saved = { lastSent: this.lastSent, kept: this.chooser.kept, waiting: this.waiting };
        try {
            mkdirSync(dirname(this.options.file), { recursive: true });
            writeFileSync(this.options.file, JSON.stringify(saved));
        } catch (e) {
            this.adapter.log.warn(`Cannot keep the points for noforeignland: ${(e as Error).message}`);
        }
    }
}
