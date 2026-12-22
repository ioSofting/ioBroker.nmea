/**
 * The route the user plans on the chart: the waypoints in `route.waypoints` of the adapter, and the way between them
 * the adapter finds (`route.path`), where the water is deep enough
 */
// with the extension: the tests load this file without a bundler
import { haversine, M_PER_NM } from './nautic.ts';

/** The adapter has to take over the waypoints within this time */
const CONFIRM_MS = 6000;
/** So many changes can be undone */
const MAX_UNDO = 50;
/** So much longer than the straight line is a detour: perhaps the depths do not know a canal; and so many NM */
const DETOUR = { factor: 2.5, distance: 2 };
/** The adapter does not take more */
export const MAX_WAYPOINTS = 100;

export interface PlanPoint {
    lat: number;
    lon: number;
    name?: string;
    /** The boat goes straight to this waypoint, e.g. through a canal that is too narrow for the depths */
    direct?: boolean;
}

export type PlanProblemType = 'harbor' | 'shallow' | 'land' | 'unknown';

export interface PlanProblem {
    type: PlanProblemType;
    /** The part of the route from its beginning to its end */
    points: PlanPoint[];
}

/** The way from one waypoint to the next */
export interface PlanLeg {
    points: PlanPoint[];
    /** NM */
    distance: number;
    problems: PlanProblem[];
    /** There is no way with enough water */
    noWay: boolean;
    /** false: the adapter did not find it yet, it is a straight line */
    isReady: boolean;
    /** It is much longer than the straight line */
    isDetour: boolean;
}

type Coordinates = [lat: number, lon: number];

/** `route.path` of the adapter */
interface PlanPath {
    waypoints: PlanPoint[];
    safeDepth: number;
    speed: number;
    distance: number;
    minDepth: number | null;
    legs: {
        distance: number;
        points: Coordinates[];
        noWay?: boolean;
        problems: { type: PlanProblemType; from: Coordinates; to: Coordinates }[];
    }[];
}

/** `route.status` of the adapter */
const CALCULATING = 1;
const NO_DEPTHS = 4;

function parse(val: unknown): unknown {
    try {
        return typeof val === 'string' ? JSON.parse(val) : val;
    } catch {
        return null;
    }
}

/** The waypoints of the state; none if it is something else */
export function readWaypoints(val: unknown): PlanPoint[] {
    const list = parse(val);
    const waypoints: PlanPoint[] = [];
    for (const item of Array.isArray(list) ? (list as (PlanPoint | null)[]) : []) {
        if (typeof item?.lat === 'number' && typeof item.lon === 'number') {
            const { lat, lon, name, direct } = item;
            waypoints.push({
                lat,
                lon,
                ...(name ? { name: String(name) } : undefined),
                ...(direct ? { direct: true } : undefined),
            });
        }
    }
    return waypoints;
}

const toPoint = ([lat, lon]: Coordinates): PlanPoint => ({ lat, lon });

/**
 * The part of a line between two points on it
 *
 * @param points the line
 * @param from the first point
 * @param to the second one, behind it
 */
export function cutLine(points: PlanPoint[], from: PlanPoint, to: PlanPoint): PlanPoint[] {
    const locate = (point: PlanPoint, first: number): number => {
        let index = first;
        let nearest = Infinity;
        for (let i = first; i < points.length - 1; i++) {
            const [a, b] = [points[i], points[i + 1]];
            const east = Math.cos((point.lat * Math.PI) / 180);
            const [dx, dy] = [(b.lon - a.lon) * east, b.lat - a.lat];
            const [px, py] = [(point.lon - a.lon) * east, point.lat - a.lat];
            const length = dx * dx + dy * dy;
            const t = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
            const distance = Math.hypot(px - t * dx, py - t * dy);
            // the coordinates are rounded
            if (distance < nearest - 2e-6) {
                nearest = distance;
                index = i;
            }
        }
        return index;
    };
    const first = locate(from, 0);
    return [from, ...points.slice(first + 1, locate(to, first) + 1), to];
}

export class RoutePlan {
    waypoints: PlanPoint[] = [];

    legs: PlanLeg[] = [];

    /** The way is being looked for */
    isCalculating = false;

    /** The depths could not be loaded: the route is a straight line */
    hasNoDepths = false;

    #path: PlanPath | null = null;

    /** What the user did, until the adapter has it */
    #sent: { json: string; until: number } | null = null;

    /** The waypoints before one of them was moved, until the finger is up */
    #before: PlanPoint[] | null = null;

    readonly #undo: PlanPoint[][] = [];

    readonly #write: (json: string) => void;

    /**
     * @param write writes `route.waypoints`
     */
    constructor(write: (json: string) => void) {
        this.#write = write;
    }

    get canUndo(): boolean {
        return !!this.#undo.length;
    }

    /** All the ways are found */
    get isReady(): boolean {
        return !this.isCalculating && this.legs.length > 0 && this.legs.every(leg => leg.isReady);
    }

    /** NM */
    get distance(): number {
        return this.legs.reduce((sum, leg) => sum + leg.distance, 0);
    }

