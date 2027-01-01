/**
 * The PGNs that other adapters, e.g. marine-nav, may put on the bus through nmea with the message "writePgn": a man
 * overboard (127233) and the navigation to a waypoint (129283 cross track error, 129284 navigation data, 129285 route
 * and waypoint information), which a chart plotter shows and an autopilot in Track follows. No other PGN: an adapter
 * cannot switch the autopilot or anything else this way, and only the fields of these PGNs are taken.
 *
 * sendTo('nmea.0', 'writePgn', { pgn: 129284, fields: { distanceToWaypoint: 1234, ... } }) answers `{ ok: true }` or
 * `{ error }`. The values are in the units of canboat: m, m/s, rad, degrees for positions, seconds since midnight for a
 * time, days since 1970 for a date; a lookup by its name or its number.
 */

/** The fields each PGN may have; 129285 also has `list`, its waypoints */
const FIELDS: Record<number, string[]> = {
    127233: [
        'sid',
        'mobEmitterId',
        'manOverboardStatus',
        'activationTime',
        'positionSource',
        'positionDate',
        'positionTime',
        'latitude',
        'longitude',
        'cogReference',
        'cog',
        'sog',
        'mmsiOfVesselOfOrigin',
        'mobEmitterBatteryLowStatus',
    ],
    129283: ['sid', 'xteMode', 'navigationTerminated', 'xte'],
    129284: [
        'sid',
        'distanceToWaypoint',
        'courseBearingReference',
        'perpendicularCrossed',
        'arrivalCircleEntered',
        'calculationType',
        'etaTime',
        'etaDate',
        'bearingOriginToDestinationWaypoint',
        'bearingPositionToDestinationWaypoint',
        'originWaypointNumber',
        'destinationWaypointNumber',
        'destinationLatitude',
        'destinationLongitude',
        'waypointClosingVelocity',
    ],
    129285: [
        'startRps',
        'nitems',
        'databaseId',
        'routeId',
        'navigationDirectionInRoute',
        'supplementaryRouteWpDataAvailable',
        'routeName',
    ],
};

/** The fields of a waypoint of 129285 */
const WAYPOINT_FIELDS = ['wpId', 'wpName', 'wpLatitude', 'wpLongitude'];
const MAX_WAYPOINTS = 10;
const MAX_TEXT = 32;

/** As the devices that send them: the navigation and the man overboard come first */
const PRIORITIES: Record<number, number> = { 127233: 3, 129283: 3, 129284: 3, 129285: 6 };

/** At most so many PGNs in a second, of all adapters together */
export const MAX_PER_SECOND = 20;

export const WRITABLE_PGNS = Object.keys(FIELDS).map(Number);

/** A PGN to write, as the driver takes it */
export interface BusPgn {
    pgn: number;
    prio: number;
    dst: number;
    src: number;
    fields: Record<string, unknown> & { sid: number };
}

/**
 * The fields of an object that may be taken, or the reason why not
 *
 * @param given what the adapter sent
 * @param allowed the names that may be there
 */
function takeFields(given: unknown, allowed: string[]): Record<string, string | number> {
    if (!given || typeof given !== 'object' || Array.isArray(given)) {
        throw new Error('fields is not an object');
    }
    const fields: Record<string, string | number> = {};
    for (const [name, value] of Object.entries(given as Record<string, unknown>)) {
        if (!allowed.includes(name)) {
            throw new Error(`the field "${name}" may not be written`);
        }
        if (typeof value === 'number' && Number.isFinite(value)) {
            fields[name] = value;
        } else if (typeof value === 'string' && value.length <= MAX_TEXT) {
            fields[name] = value;
        } else if (value !== null && value !== undefined) {
            throw new Error(`the field "${name}" is not a number or a short text`);
        }
    }
    return fields;
}

/**
 * Checks a message "writePgn" of another adapter
 *
 * @param message what the adapter sent: `{pgn, fields}`, for 129285 with `fields.list`
 * @param src the address of nmea on the bus
 * @returns the PGN for the driver; throws with the reason if it may not be written
 */
export function checkPgnRequest(message: unknown, src: number): BusPgn {
    if (!message || typeof message !== 'object') {
        throw new Error('no PGN');
    }
    const { pgn, fields } = message as { pgn?: unknown; fields?: unknown };
    const number = typeof pgn === 'string' ? Number(pgn) : pgn;
    if (typeof number !== 'number' || !FIELDS[number]) {
        throw new Error(`PGN ${String(pgn)} may not be written; only ${WRITABLE_PGNS.join(', ')}`);
    }
    let list: unknown = undefined;
    let rest = fields;
    if (number === 129285 && fields && typeof fields === 'object' && 'list' in fields) {
        ({ list, ...rest } = fields as { list?: unknown });
    }
    const taken: Record<string, unknown> = takeFields(rest, FIELDS[number]);
    if (list !== undefined) {
        if (!Array.isArray(list) || list.length > MAX_WAYPOINTS) {
            throw new Error(`list has more than ${MAX_WAYPOINTS} waypoints or is not a list`);
        }
        taken.list = list.map(item => takeFields(item, WAYPOINT_FIELDS));
        taken.nitems = list.length;
    }
    // 129285 has no sid: the driver writes only the fields of the PGN
    return { pgn: number, prio: PRIORITIES[number], dst: 255, src, fields: { sid: 0, ...taken } };
}

/** Counts the PGNs of the last second: an adapter that sends too many is refused */
export class PgnRate {
    private second = 0;
    private count = 0;

    /**
     * @param now the time (ms)
     * @returns whether one more may be sent
     */
    take(now = Date.now()): boolean {
        const second = Math.floor(now / 1000);
        if (second !== this.second) {
            this.second = second;
            this.count = 0;
        }
        this.count++;
        return this.count <= MAX_PER_SECOND;
    }
}
