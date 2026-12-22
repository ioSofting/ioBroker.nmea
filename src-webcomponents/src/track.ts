/** The track of the boat, from the adapter or a history instance, for the anchorage and the chart plotter */
import type { WebComponentSocket } from '@iobroker/web-components';

// with the extension: the tests load this file without a bundler
import { haversine, M_PER_NM, toNumber } from './nautic.ts';

export interface TrackPoint {
    lat: number;
    lon: number;
    ts: number;
    /** Speed over ground, kn; without it, it follows from the way and the time */
    sog?: number | null;
}

/** So long the adapter may take to read its files */
const RECORDED_TIMEOUT_MS = 15_000;
/** Without a position for so long nobody knows how the boat went */
const GAP_MS = 5 * 60_000;
/** The speeds have so many colors */
export const SPEED_CLASSES = 5;
/** The steps between the colors, kn */
const SPEED_STEPS = [0.5, 1, 1.5, 2, 3, 4, 5, 8, 10, 15];
/** The marks on the track are so many minutes apart */
const MARK_MINUTES = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440];
/** And at least so far, px */
const MARK_GAP = 34;
/** Half the length of a mark, px */
const MARK_SIZE = 6;

/**
 * The track the adapter recorded
 *
 * @param socket the connection of the host
 * @param instance the instance of nmea
 * @param from time stamp
 * @param to time stamp
 * @param max at most so many points; the adapter leaves out those that one would not see
 * @returns null if it does not answer
 */
