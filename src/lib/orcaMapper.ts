/**
 * Turns the values of an Orca Core into the messages of the bus, as canboatjs decodes them. So everything that works
 * with a gateway works with an Orca Core too: states, wind, AIS targets, anchor alarm, track, Signal K.
 *
 * Orca documents no interface. The Core talks with its app over WebSocket, and this is known from the projects
 * signalk-orca-core (Trond Hindenes) and OrcaCore2-AnchorWatch (tvangaalen), both MIT:
 * - `{event_type: 'full' | 'delta', values: {key: value}, values_age: {key: ms}}`: first everything, then what changed
 * - the keys are `<group>.<source address on the bus>.[<instance>.]<field>`, e.g. `navigation.heading.254.heading`; the
 *   source 254 is the Core itself, with the values it calculated from all sensors
 * - the values are in SI units (rad, m/s, m, V, K), as canboat has them
 * - the ships are `ais.x.<MMSI>.position.<field>`
 */
import { getEnumerationName } from '@canboat/ts-pgns';

/** One message of the Core */
export interface OrcaMessage {
    event_type?: string;
    values?: Record<string, unknown>;
    /** How long ago the Core got the values, ms; also for the ones that did not change */
    values_age?: Record<string, number>;
}

/** A message of the bus, as canboatjs decodes it */
export interface OrcaPgn {
    pgn: number;
    src: number;
    fields: Record<string, number | string>;
}

type Values = Record<string, unknown>;

/** What one device says about one thing */
interface Group {
    /** Only one device is taken per kind */
    kind: string;
    /** Which one: the smallest number */
    rank: number;
    type: string;
    source: number;
    instance: string;
    values: Values;
    /** When the Core got the last value, and the same for the last message that was made of it, ms */
    updated: number;
    sent: number;
}

/** The address of the Core itself */
const CORE = 254;

/** An older value is not used: the sensor is gone. A ship at anchor reports every 3 minutes, its name every 6 */
const MAX_AGE_MS = 10_000;
const AIS_MAX_AGE_MS = 600_000;
/** Ships that are not heard so long are forgotten */
const FORGET_AIS_MS = 24 * 3_600_000;
/** The age in two messages gives the same time with this accuracy: the way through the network differs */
const JITTER_MS = 150;

/**
 * The wind comes with several references, and the adapter calculates the other values from one of them: the measured one
 * is the best. 2: apparent, 3: true, from the bow, 0: true, from north, 1: the same from magnetic north
 */
const WIND_REFERENCES = ['2', '3', '0', '1'];

const AIS_POSITION = ['latitude', 'longitude', 'COG', 'SOG', 'headingTrue'];
const AIS_STATIC = ['name', 'callsign', 'vesselType', 'length', 'beam', 'draft', 'destination', 'eta'];
/** Belong to both, and are no news alone */
const AIS_COMMON = ['class', 'tranceiverInfo'];