    /** The shallowest place outside of the harbors, m */
    get minDepth(): number | null {
        return this.#path?.minDepth ?? null;
    }

    /** The water has to be so deep, m */
    get safeDepth(): number | null {
        return this.#path?.safeDepth ?? null;
    }

    /** kn */
    get speed(): number {
        return this.#path?.speed || 0;
    }

    /**
     * The values of the adapter
     *
     * @param waypoints `route.waypoints`
     * @param path `route.path`
     * @param status `route.status`
     * @param now time stamp
     */
    update(waypoints: unknown, path: unknown, status: unknown, now = Date.now()): void {
        const known = readWaypoints(waypoints);
        if (this.#sent && (JSON.stringify(known) === this.#sent.json || now > this.#sent.until)) {
            this.#sent = null;
        }
        if (!this.#sent && !this.#before) {
            this.waypoints = known;
        }
        const read = parse(path) as PlanPath | null;
        this.#path = Array.isArray(read?.waypoints) && Array.isArray(read.legs) ? read : null;
        this.isCalculating = status === CALCULATING;
        this.hasNoDepths = status === NO_DEPTHS;
        this.#connect();
    }

    /** The ways between the waypoints: those that did not change stay */
    #connect(): void {
        const found = new Map<string, PlanPath['legs'][number]>();
        const key = (a: PlanPoint, b: PlanPoint): string => [a.lat, a.lon, b.lat, b.lon, !!b.direct].join();
        this.#path?.waypoints.forEach((to, i, all) => {
            const leg = i ? this.#path!.legs[i - 1] : undefined;
            if (leg) {
                found.set(key(all[i - 1], to), leg);
            }
        });
        const { waypoints } = this;
        this.legs = waypoints.slice(1).map((to, i) => {
            const from = waypoints[i];
            const leg = found.get(key(from, to));
            if (!leg) {
                return { points: [from, to], distance: 0, problems: [], noWay: false, isReady: false, isDetour: false };
            }
            const points = leg.points.map(toPoint);
            const straight = haversine(from.lat, from.lon, to.lat, to.lon) / M_PER_NM;
            return {
                points,
                distance: leg.distance,
                problems: leg.problems.map(problem => ({
                    type: problem.type,
                    points: cutLine(points, toPoint(problem.from), toPoint(problem.to)),
                })),
                noWay: !!leg.noWay,
                isReady: true,
                isDetour: leg.distance > straight * DETOUR.factor && leg.distance > straight + DETOUR.distance,
            };
        });
    }

    #set(waypoints: PlanPoint[]): void {
        const json = JSON.stringify(waypoints);
        this.waypoints = waypoints;
        this.#before = null;
        this.#sent = { json, until: Date.now() + CONFIRM_MS };
        this.#connect();
        this.#write(json);
    }

    /** Other waypoints */
    change(waypoints: PlanPoint[]): void {
        if (waypoints.length > MAX_WAYPOINTS) {
            this.cancelDrag();
            return;
        }
        this.#undo.push(this.#before || this.waypoints);
        this.#undo.splice(0, this.#undo.length - MAX_UNDO);
        // about 10 cm
        const round = (v: number): number => Math.round(v * 1e6) / 1e6;
        this.#set(waypoints.map(p => ({ ...p, lat: round(p.lat), lon: round(p.lon) })));
    }

    /** The same way back */
    reverse(): void {
        const { waypoints } = this;
        this.change(
            // how one gets to a waypoint is now how one gets to the one before
            [...waypoints].reverse().map(({ direct: _direct, ...point }, i) => ({
                ...point,
                ...(waypoints[waypoints.length - i]?.direct ? { direct: true } : undefined),
            })),
        );
    }

    /** Straight to this waypoint, or where the water is deep enough */
    toggleDirect(index: number): void {
        this.change(
            this.waypoints.map((waypoint, i) => {
                const { direct, ...point } = waypoint;
                return i !== index ? waypoint : direct ? point : { ...point, direct: true };
            }),
        );
    }

    /**
     * The waypoints with another one; a straight line stays straight on both sides of it
     *
     * @param index its place
     * @param point where it is
     */
    insert(index: number, point: PlanPoint): PlanPoint[] {
        const waypoints = [...this.waypoints];
        const direct = waypoints[index]?.direct;
        waypoints.splice(index, 0, { lat: point.lat, lon: point.lon, ...(direct ? { direct } : undefined) });
        return waypoints;
    }

    undo(): void {
        const waypoints = this.#undo.pop();
        if (waypoints) {
            this.#set(waypoints);
        }
    }

    /** A waypoint moves with the finger; the adapter gets it at the end, with `drop()` */
    drag(waypoints: PlanPoint[]): void {
        this.#before ||= this.waypoints;
        this.waypoints = waypoints;
        this.#connect();
    }

    /** The finger is up */
    drop(): void {
        if (this.#before) {
            this.change(this.waypoints);
        }
    }

    /** It was no movement of a waypoint */
    cancelDrag(): void {
        if (this.#before) {
            this.waypoints = this.#before;
            this.#before = null;
            this.#connect();
        }
    }
}
