/**
 * Pure helpers shared by the components: angles, the polar coordinates of the dials, positions on the earth and
 * the formatting of numbers. The same calculations as in the native widgets (`src-devices/src/`).
 */

export const DEG_TO_RAD = Math.PI / 180;

/** The adapter writes speeds in knots, AIS reports them in m/s */
export const MS_TO_KN = 1.9438444924574;

export const M_PER_NM = 1852;

const EARTH_RADIUS_M = 6_371_000;

/** 0..360 */
export function normDeg(deg: number): number {
    return ((deg % 360) + 360) % 360;
}

/** -180..180 */
export function signedDeg(deg: number): number {
    const d = normDeg(deg);
    return d > 180 ? d - 360 : d;
}

/** The smallest angle between two bearings, 0..180 */
export function angularDiff(a: number, b: number): number {
    const d = normDeg(a - b);
    return d > 180 ? 360 - d : d;
}

/**
 * A point of a dial in compass convention: 0° up, clockwise
 *
 * @param cx center x
 * @param cy center y
 * @param r radius
 * @param deg bearing
 */
export function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
    const a = deg * DEG_TO_RAD;
    return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

/** An annular sector between two bearings */
export function sectorPath(cx: number, cy: number, rInner: number, rOuter: number, from: number, to: number): string {
    const sweep = normDeg(to - from);
    const largeArc = sweep > 180 ? 1 : 0;
    const p1 = polar(cx, cy, rOuter, from);
    const p2 = polar(cx, cy, rOuter, to);
    const p3 = polar(cx, cy, rInner, to);
    const p4 = polar(cx, cy, rInner, from);
    return `M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x} ${p4.y} Z`;
}