/** The Core passes texts of the ships through as they are, so a backslash makes the JSON invalid */
const LONE_BACKSLASH = /\\(["\\/bfnrt]|u[0-9a-fA-F]{4})|\\/g;

/**
 * Reads a message of the Core
 *
 * @param raw the JSON
 */
export function parseOrcaMessage(raw: string): OrcaMessage {
    let message: unknown;
    try {
        message = JSON.parse(raw);
    } catch {
        message = JSON.parse(raw.replace(LONE_BACKSLASH, (all, escaped) => (escaped ? all : '\\\\')));
    }
    return message && typeof message === 'object' ? message : {};
}

function num(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** An angle in rad; the "not available" of AIS and NMEA is more than a full circle */
function angle(value: unknown): number | undefined {
    const rad = num(value);
    return rad !== undefined && Math.abs(rad) <= 2 * Math.PI + 0.001 ? rad : undefined;
}

function text(value: unknown): string | undefined {
    return (typeof value === 'string' && value.replace(/@+$/, '').trim()) || undefined;
}

function yesNo(value: unknown): string | undefined {
    return typeof value === 'boolean' || typeof value === 'number' ? (value ? 'Yes' : 'No') : undefined;
}

function name(enumeration: string, value: unknown): string | undefined {
    const index = num(value);
    return index === undefined ? undefined : getEnumerationName(enumeration, index);
}

/** The place, if it is one: 0/0 is what a receiver without satellites says */
function place(values: Values): { latitude: number; longitude: number } | null {
    const latitude = num(values.latitude);
    const longitude = num(values.longitude);
    return latitude === undefined ||
        longitude === undefined ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180 ||
        (!latitude && !longitude)
        ? null
        : { latitude, longitude };
}

/** The date and the time as canboat writes them: `2026.05.02` and `16:00:00` */
function dateTime(date: Date): { date: string; time: string } | null {
    if (Number.isNaN(date.getTime())) {
        return null;
    }
    const iso = date.toISOString();
    return { date: iso.substring(0, 10).replace(/-/g, '.'), time: iso.substring(11, 19) };
}

/** Either as text or, as on the bus, in days and seconds */
function readTime(values: Values): { date: string; time: string } | null {
    if (typeof values.datetime === 'string') {
        return dateTime(new Date(values.datetime));
    }
    const days = num(values.daysSince1970);
    const seconds = num(values.secondsSinceMidnight);
    return days === undefined || seconds === undefined || days <= 0
        ? null
        : dateTime(new Date((days * 86_400 + seconds) * 1000));
}

/** Without the fields that are not known */
function known(fields: Record<string, number | string | undefined>): OrcaPgn['fields'] {
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as OrcaPgn['fields'];
}

type Message = { pgn: number; fields: Record<string, number | string | undefined> };
/** @param values the values of another group, null if they are not known now */
type Builder = (group: Group, values: (type: string) => Values | null) => Message[];

const BUILDERS: Record<string, Builder> = {
    'navigation.position': ({ values }, other) => {
        const position = place(values);
        // no satellites: the Core repeats the last place
        return position && other('navigation.gnss')?.method !== 0 ? [{ pgn: 129025, fields: position }] : [];
    },
    'navigation.gnss': ({ values }, other) => {
        // the calculated place, also here: else the boat jumps between it and the one of the receiver
        const position =
            values.method === 0 ? null : (place(other('navigation.position') ?? {}) ?? place(values) ?? undefined);
        return [
            {
                pgn: 129029,
                fields: {
                    ...readTime(values),
                    ...position,
                    altitude: position ? num(values.altitude) : undefined,
                    method: name('GNS_METHOD', values.method),
                    numberOfSvs: num(values.satellites),
                    hdop: num(values.HDOP),
                    pdop: num(values.PDOP),
                },
            },
        ];
    },
    'navigation.cogsog': ({ values }) => [
        {
            pgn: 129026,
            fields: {
                cogReference: values.headingReference === 1 ? 'Magnetic' : 'True',
                cog: angle(values.course),
                sog: num(values.speed),
            },
        },
    ],
    'navigation.heading': ({ values }, other) => {
        const heading = angle(values.heading);
        const variation = angle(values.variation);
        const messages: Message[] = [];
        if (variation !== undefined && !other('navigation.magvar')) {
            // first: the true heading is calculated with it
            messages.push({ pgn: 127258, fields: { variation } });
        }
        if (heading !== undefined) {
            messages.push({
                pgn: 127250,
                fields: {
                    // a compass is magnetic, if nothing else is said
                    reference: values.reference === 0 ? 'True' : 'Magnetic',
                    heading,
                    deviation: angle(values.deviation),
                    variation,
                },
            });
        }
        return messages;
    },
    'navigation.magvar': ({ values }) => [{ pgn: 127258, fields: { variation: angle(values.variation) } }],
    'navigation.rot': ({ values }) => [{ pgn: 127251, fields: { rate: num(values.rot) } }],
    'navigation.time': ({ values }) => [{ pgn: 126992, fields: { ...readTime(values) } }],
    'navigation.xte': ({ values }) => [{ pgn: 129283, fields: { xte: num(values.xte) } }],
    'navigation.data': ({ values }) => {
        const distance = num(values.distance);
        return distance === undefined
            ? []
            : [
                  {
                      pgn: 129284,
                      fields: {
                          distanceToWaypoint: distance,
                          bearingOriginToDestinationWaypoint: angle(values.bearingFromOrigin),
                          bearingPositionToDestinationWaypoint: angle(values.bearingFromPosition),
                          originWaypointNumber: num(values.originWaypoint),
                          destinationWaypointNumber: num(values.destinationWaypoint),
                          waypointClosingVelocity: num(values.velocity),
                          perpendicularCrossed: yesNo(values.crossed),
                          arrivalCircleEntered: yesNo(values.entered),
                      },
                  },
              ];
    },
    'environment.attitude': ({ values }) => [
        {
            pgn: 127257,
            fields: { yaw: angle(values.yaw), pitch: angle(values.pitch), roll: angle(values.roll) },
        },
    ],
    'environment.wind': ({ values, instance }) => {
        const windSpeed = num(values.speed);
        const windAngle = angle(values.angle);
        return windSpeed === undefined || windAngle === undefined
            ? []
            : [{ pgn: 130306, fields: { windSpeed, windAngle, reference: name('WIND_REFERENCE', Number(instance)) } }];
    },
    'environment.depth': ({ values }) => {
        const depth = num(values.belowTransducer);
        return depth === undefined ? [] : [{ pgn: 128267, fields: { depth, offset: num(values.offset) } }];
    },
    'environment.waterSpeed': ({ values }) => [{ pgn: 128259, fields: { speedWaterReferenced: num(values.speed) } }],
    'environment.temperature': ({ values, instance }) => {
        // it is not known if the number is the instance or the source: only 0 means the water in both cases
        const source = num(values.source) ?? (Number(instance) === 0 ? 0 : undefined);
        const actualTemperature = num(values.temperature);
        return source === undefined || actualTemperature === undefined
            ? []
            : [
                  {
                      pgn: 130312,
                      fields: {
                          instance: Number(instance),
                          source: name('TEMPERATURE_SOURCE', source),
                          actualTemperature,
                      },
                  },
              ];
    },
    'steering.rudder': ({ values, instance }) => {
        const position = angle(values.position);
        return position === undefined ? [] : [{ pgn: 127245, fields: { instance: Number(instance), position } }];
    },
    battery: ({ values, instance }) => {
        const voltage = num(values.voltage);
        return voltage === undefined
            ? []
            : [{ pgn: 127508, fields: { instance: Number(instance), voltage, current: num(values.current) } }];
    },
};

/** Only what a sea mark can have as MMSI */
function isSeaMark(mmsi: string): boolean {
    return mmsi.length === 9 && mmsi.startsWith('99');
}

function isClassA(values: Values): boolean {
    // only class A sends its draft and where it goes
    return values.class === undefined ? num(values.draft) !== undefined || !!values.destination : values.class === 'A';
}

function shipPosition({ values, instance }: Group): Message[] {
    const position = place(values);
    if (!position) {
        return [];
    }
    const fields = {
        userId: Number(instance),
        ...position,
        aisTransceiverInformation: name('AIS_TRANSCEIVER', values.tranceiverInfo),
    };
    if (isSeaMark(instance)) {
        return [{ pgn: 129041, fields: { ...fields, atonName: text(values.name) } }];
    }
    return [
        {
            pgn: isClassA(values) ? 129038 : 129039,
            fields: {
                ...fields,
                cog: angle(values.COG),
                sog: num(values.SOG),
                heading: angle(values.headingTrue),
            },
        },
    ];
}

function shipDetails({ values, instance }: Group): Message[] {
    if (isSeaMark(instance)) {
        // its name comes with the position
        return [];
    }
    const common = {
        userId: Number(instance),
        aisTransceiverInformation: name('AIS_TRANSCEIVER', values.tranceiverInfo),
    };
    const details = {
        callsign: text(values.callsign),
        typeOfShip: name('SHIP_TYPE', values.vesselType),
        length: num(values.length),
        beam: num(values.beam),
    };
    if (isClassA(values)) {
        const eta = typeof values.eta === 'string' ? dateTime(new Date(values.eta)) : null;
        return [
            {
                pgn: 129794,
                fields: {
                    ...common,
                    name: text(values.name),
                    ...details,
                    draft: num(values.draft),
                    destination: text(values.destination),
                    etaDate: eta?.date,
                    etaTime: eta?.time,
                },
            },
        ];
    }
    const messages: Message[] = [];
    if (text(values.name)) {
        messages.push({ pgn: 129809, fields: { ...common, name: text(values.name) } });
    }
    if (Object.values(details).some(value => value !== undefined)) {
        messages.push({ pgn: 129810, fields: { ...common, ...details } });
    }
    return messages;
}

/** The values of one stream of the Core */
export class OrcaMapper {
    private readonly groups = new Map<string, Group>();

    /** Where the value of a key belongs; empty: it is not used */
    private readonly keys = new Map<string, { groups: Group[]; field: string; isNews: boolean }>();

    /** The device whose values were taken last */
    private readonly active = new Map<string, Group>();

    /**
     * @param onUnknown is told once about every value that is not used
     */
    constructor(private readonly onUnknown?: (key: string, value: unknown) => void) {}

    /**
     * Takes a message of the Core
     *
     * @param message what {@link parseOrcaMessage} read
     * @param now the time of the process, ms
     * @returns what the bus would say
     */
    apply(message: OrcaMessage, now: number): OrcaPgn[] {
        const { values = {}, values_age: ages = {} } = message;
        if (message.event_type === 'full') {
            this.groups.clear();
            this.keys.clear();
            this.active.clear();
        }
        const news = new Set<Group>();
        for (const [key, value] of Object.entries(values)) {
            const { groups, field, isNews } = this.find(key, value);
            for (const group of groups) {
                group.values[field] = value;
                if (isNews) {
                    group.updated = Math.max(group.updated, now - (num(ages[key]) ?? 0));
                    news.add(group);
                }
            }
        }
        // these did not change, but the sensor still sends them
        for (const [key, age] of Object.entries(ages)) {
            const entry = key in values ? undefined : this.keys.get(key);
            for (const group of (entry?.isNews && entry.groups) || []) {
                group.updated = Math.max(group.updated, now - (num(age) ?? Infinity));
                if (group.updated > group.sent + JITTER_MS) {
                    news.add(group);
                }
            }
        }
        const messages: OrcaPgn[] = [];
        for (const kind of new Set([...news].map(group => group.kind))) {
            const best = this.choose(kind, now);
            if (best && news.has(best)) {
                best.sent = best.updated;
                this.active.set(kind, best);
                messages.push(...this.build(best, now));
            }
        }
        this.forget(now);
        return messages;
    }

    /** Only one device per kind, else two GPS receivers let the boat jump */
    private choose(kind: string, now: number): Group | undefined {
        const active = this.active.get(kind);
        let best: Group | undefined;
        for (const group of this.groups.values()) {
            if (group.kind !== kind || !this.isFresh(group, now)) {
                continue;
            }
            if (!best || group.rank < best.rank || (group.rank === best.rank && group === active)) {
                best = group;
            }
        }
        return best;
    }

    private isFresh(group: Group, now: number): boolean {
        return now - group.updated <= (group.type.startsWith('ais') ? AIS_MAX_AGE_MS : MAX_AGE_MS);
    }

    private getGroup(id: string, group: Omit<Group, 'updated' | 'sent'>): Group {
        let entry = this.groups.get(id);
        if (!entry) {
            entry = { ...group, updated: -Infinity, sent: -Infinity };
            this.groups.set(id, entry);
        }
        return entry;
    }

    private find(key: string, value: unknown): { groups: Group[]; field: string; isNews: boolean } {
        let entry = this.keys.get(key);
        if (!entry) {
            const parts = key.split('.');
            entry = parts[0] === 'ais' ? this.findShip(parts) : this.findSensor(parts);
            this.keys.set(key, entry);
            if (!entry.groups.length) {
                this.onUnknown?.(key, value);
            }
        }
        return entry;
    }

    /** `ais.x.<MMSI>.position.<field>` */
    private findShip(parts: string[]): { groups: Group[]; field: string; isNews: boolean } {
        const mmsi = Number(parts[2]);
        const field = parts.slice(4).join('.');
        const isCommon = AIS_COMMON.includes(field);
        const isPosition = AIS_POSITION.includes(field);
        if (!mmsi || (!isCommon && !isPosition && !AIS_STATIC.includes(field))) {
            return { groups: [], field, isNews: false };
        }
        const position = this.getGroup(`ais.${mmsi}.position`, {
            kind: `ais.${mmsi}.position`,
            rank: 0,
            type: 'ais.position',
            source: CORE,
            instance: String(mmsi),
            values: {},
        });
        const details = this.getGroup(`ais.${mmsi}.static`, {
            kind: `ais.${mmsi}.static`,
            rank: 0,
            type: 'ais.static',
            source: CORE,
            instance: String(mmsi),
            // the class of the ship decides about both messages
            values: position.values,
        });
        return { groups: [isPosition || isCommon ? position : details], field, isNews: !isCommon };
    }

    /** `<group>.<source>.[<instance>.]<field>` */
    private findSensor(parts: string[]): { groups: Group[]; field: string; isNews: boolean } {
        const at = parts.findIndex(part => /^\d+$/.test(part));
        const type = parts.slice(0, at).join('.');
        const source = Number(parts[at]);
        const hasInstance = /^\d+$/.test(parts[at + 1] ?? '') && parts.length > at + 2;
        const instance = hasInstance ? parts[at + 1] : '';
        const field = parts.slice(at + (hasInstance ? 2 : 1)).join('.');
        const reference = WIND_REFERENCES.indexOf(instance);
        const isOther = source === CORE ? 0 : 1;
        let kind = type;
        let rank = isOther;
        if (at < 1 || !field || !BUILDERS[type]) {
            return { groups: [], field, isNews: false };
        }
        if (type === 'environment.wind') {
            if (reference < 0) {
                return { groups: [], field, isNews: false };
            }
            rank = reference * 2 + isOther;
        } else if (type === 'battery') {
            kind = `${type}.${instance}`;
            // the Core only knows the voltage it is supplied with: a battery monitor knows better
            rank = 1 - isOther;
        } else if (hasInstance) {
            kind = `${type}.${instance}`;
        }
        const group = this.getGroup(`${type}.${source}.${instance}`, {
            kind,
            rank,
            type,
            source,
            instance,
            values: {},
        });
        return { groups: [group], field, isNews: true };
    }

    private forget(now: number): void {
        for (const { type, updated, instance } of [...this.groups.values()]) {
            if (type !== 'ais.position' || updated === -Infinity || now - updated <= FORGET_AIS_MS) {
                continue;
            }
            const ship = `ais.${instance}.`;
            for (const id of [`${ship}position`, `${ship}static`]) {
                this.groups.delete(id);
                this.active.delete(id);
            }
            for (const key of [...this.keys.keys()]) {
                if (key.startsWith(`ais.x.${instance}.`)) {
                    this.keys.delete(key);
                }
            }
        }
    }

    private build(group: Group, now: number): OrcaPgn[] {
        const messages = group.type === 'ais.position' ? shipPosition(group) : null;
        return (
            messages ??
            (group.type === 'ais.static'
                ? shipDetails(group)
                : BUILDERS[group.type](group, type => {
                      const other = this.choose(type, now);
                      return other ? other.values : null;
                  }))
        ).flatMap(({ pgn, fields }) => {
            const all = known(fields);
            return Object.keys(all).length ? [{ pgn, src: group.source, fields: all }] : [];
        });
    }
}