export async function loadRecordedTrack(
    socket: WebComponentSocket | null,
    instance: string,
    from: number,
    to: number,
    max: number,
): Promise<TrackPoint[] | null> {
    if (!socket) {
        return null;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const answer = await Promise.race([
            socket.sendTo<{ points?: [number, number, number, number | null][] } | null>(instance, 'getTrack', {
                from,
                to,
                max,
            }),
            new Promise<null>(resolve => {
                timer = setTimeout(resolve, RECORDED_TIMEOUT_MS, null);
            }),
        ]);
        return Array.isArray(answer?.points)
            ? answer.points.map(([ts, lat, lon, sog]) => ({ lat, lon, ts, sog }))
            : null;
    } catch {
        // the user may not send messages
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/** The speed between two points, kn; null: too long without a position */
export function getLegSpeed(a: TrackPoint, b: TrackPoint): number | null {
    const ms = b.ts - a.ts;
    if (ms > GAP_MS || ms <= 0) {
        return null;
    }
    if (typeof a.sog === 'number' && typeof b.sog === 'number') {
        return (a.sog + b.sog) / 2;
    }
    return b.sog ?? (haversine(a.lat, a.lon, b.lat, b.lon) / M_PER_NM / ms) * 3_600_000;
}

/**
 * The step between the colors of the speed, so that they fit the boat: a yacht is not as fast as a motor boat
 *
 * @param points the track
 * @returns kn
 */
export function getSpeedStep(points: TrackPoint[]): number {
    const speeds: number[] = [];
    for (let i = 1; i < points.length; i++) {
        const speed = getLegSpeed(points[i - 1], points[i]);
        if (speed !== null) {
            speeds.push(speed);
        }
    }
    speeds.sort((a, b) => a - b);
    // a single wrong position is no speed
    const top = speeds.length ? speeds[Math.floor((speeds.length - 1) * 0.98)] : 0;
    return SPEED_STEPS.find(step => step * SPEED_CLASSES >= top) ?? SPEED_STEPS[SPEED_STEPS.length - 1];
}

interface Pixel {
    x: number;
    y: number;
}

/** The track as it is drawn */
export interface DrawnTrack {
    /** Without a gap; for the edge that sets it off the chart */
    lines: Pixel[][];
    /** Parts of one color, from 0 (slow) */
    parts: { speed: number; points: Pixel[] }[];
    /** Where nobody knows how the boat went */
    gaps: [Pixel, Pixel][];
    /** A line across the track at every full so many minutes: the farther apart, the faster */
    marks: [Pixel, Pixel][];
    /** The time between the marks, minutes; 0: none */
    markMinutes: number;
}

/** A part of the track on the screen */
interface DrawnLeg {
    a: Pixel;
    b: Pixel;
    from: number;
    to: number;
}

function drawMarks(legs: DrawnLeg[]): Pick<DrawnTrack, 'marks' | 'markMinutes'> {
    const pixels = legs.reduce((sum, { a, b }) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0);
    const minutes = legs.reduce((sum, { from, to }) => sum + to - from, 0) / 60_000;
    const markMinutes = MARK_MINUTES.find(mark => (pixels / minutes) * mark >= MARK_GAP) ?? 0;
    const every = markMinutes * 60_000;
    const marks: [Pixel, Pixel][] = [];
    for (const { a, b, from, to } of every ? legs : []) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const length = Math.hypot(dx, dy);
        const across = { x: (-dy / length) * MARK_SIZE, y: (dx / length) * MARK_SIZE };
        for (let ts = Math.ceil((from + 1) / every) * every; length > 0.5 && ts <= to; ts += every) {
            const t = (ts - from) / (to - from);
            const [x, y] = [a.x + dx * t, a.y + dy * t];
            marks.push([
                { x: x - across.x, y: y - across.y },
                { x: x + across.x, y: y + across.y },
            ]);
        }
    }
    return { marks, markMinutes };
}

/**
 * @param points the track
 * @param toScreen where a point is on the chart
 * @param step kn from color to color
 * @param size the size of the chart, px
 */
export function drawTrack(
    points: TrackPoint[],
    toScreen: (point: TrackPoint) => Pixel,
    step: number,
    size: { w: number; h: number },
): DrawnTrack {
    const lines: Pixel[][] = [];
    const parts: DrawnTrack['parts'] = [];
    const gaps: [Pixel, Pixel][] = [];
    const legs: DrawnLeg[] = [];
    const isVisible = ({ x, y }: Pixel): boolean => x > -50 && y > -50 && x < size.w + 50 && y < size.h + 50;

    /** The last point that was drawn */
    let start = 0;
    let at = points.length ? toScreen(points[0]) : { x: 0, y: 0 };
    let line: Pixel[] | null = null;
    /** The way since then, m, and the speed on it */
    let way = 0;
    let speedSum = 0;
    for (let i = 1; i < points.length; i++) {
        const next = toScreen(points[i]);
        const speed = getLegSpeed(points[i - 1], points[i]);
        const length = Math.hypot(next.x - at.x, next.y - at.y);
        if (speed === null) {
            if (length > 1) {
                gaps.push([at, next]);
            }
            line = null;
        } else {
            // the longer part of the way counts more
            const meters = haversine(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon) + 0.01;
            way += meters;
            speedSum += meters * speed;
            const isEnd = i === points.length - 1 || getLegSpeed(points[i], points[i + 1]) === null;
            if (length < 2 && !isEnd) {
                // hours of positions, but only so many as one can see
                continue;
            }
            const color = Math.min(SPEED_CLASSES - 1, Math.floor(speedSum / way / step));
            if (!line) {
                line = [at];
                lines.push(line);
                parts.push({ speed: color, points: [at] });
            } else if (parts[parts.length - 1].speed !== color) {
                parts.push({ speed: color, points: [at] });
            }
            line.push(next);
            parts[parts.length - 1].points.push(next);
            if (isVisible(at) || isVisible(next)) {
                legs.push({ a: at, b: next, from: points[start].ts, to: points[i].ts });
            }
        }
        at = next;
        start = i;
        way = 0;
        speedSum = 0;
    }
    return { lines, parts, gaps, ...drawMarks(legs) };
}

/**
 * Where the boat was, next to a place on the chart
 *
 * @param points the track
 * @param toScreen where a point is on the chart
 * @param at the place, px
 * @param radius not farther than this, px
 * @returns the place with the time and the speed
 */
export function findOnTrack(
    points: TrackPoint[],
    toScreen: (point: TrackPoint) => Pixel,
    at: Pixel,
    radius: number,
): TrackPoint | null {
    let found: TrackPoint | null = null;
    let nearest = radius;
    let a = points.length ? toScreen(points[0]) : at;
    for (let i = 1; i < points.length; i++) {
        const [p, q] = [points[i - 1], points[i]];
        const b = toScreen(q);
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const length = dx * dx + dy * dy;
        const t = length ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / length)) : 0;
        const distance = Math.hypot(a.x + t * dx - at.x, a.y + t * dy - at.y);
        a = b;
        const sog = distance < nearest ? getLegSpeed(p, q) : null;
        if (sog !== null) {
            nearest = distance;
            found = {
                lat: p.lat + (q.lat - p.lat) * t,
                lon: p.lon + (q.lon - p.lon) * t,
                ts: p.ts + (q.ts - p.ts) * t,
                sog,
            };
        }
    }
    return found;
}

