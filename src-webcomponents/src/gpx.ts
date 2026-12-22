/**
 * Routes as GPX files: to take a planned route to a chart plotter on its memory card, and to plan with a route it saved
 * there. Without the DOM: the tests read it with Node.
 */
// with the extension: the tests load this file without a bundler
import type { PlanPoint } from './routePlan.ts';

export interface GpxRoute {
    name: string;
    points: PlanPoint[];
}

/** The longest name the adapter keeps */
const NAME_LENGTH = 40;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(text: string): string {
    const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(text);
    if (cdata) {
        return cdata[1].trim();
    }
    return text
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
            if (code[0] !== '#') {
                return ENTITIES[code] ?? all;
            }
            const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
            return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
        })
        .replace(/\s+/g, ' ')
        .trim();
}

function encode(text: string): string {
    return text.replace(/[&<>"']/g, c => `&${Object.keys(ENTITIES).find(name => ENTITIES[name] === c)};`);
}

/** The elements of this name in the text, with or without a prefix of the namespace */
function elements(text: string, name: string): { attributes: string; content: string }[] {
    const tag = new RegExp(`<(?:[\\w.-]+:)?${name}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${name}\\s*>)`, 'g');
    return [...text.matchAll(tag)].map(match => ({ attributes: match[1] || '', content: match[2] || '' }));
}

function readNumber(attributes: string, name: string): number {
    const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*["']\\s*([-+]?[0-9.]+(?:e[-+]?\\d+)?)\\s*["']`, 'i').exec(
        attributes,
    );
    return match ? Number(match[1]) : NaN;
}

/** The name of the element itself, not of one in it */
function readName(content: string, inner: string[]): string {
    let own = content.replace(/<(?:[\w.-]+:)?extensions\b[\s\S]*?<\/(?:[\w.-]+:)?extensions\s*>/g, '');
    for (const name of inner) {
        own = own.replace(
            new RegExp(`<(?:[\\w.-]+:)?${name}\\b(?:[^>]*?/>|[\\s\\S]*?</(?:[\\w.-]+:)?${name}\\s*>)`, 'g'),
            '',
        );
    }
    const match = /<(?:[\w.-]+:)?name\s*>([\s\S]*?)<\/(?:[\w.-]+:)?name\s*>/.exec(own);
    return match ? decode(match[1]).substring(0, NAME_LENGTH) : '';
}

function readPoints(text: string, name: string): PlanPoint[] {
    const points: PlanPoint[] = [];
    for (const { attributes, content } of elements(text, name)) {
        const lat = readNumber(attributes, 'lat');
        const lon = readNumber(attributes, 'lon');
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
            const pointName = readName(content, []);
            // about 10 cm
            const round = (v: number): number => Math.round(v * 1e6) / 1e6;
            points.push({ lat: round(lat), lon: round(lon), ...(pointName ? { name: pointName } : undefined) });
        }
    }
    return points;
}

/**
 * The routes in a GPX file. If it has none, its waypoints in their order are one; tracks are no routes
 *
 * @param text the file
 * @returns the routes with at least two points
 */
export function readGpx(text: string): GpxRoute[] {
    const gpx = text.replace(/<!--[\s\S]*?-->/g, '');
    const routes = elements(gpx, 'rte')
        .map(({ content }) => ({ name: readName(content, ['rtept']), points: readPoints(content, 'rtept') }))
        .filter(route => route.points.length > 1);
    if (routes.length) {
        return routes;
    }
    const outside = gpx.replace(/<(?:[\w.-]+:)?trk\b[\s\S]*?<\/(?:[\w.-]+:)?trk\s*>/g, '');
    const points = readPoints(outside, 'wpt');
    const metadata = elements(outside, 'metadata')[0];
    return points.length > 1 ? [{ name: metadata ? readName(metadata.content, ['author']) : '', points }] : [];
}

/**
 * The points the boat goes along: the waypoints with their names, and the turns between them
 *
 * @param waypoints the planned ones
 * @param legs the way from each one to the next, with both of them
 */
export function getRoutePoints(waypoints: PlanPoint[], legs: { points: PlanPoint[] }[]): PlanPoint[] {
    const points: PlanPoint[] = [];
    waypoints.forEach((waypoint, i) => {
        points.push({ lat: waypoint.lat, lon: waypoint.lon, name: waypoint.name || `WP${i + 1}` });
        const turns = legs[i]?.points.slice(1, -1) || [];
        turns.forEach(({ lat, lon }, j) => points.push({ lat, lon, name: `WP${i + 1}-${j + 1}` }));
    });
    return points;
}

/**
 * A GPX file with one route
 *
 * @param name of the route
 * @param points with their names
 * @param time when it was made
 */
export function writeGpx(name: string, points: PlanPoint[], time: Date): string {
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<gpx version="1.1" creator="ioBroker.nmea" xmlns="http://www.topografix.com/GPX/1/1">',
        `  <metadata><name>${encode(name)}</name><time>${time.toISOString().replace(/\.\d+Z$/, 'Z')}</time></metadata>`,
        '  <rte>',
        `    <name>${encode(name)}</name>`,
        ...points.map(
            point =>
                `    <rtept lat="${point.lat.toFixed(6)}" lon="${point.lon.toFixed(6)}">${
                    point.name ? `<name>${encode(point.name)}</name>` : ''
                }</rtept>`,
        ),
        '  </rte>',
        '</gpx>',
        '',
    ].join('\n');
}
