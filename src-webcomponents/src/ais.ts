/**
 * The AIS targets of the adapter, for the radar and the chart plotter.
 *
 * The adapter writes every AIS target as one state with the canboat fields as JSON
 * (`<instance>.aisClassAPositionReport.<MMSI>`, ...). The elements ask only for the states below these channels
 * (`getObjectViewSystem`), from time to time again for new ones.
 */
import type { WebComponentSocket } from '@iobroker/web-components';

import { MS_TO_KN, normDeg } from './nautic.ts';

/** The channels of AIS targets with a position (`WELL_KNOWN_AIS_GROUPS` of the adapter) */
export const AIS_GROUPS = [
    'aisClassAPositionReport',
    'aisClassBPositionReport',
    'aisAidsToNavigationAtonReport',
    'aisUtcAndDateReport',
];

/** More positions, and the channels with the names, the callsigns and the destinations of the ships */
export const AIS_DETAIL_GROUPS = [
    'aisClassBExtendedPositionReport',
    'aisSarAircraftPositionReport',
    'aisClassAStaticAndVoyageRelatedData',
    'aisClassBStaticDataMsg24PartA',
    'aisClassBStaticDataMsg24PartB',
];

/** New targets are looked for this often */
export const DISCOVERY_MS = 60_000;
const TRAIL_MAX_POINTS = 60;
const TRAIL_MAX_AGE_MS = 30 * 60_000;
const RAD_TO_DEG = 180 / Math.PI;

export type AisClass = 'A' | 'B' | 'AtoN' | 'SAR' | 'Other';

export interface AisTarget {
    mmsi: string;
    lat: number;
    lon: number;
    /** degrees; NaN if unknown */
    cog: number;
    /** degrees; NaN if unknown */
    heading: number;
    /** knots */
    sog: number;
    cls: AisClass;
    name: string;
    /** The own transponder, heard on the bus: no other ship */
    own: boolean;
    lastSeen: number;
    trail: { lat: number; lon: number; ts: number }[];
}

/** What a ship tells about itself in other telegrams than its position */
export interface AisDetails {
    name?: string;
    callsign?: string;
    type?: string;
    destination?: string;
    /** meters */
    length?: number;
    /** meters */
    beam?: number;
    /** Where the antenna is, meters from the bow and from the starboard side */
    fromBow?: number;
    fromStarboard?: number;
}

/** What a ship looks like */
export type ShipKind =
    | 'sail'
    | 'sailCat'
    | 'motor'
    | 'motorCat'
    | 'ferry'
    | 'fast'
    | 'cargo'
    | 'tanker'
    | 'fishing'
    | 'work'
    | 'other';

/** The kinds by the beginning of the type (`SHIP_TYPE` of canboat) */
const SHIP_KINDS: [RegExp, ShipKind][] = [
    [/^sailing/i, 'sail'],
    [/^pleasure/i, 'motor'],
    [/^passenger/i, 'ferry'],
    [/^(high speed|wing in ground)/i, 'fast'],
    [/^cargo/i, 'cargo'],
    [/^tanker/i, 'tanker'],
    [/^fishing/i, 'fishing'],
    [/^(towing|tug|engaged in|pilot|sar$|port tender|anti-pollution|law|medical)/i, 'work'],
];

/**
 * What a ship looks like. AIS knows no catamarans, but no other yacht is about half as wide as long
 *
 * @param details the type and the size of the ship
 */
export function getShipKind(details: AisDetails): ShipKind {
    const { type = '', length = 0, beam = 0 } = details;
    const kind = SHIP_KINDS.find(([pattern]) => pattern.test(type))?.[1] ?? 'other';
    const isCatamaran = length >= 8 && length <= 40 && beam >= length * 0.45;
    if (isCatamaran && kind === 'sail') {
        return 'sailCat';
    }
    return isCatamaran && kind === 'motor' ? 'motorCat' : kind;
}

/** A hue per MMSI: neighbouring numbers land far apart on the color wheel */
export function shipColor(mmsi: string): string {
    let h = 0;
    for (let i = 0; i < mmsi.length; i++) {
        h = Math.imul(h ^ mmsi.charCodeAt(i), 2_654_435_761) | 0;
    }
    return `hsl(${((h % 360) + 360) % 360} 75% 62%)`;
}

export function classify(id: string): AisClass {
    if (id.includes('aisAidsToNavigation')) {
        return 'AtoN';
    }
    if (id.includes('SafetyRelatedBroadcast') || id.includes('aisSarAircraft')) {
        return 'SAR';
    }
    if (id.includes('aisClassA')) {
        return 'A';
    }
    if (id.includes('aisClassB')) {
        return 'B';
    }
    return 'Other';
}

/**
 * Looks for the AIS states below the channels of the adapter
 *
 * @param socket the connection of the host
 * @param instance e.g. `nmea.0`
 * @param groups the channels
 * @returns the IDs, sorted
 */
export async function findAisStates(socket: WebComponentSocket, instance: string, groups: string[]): Promise<string[]> {
    const ids: string[] = [];
    for (const group of groups) {
        const prefix = `${instance}.${group}.`;
        try {
            const objects = await socket.getObjectViewSystem('state', prefix, `${prefix}香`);
            ids.push(...Object.keys(objects || {}));
        } catch {
            // no such channel
        }
    }
    return ids.sort();
}