/**
 * The positions a history instance logged, if it logs latitude and longitude
 *
 * @param socket the connection of the host
 * @param instance the history instance, e.g. `history.0`
 * @param objects the objects of the two states
 * @param latId the state of the latitude
 * @param lonId the state of the longitude
 * @param windowMs how far back
 * @param limit at most so many values, the newest; without it the instance decides (2000)
 * @returns the points in the order of the history, null without a history
 */
export async function loadTrack(
    socket: WebComponentSocket | null,
    instance: string,
    objects: Record<string, ioBroker.Object | null | undefined>,
    latId: string,
    lonId: string,
    windowMs: number,
    limit?: number,
): Promise<TrackPoint[] | null> {
    const latObj = objects[latId] as ioBroker.StateObject | null | undefined;
    const lonObj = objects[lonId] as ioBroker.StateObject | null | undefined;
    if (!socket || !instance || !latObj?.common?.custom?.[instance] || !lonObj?.common?.custom?.[instance]) {
        return null;
    }
    try {
        const alive = await socket.getState(`system.adapter.${instance}.alive`);
        if (!alive?.val) {
            return null;
        }
        const end = Date.now();
        const start = end - windowMs;
        // no averages: the history adapters round them to two digits, that is a kilometer
        const options: ioBroker.GetHistoryOptions = {
            instance,
            start,
            end,
            aggregate: 'none',
            ...(limit ? { count: limit, limit, returnNewestEntries: true } : undefined),
        };
        const [latRows, lonRows] = await Promise.all([
            socket.getHistory(latId, options),
            socket.getHistory(lonId, options),
        ]);
        if (!Array.isArray(latRows) || !Array.isArray(lonRows)) {
            return null;
        }
        // latitude and longitude come in the same telegram: pair them by the second
        const latBySecond = new Map<number, number>();
        for (const row of latRows) {
            const lat = toNumber(row.val);
            if (lat !== null && row.ts) {
                latBySecond.set(Math.floor(row.ts / 1000), lat);
            }
        }
        const points: TrackPoint[] = [];
        for (const row of lonRows) {
            const lon = toNumber(row.val);
            const lat = row.ts ? latBySecond.get(Math.floor(row.ts / 1000)) : undefined;
            if (lon !== null && lat !== undefined && row.ts) {
                points.push({ lat, lon, ts: row.ts });
            }
        }
        return points;
    } catch {
        // no history: the live positions make the track
        return null;
    }
}

/**
 * Leaves out points of a long track evenly: a chart draws it several times a second
 *
 * @param points the track
 * @param max at most about so many points stay; the last one always does
 */
export function thinTrack(points: TrackPoint[], max: number): TrackPoint[] {
    const step = Math.ceil(points.length / max);
    return step < 2 ? points : points.filter((_, i) => i % step === 0 || i === points.length - 1);
}
