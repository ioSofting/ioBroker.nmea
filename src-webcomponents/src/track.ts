/** The track of the boat from a history instance, for the anchorage and the chart plotter */
import type { WebComponentSocket } from '@iobroker/web-components';

// with the extension: the tests load this file without a bundler
import { toNumber } from './nautic.ts';

export interface TrackPoint {
    lat: number;
    lon: number;
    ts: number;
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