/** The adapter writes the fields of the PGN as JSON */
function parseFields(val: unknown): Record<string, unknown> | null {
    if (typeof val === 'string') {
        try {
            const fields: unknown = JSON.parse(val);
            return fields && typeof fields === 'object' ? (fields as Record<string, unknown>) : null;
        } catch {
            return null;
        }
    }
    return val && typeof val === 'object' ? (val as Record<string, unknown>) : null;
}

/** NaN for a field that is missing or null: `Number(null)` would be 0, a position off Africa */
function numOf(val: unknown): number {
    return typeof val === 'number' || (typeof val === 'string' && val.trim()) ? Number(val) : NaN;
}

function textOf(val: unknown): string {
    // AIS fills texts up with "@"
    return typeof val === 'string' ? val.replace(/@+$/, '').trim() : '';
}

/** The targets of one instance, kept up to date from its states */
export class AisTargets {
    readonly targets = new Map<string, AisTarget>();

    readonly details = new Map<string, AisDetails>();

    /** The time stamp of the last value taken per AIS state */
    readonly #taken = new Map<string, number>();

    clear(): void {
        this.targets.clear();
        this.details.clear();
        this.#taken.clear();
    }

    /**
     * Takes the new values of the AIS states into the targets
     *
     * @param ids the AIS states
     * @param states the values
     * @param getName the name of the object of a state
     * @param staleMinutes targets not seen for twice this time are forgotten
     * @param now the time on the clock of the states
     */
    update(
        ids: string[],
        states: Record<string, ioBroker.State | null | undefined>,
        getName: (id: string) => string,
        staleMinutes: number,
        now = Date.now(),
    ): void {
        for (const id of ids) {
            const state = states[id];
            if (!state?.val || this.#taken.get(id) === state.ts) {
                continue;
            }
            this.#taken.set(id, state.ts);
            const fields = parseFields(state.val);
            if (!fields) {
                continue;
            }
            const userId = fields.userId;
            const mmsi =
                typeof userId === 'number' || typeof userId === 'string' ? String(userId) : id.split('.').pop() || '';
            if (!mmsi) {
                continue;
            }
            this.#takeDetails(mmsi, fields);
            const lat = numOf(fields.latitude);
            const lon = numOf(fields.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
                continue;
            }
            // canboat reports angles in radians and speeds in m/s
            const cogRaw = numOf(fields.cog ?? fields.courseOverGroundReference);
            const headingRaw = numOf(fields.heading ?? fields.trueHeading);
            const sogRaw = numOf(fields.sog);
            const ts = state.ts || now;
            const existing = this.targets.get(mmsi);
            const trail = (existing?.trail || []).filter(p => p.ts >= ts - TRAIL_MAX_AGE_MS);
            const last = trail[trail.length - 1];
            if (!last || Math.abs(last.lat - lat) >= 5e-5 || Math.abs(last.lon - lon) >= 5e-5 || ts - last.ts >= 1000) {
                trail.push({ lat, lon, ts });
            }
            const source = textOf(fields.aisTransceiverInformation);
            this.targets.set(mmsi, {
                mmsi,
                lat,
                lon,
                cog: Number.isFinite(cogRaw) ? normDeg(cogRaw * RAD_TO_DEG) : NaN,
                heading: Number.isFinite(headingRaw) ? normDeg(headingRaw * RAD_TO_DEG) : NaN,
                sog: Number.isFinite(sogRaw) ? sogRaw * MS_TO_KN : 0,
                cls: classify(id),
                name: textOf(fields.name) || textOf(fields.atonName) || textOf(fields.callsign) || getName(id),
                own: source.startsWith('Own information') || source.endsWith('transmission'),
                lastSeen: ts,
                trail: trail.slice(-TRAIL_MAX_POINTS),
            });
        }
        // forget what has not been seen for long
        const cutoff = now - 2 * staleMinutes * 60_000;
        for (const [mmsi, target] of this.targets) {
            if (target.lastSeen < cutoff) {
                this.targets.delete(mmsi);
            }
        }
    }

    #takeDetails(mmsi: string, fields: Record<string, unknown>): void {
        const details = this.details.get(mmsi) || {};
        details.name = textOf(fields.name) || textOf(fields.atonName) || details.name;
        details.callsign = textOf(fields.callsign) || details.callsign;
        details.type = textOf(fields.typeOfShip) || details.type;
        details.destination = textOf(fields.destination) || details.destination;
        const length = numOf(fields.length);
        const beam = numOf(fields.beam);
        details.length = length > 0 ? length : details.length;
        details.beam = beam > 0 ? beam : details.beam;
        const fromBow = numOf(fields.positionReferenceFromBow);
        const fromStarboard = numOf(fields.positionReferenceFromStarboard);
        if (fromBow > 0) {
            details.fromBow = fromBow;
        }
        if (fromStarboard > 0) {
            details.fromStarboard = fromStarboard;
        }
        this.details.set(mmsi, details);
    }
}
