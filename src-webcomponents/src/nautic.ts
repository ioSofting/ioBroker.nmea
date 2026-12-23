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

/**
 * Where the two ships are when they come closest, `minutes` from now (the TCPA of {@link closestApproach}): the line
 * between the two places is the CPA.
 *
 * @param own the own boat
 * @param target the other ship, at its last report
 * @param minutes the time to the closest approach
 * @param ageHours how old the last report of the other ship is: it moved on since
 */
export function approachPoints(
    own: Motion,
    target: Motion,
    minutes: number,
    ageHours = 0,
): { own: { lat: number; lon: number }; other: { lat: number; lon: number } } {
    const hours = minutes / 60;
    return {
        own: movePoint(own.lat, own.lon, own.cog || 0, (own.sog || 0) * hours * M_PER_NM),
        other: movePoint(target.lat, target.lon, target.cog || 0, (target.sog || 0) * (hours + ageHours) * M_PER_NM),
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

/** The drop of the wind has its full size from this wind speed on, kn */
const FULL_DROP_KN = 40;

/** From the tip of the drop to the middle of its round part, in radii */
const DROP_LENGTH = 2.15;

/**
 * The drop of the wind at the boat, for a wind from the north: it lies above the boat, its tip points down at it. Its
 * sides are straight. It is a little larger in a strong wind.
 *
 * @param knots the wind speed; without one the drop is as small as in a calm
 * @param gap from the middle of the boat to the tip
 * @returns the path around the middle of the boat, the radius of the round part and how far its middle is away
 */
export function windDrop(knots: number | null, gap: number): { path: string; radius: number; center: number } {
    const force = Math.min(Math.max(knots || 0, 0), FULL_DROP_KN) / FULL_DROP_KN;
    const radius = 20 + 4 * force;
    const center = gap + DROP_LENGTH * radius;
    const at = (x: number, y: number): string => `${(x * radius).toFixed(2)} ${(-gap - y * radius).toFixed(2)}`;
    // the sides are the tangents from the tip to the circle, so they run into it without a corner
    const x = Math.sqrt(1 - 1 / DROP_LENGTH ** 2);
    const y = DROP_LENGTH - 1 / DROP_LENGTH;
    return {
        path: `M ${at(0, 0)} L ${at(x, y)} A ${radius} ${radius} 0 1 0 ${at(-x, y)} Z`,
        radius,
        center,
    };
}

/** A rectangle on the screen */
export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** A name that belongs to a point of the chart */
export interface ChartLabel {
    x: number;
    y: number;
    /** Width of the text, px */
    width: number;
    /** It is always shown, if need be over others: a ship that comes too close */
    always?: boolean;
    /** The place it had until now (index of {@link LABEL_PLACES}): it stays there as long as it fits */
    place?: number;
}

/** Height of a name, px */
export const LABEL_HEIGHT = 14;

/** Where a name can stand around its point, the best place first: `x` of its end next to the point, `y` of its top */
export const LABEL_PLACES: { x: number; y: number; anchor: 'start' | 'middle' | 'end' }[] = [
    { x: 17, y: 3, anchor: 'start' },
    { x: 17, y: -17, anchor: 'start' },
    { x: -17, y: 3, anchor: 'end' },
    { x: -17, y: -17, anchor: 'end' },
    { x: 0, y: 16, anchor: 'middle' },
    { x: 0, y: -30, anchor: 'middle' },
];

/** About how wide a text is in a sans serif font, px; rather too wide than too narrow */
export function textWidth(text: string, fontSize: number): number {
    let width = 0;
    for (const char of text) {
        if (/[\u1100-\uffff]/.test(char)) {
            width += 1;
        } else if (/[\sIijl1.,:;'|!-]/.test(char)) {
            width += 0.36;
        } else {
            width += /[a-z]/.test(char) ? 0.57 : 0.71;
        }
    }
    return width * fontSize;
}

function overlaps(a: Box, b: Box): boolean {
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Finds a place for the names on the chart, so that they cover neither each other nor a symbol. A name that finds
 * none is left out.
 *
 * @param labels the names, the most important one first
 * @param symbols what must not be covered
 * @param view the size of the chart: a name does not stick out of it
 * @param view.w its width, px
 * @param view.h its height, px
 * @param max at most so many names, besides those that are always shown
 * @returns the index of {@link LABEL_PLACES} for every name, null if it is left out
 */
export function placeLabels(
    labels: ChartLabel[],
    symbols: Box[],
    view: { w: number; h: number },
    max = Infinity,
): (number | null)[] {
    const placed: Box[] = [];
    return labels.map(label => {
        if (!label.always && placed.length >= max) {
            return null;
        }
        const boxes = LABEL_PLACES.map(({ x, y, anchor }) => ({
            x: label.x + x - (anchor === 'start' ? 0 : anchor === 'end' ? label.width : label.width / 2),
            y: label.y + y,
            w: label.width,
            h: LABEL_HEIGHT,
        }));
        const order = [...boxes.keys()];
        if (label.place !== undefined && boxes[label.place]) {
            order.unshift(label.place);
        }
        const inView = order.filter(i => {
            const box = boxes[i];
            return box.x >= 0 && box.y >= 0 && box.x + box.w <= view.w && box.y + box.h <= view.h;
        });
        const readable = inView.filter(i => !placed.some(box => overlaps(boxes[i], box)));
        let place = readable.find(i => !symbols.some(box => overlaps(boxes[i], box))) ?? null;
        if (place === null && label.always) {
            // rather over a symbol than over another name, and rather anywhere than not at all
            place = readable[0] ?? inView[0] ?? 0;
        }
        if (place !== null) {
            placed.push(boxes[place]);
        }
        return place;
    });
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