/** An arc between two bearings, clockwise */
export function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
    const sweep = normDeg(to - from);
    const p1 = polar(cx, cy, r, from);
    const p2 = polar(cx, cy, r, to);
    return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${p2.x} ${p2.y}`;
}

/**
 * Keeps the angles of rotating parts continuous, so a CSS transition from 359° to 1° turns by 2° and not back
 * by 358°: every new value is taken as the equivalent within ±180° of the last one
 */
export class AngleUnwrapper {
    readonly #angles = new Map<string, number>();

    /**
     * The angle to draw for this value
     *
     * @param key which rotating part
     * @param target the new angle; null keeps the last one
     */
    get(key: string, target: number | null | undefined): number {
        const current = this.#angles.get(key);
        if (target === null || target === undefined || !Number.isFinite(target)) {
            return current ?? 0;
        }
        if (current === undefined) {
            this.#angles.set(key, target);
            return target;
        }
        const next = current + signedDeg(target - current);
        this.#angles.set(key, next);
        return next;
    }
}

/** A number of a state, or null */
export function toNumber(val: ioBroker.StateValue | undefined): number | null {
    if (val === null || val === undefined || val === '') {
        return null;
    }
    const n = typeof val === 'string' ? parseFloat(val.replace(',', '.')) : Number(val);
    return Number.isFinite(n) ? n : null;
}

/**
 * A number with fixed decimals and the decimal separator of the system; `—` without a value
 *
 * @param val the number
 * @param decimals digits after the separator
 * @param comma true if the system writes `1,5`
 */
export function formatNum(val: number | null | undefined, decimals: number, comma: boolean): string {
    if (val === null || val === undefined || !Number.isFinite(val)) {
        return '—';
    }
    const s = val.toFixed(decimals);
    return comma ? s.replace('.', ',') : s;
}

/** A bearing with three digits: `007` */
export function pad3(deg: number | null | undefined): string {
    if (deg === null || deg === undefined || !Number.isFinite(deg)) {
        return '---';
    }
    return (Math.round(normDeg(deg)) % 360).toString().padStart(3, '0');
}

/**
 * Meters east and north of a reference point - an equirectangular projection, accurate to centimeters over the
 * distances of a radar or an anchorage
 */
export function projectToMeters(
    lat: number,
    lon: number,
    refLat: number,
    refLon: number,
): { east: number; north: number } {
    const meanLat = (lat + refLat) * 0.5 * DEG_TO_RAD;
    return {
        east: (lon - refLon) * DEG_TO_RAD * Math.cos(meanLat) * EARTH_RADIUS_M,
        north: (lat - refLat) * DEG_TO_RAD * EARTH_RADIUS_M,
    };
}

/** The great-circle distance in meters */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLat = (lat2 - lat1) * DEG_TO_RAD;
    const dLon = (lon2 - lon1) * DEG_TO_RAD;
    const a =
        Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * Math.sin(dLon / 2) ** 2;
    return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** The 16 points of the compass, as the vis-2 widget shows them under the course */
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export function compassPoint(deg: number | null | undefined): string {
    if (deg === null || deg === undefined || !Number.isFinite(deg)) {
        return '--';
    }
    return POINTS[Math.round(normDeg(deg) / 22.5) % 16];
}

/** The initial great-circle bearing from the first to the second point, 0..360 */
export function bearingTo(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLon = (lon2 - lon1) * DEG_TO_RAD;
    const a = lat1 * DEG_TO_RAD;
    const b = lat2 * DEG_TO_RAD;
    return normDeg(
        Math.atan2(
            Math.sin(dLon) * Math.cos(b),
            Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(dLon),
        ) / DEG_TO_RAD,
    );
}

/** Where one is after this distance in this direction (great circle) */
export function movePoint(lat: number, lon: number, bearing: number, meters: number): { lat: number; lon: number } {
    const d = meters / EARTH_RADIUS_M;
    const a = lat * DEG_TO_RAD;
    const b = bearing * DEG_TO_RAD;
    const lat2 = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b));
    const dLon = Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(lat2));
    return { lat: lat2 / DEG_TO_RAD, lon: ((lon + dLon / DEG_TO_RAD + 540) % 360) - 180 };
}

/**
 * How far a point is beside a leg of a route, in meters: positive to the right of it (steer to port), negative to
 * the left
 */
export function crossTrack(
    from: { lat: number; lon: number },
    to: { lat: number; lon: number },
    at: { lat: number; lon: number },
): number {
    const d = haversine(from.lat, from.lon, at.lat, at.lon) / EARTH_RADIUS_M;
    const angle =
        (bearingTo(from.lat, from.lon, at.lat, at.lon) - bearingTo(from.lat, from.lon, to.lat, to.lon)) * DEG_TO_RAD;
    return Math.asin(Math.sin(d) * Math.sin(angle)) * EARTH_RADIUS_M;
}

/** A ship that moves */
export interface Motion {
    lat: number;
    lon: number;
    /** degrees */
    cog: number | null;
    /** knots */
    sog: number | null;
}

export interface Approach {
    /** The distance now, NM */
    distance: number;
    /** The smallest distance, NM; null if it cannot be calculated */
    cpa: number | null;
    /** Minutes until then; null if the ships do not come closer */
    tcpa: number | null;
}

/** Below this relative speed (m/s) two ships keep their distance */
const MIN_RELATIVE_SPEED = 0.15;

function velocity(ship: Motion): { east: number; north: number } | null {
    const speed = (ship.sog ?? NaN) / MS_TO_KN;
    if (!Number.isFinite(speed)) {
        return null;
    }
    if (ship.cog === null || !Number.isFinite(ship.cog)) {
        // the course is unknown because the ship lies still
        return speed < 0.25 ? { east: 0, north: 0 } : null;
    }
    return { east: speed * Math.sin(ship.cog * DEG_TO_RAD), north: speed * Math.cos(ship.cog * DEG_TO_RAD) };
}

/**
 * The closest point of approach (CPA) of two ships that keep course and speed, and the time to it (TCPA)
 *
 * @param own the own boat
 * @param target the other ship
 */
export function closestApproach(own: Motion, target: Motion): Approach {
    // the short way across the date line
    const pos = projectToMeters(target.lat, own.lon + signedDeg(target.lon - own.lon), own.lat, own.lon);
    const distance = Math.hypot(pos.east, pos.north) / M_PER_NM;
    const a = velocity(own);
    const b = velocity(target);
    if (!a || !b) {
        return { distance, cpa: null, tcpa: null };
    }
    const east = b.east - a.east;
    const north = b.north - a.north;
    const speed2 = east * east + north * north;
    if (speed2 < MIN_RELATIVE_SPEED ** 2) {
        return { distance, cpa: distance, tcpa: null };
    }
    const seconds = -(pos.east * east + pos.north * north) / speed2;
    if (seconds <= 0) {
        // they are already moving apart: it does not get closer than now
        return { distance, cpa: distance, tcpa: null };
    }
    return {
        distance,
        cpa: Math.hypot(pos.east + east * seconds, pos.north + north * seconds) / M_PER_NM,
        tcpa: seconds / 60,
    };
}

/** A point of the Web Mercator map, the whole world is 0..1 in both directions */
export function toMercator(lat: number, lon: number): { x: number; y: number } {
    const sin = Math.sin(Math.max(-85, Math.min(85, lat)) * DEG_TO_RAD);
    return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) };
}

/** The other way round */
export function fromMercator(x: number, y: number): { lat: number; lon: number } {
    return { lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / DEG_TO_RAD, lon: x * 360 - 180 };
}

/** The wind force of a wind speed in knots */
export function beaufort(knots: number | null): number | null {
    if (knots === null || !Number.isFinite(knots)) {
        return null;
    }
    return Math.min(12, Math.round((Math.max(0, knots) / MS_TO_KN / 0.836) ** (2 / 3)));
}

/** The arrow of the wind has its full size from this wind speed on, kn */
const FULL_ARROW_KN = 40;

/**
 * The arrow of the wind at the boat, for a wind from the north: it lies above the boat and points down at it. The
 * stronger the wind, the wider and longer it is.
 *
 * @param knots the wind speed; without one the arrow is as small as in a calm
 * @param gap from the middle of the boat to the tip
 * @returns the path around the middle of the boat, and how far the other end is away from there
 */
export function windArrow(knots: number | null, gap: number): { path: string; tail: number } {
    const force = Math.min(Math.max(knots || 0, 0), FULL_ARROW_KN) / FULL_ARROW_KN;
    const shaft = 1.5 + 7.5 * force;
    const head = shaft + 5 + 2 * force;
    const neck = gap + 12 + 10 * force;
    const tail = gap + 36 + 32 * force;
    return {
        path: `M 0 ${-gap} L ${head} ${-neck} L ${shaft} ${-neck} L ${shaft} ${-tail} L ${-shaft} ${-tail} L ${-shaft} ${-neck} L ${-head} ${-neck} Z`,
        tail,
    };
}

/**
 * How far the middle of a label lies behind the end of an arrow, so that the two only just do not touch
 *
 * @param width width of the label
 * @param height height of the label
 * @param deg the direction of the arrow on the screen
 */
export function labelDistance(width: number, height: number, deg: number): number {
    const sin = Math.abs(Math.sin(deg * DEG_TO_RAD));
    const cos = Math.abs(Math.cos(deg * DEG_TO_RAD));
    return Math.min(sin ? width / 2 / sin : Infinity, cos ? height / 2 / cos : Infinity);
}

/** A coordinate as on a sea chart: degrees and minutes, `54°24.350' N` */
export function formatCoordinate(val: number, axis: 'lat' | 'lon', comma: boolean): string {
    const letter = axis === 'lat' ? (val < 0 ? 'S' : 'N') : val < 0 ? 'W' : 'E';
    // round first, so that 59.9996 minutes become the next degree
    const minutes = Math.round(Math.abs(val) * 60_000) / 1000;
    const degrees = Math.floor(minutes / 60);
    const rest = formatNum(minutes - degrees * 60, 3, comma).padStart(6, '0');
    return `${String(degrees).padStart(axis === 'lat' ? 2 : 3, '0')}°${rest}' ${letter}`;
}
