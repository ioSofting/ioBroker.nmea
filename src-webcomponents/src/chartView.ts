/** Where the points of the earth lie on the chart of the plotter, in Web Mercator like the tiles of the map */
import { MERCATOR_M_PER_PX } from './MapTiles';
import { DEG_TO_RAD, formatNum, fromMercator, M_PER_NM, toMercator } from './nautic';

export interface Point {
    lat: number;
    lon: number;
}

export interface Pixel {
    x: number;
    y: number;
}

export interface ChartView {
    w: number;
    h: number;
    /** Where `center` is on the screen */
    cx: number;
    cy: number;
    center: Point;
    metersPerPx: number;
    /** What the chart is turned by, degrees clockwise */
    rotation: number;
    courseUp: boolean;
    toScreen: (p: Point) => Pixel;
    toEarth: (p: Pixel) => Point;
}

function rotate(x: number, y: number, deg: number): Pixel {
    const sin = Math.sin(deg * DEG_TO_RAD);
    const cos = Math.cos(deg * DEG_TO_RAD);
    return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/**
 * @param w width of the chart, px
 * @param h height of the chart, px
 * @param center the point in the middle
 * @param rangeNm from the middle to the nearest edge, NM
 * @param rotation what the chart is turned by, degrees clockwise
 * @param courseUp the course is up: there is more to see ahead of the boat than behind it
 */
export function makeView(
    w: number,
    h: number,
    center: Point,
    rangeNm: number,
    rotation: number,
    courseUp: boolean,
): ChartView {
    const cx = w / 2;
    const cy = courseUp ? h * 0.66 : h / 2;
    const metersPerPx = (rangeNm * M_PER_NM) / (Math.min(w, h) / 2);
    // the width of the world in pixels
    const world = (256 * MERCATOR_M_PER_PX * Math.cos(center.lat * DEG_TO_RAD)) / metersPerPx;
    const c = toMercator(center.lat, center.lon);
    return {
        w,
        h,
        cx,
        cy,
        center,
        metersPerPx,
        rotation,
        courseUp,
        toScreen: p => {
            const m = toMercator(p.lat, p.lon);
            // the short way across the date line
            const dx = ((m.x - c.x + 1.5) % 1) - 0.5;
            const r = rotate(dx * world, (m.y - c.y) * world, rotation);
            return { x: cx + r.x, y: cy + r.y };
        },
        toEarth: p => {
            const r = rotate(p.x - cx, p.y - cy, -rotation);
            const point = fromMercator(c.x + r.x / world, c.y + r.y / world);
            return { lat: point.lat, lon: ((point.lon + 540) % 360) - 180 };
        },
    };
}

const NICE_NM = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200];

/** The largest step of a scale that is not longer than this */
export function niceBelow(nm: number): number {
    return [...NICE_NM].reverse().find(n => n <= nm) ?? NICE_NM[0];
}

/** `140 m`, `2.35 NM`, `12.4 NM`; `—` without a value */
export function formatDistance(nm: number | null, comma: boolean): string {
    if (nm === null || !Number.isFinite(nm)) {
        return '—';
    }
    if (nm < 0.1) {
        return `${Math.round(nm * M_PER_NM)} m`;
    }
    return `${formatNum(nm, nm < 10 ? 2 : nm < 100 ? 1 : 0, comma)} NM`;
}

/** `12 min`, `3 h 05 min`; `—` without a value or for days */
export function formatMinutes(minutes: number | null): string {
    if (minutes === null || !Number.isFinite(minutes) || minutes >= 100 * 60) {
        return '—';
    }
    const all = Math.round(minutes);
    return all < 60 ? `${all} min` : `${Math.floor(all / 60)} h ${String(all % 60).padStart(2, '0')} min`;
}

/** The `points` of a `<polyline>` */
export function polyline(points: Pixel[]): string {
    return points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}
