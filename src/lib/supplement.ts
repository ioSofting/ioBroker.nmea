/**
 * A second source of data beside the gateway, e.g. an Orca Core: it only fills in what the gateway does not deliver. Two
 * sources for the same value would let the boat jump between two GPS receivers.
 */
type Fields = Record<string, unknown>;

/** A value that the gateway did not deliver for this time comes from the second source, ms */
const HOLD_MS = 10_000;
/** A ship at anchor reports every 3 minutes, its name every 6 */
const AIS_HOLD_MS = 600_000;

/** Several messages for the same thing */
const SAME: Record<number, string> = {
    129025: 'position',
    129029: 'position',
    129026: 'cogSog',
    130577: 'cogSog',
};

/** These belong together: the place, and the wind, from which the adapter calculates all other values of the wind */
const WHOLE: Record<number, string[]> = {
    129025: ['latitude', 'longitude'],
    129029: ['latitude', 'longitude'],
    130306: ['windSpeed', 'windAngle'],
};

/** The temperature has several messages: where it is measured says if it is the same one */
const TEMPERATURES: Record<number, string> = {
    130310: 'waterTemperature',
    130311: 'temperature',
    130312: 'actualTemperature',
    130316: 'temperature',
};

/** Say what the other fields are about */
const DESCRIPTION = /^(sid|instance|source|.*reference)$/i;

function isValue(value: unknown): boolean {
    return value !== undefined && value !== null;
}

/** What a message is about, e.g. the rudder with the number 0 */
function getKey(pgn: number, fields: Fields): string {
    if (TEMPERATURES[pgn]) {
        const source = fields.source ?? fields.temperatureSource;
        return `temperature.${typeof source === 'string' ? source : 'Sea Temperature'}`;
    }
    return [SAME[pgn] ?? pgn, fields.instance].filter(isValue).join('.');
}

/** The fields of a message that belong together, null if each of them stands for itself */
function getWhole(pgn: number): string[] | null {
    return WHOLE[pgn] ?? (TEMPERATURES[pgn] ? [TEMPERATURES[pgn]] : null);
}

export class Supplement {
    /** When the gateway delivered it the last time */
    private readonly seen = new Map<string, number>();

    /** In which of several messages for the same thing the gateway delivers it */
    private readonly used = new Map<string, Set<number>>();

    /**
     * @param isGatewayAlive the gateway delivers something at all
     * @param now the time of the process, ms
     */
    constructor(
        private readonly isGatewayAlive: () => boolean,
        private readonly now: () => number = () => performance.now(),
    ) {}

    /**
     * The gateway delivered something
     *
     * @param pgn the message
     * @param fields without the values that are no measurement
     */
    onGateway(pgn: number, fields: Fields): void {
        const now = this.now();
        if (isValue(fields.userId)) {
            this.seen.set(`ais.${String(fields.userId)}`, now);
            return;
        }
        if (SAME[pgn]) {
            this.used.set(SAME[pgn], (this.used.get(SAME[pgn]) ?? new Set()).add(pgn));
        }
        const key = getKey(pgn, fields);
        const whole = getWhole(pgn);
        if (whole) {
            if (whole.every(field => isValue(fields[field]))) {
                this.seen.set(key, now);
            }
            return;
        }
        for (const [field, value] of Object.entries(fields)) {
            if (isValue(value) && !DESCRIPTION.test(field)) {
                this.seen.set(`${key}.${field}`, now);
            }
        }
    }

    /**
     * What is missing of a message of the second source
     *
     * @param pgn the message
     * @param fields its fields
     * @returns the fields that the gateway does not deliver, null if there are none
     */
    getMissing<T extends Fields>(pgn: number, fields: T): Partial<T> | null {
        const used = this.used.get(SAME[pgn]);
        if (used && !used.has(pgn)) {
            // every message has its own states: nobody would update these ones when the gateway is back
            return null;
        }
        if (!this.isGatewayAlive()) {
            return fields;
        }
        if (isValue(fields.userId)) {
            return this.isSeen(`ais.${String(fields.userId)}`, AIS_HOLD_MS) ? null : fields;
        }
        const key = getKey(pgn, fields);
        if (getWhole(pgn)) {
            return this.isSeen(key, HOLD_MS) ? null : fields;
        }
        const missing = Object.entries(fields).filter(
            ([field]) => DESCRIPTION.test(field) || !this.isSeen(`${key}.${field}`, HOLD_MS),
        );
        return missing.some(([field]) => !DESCRIPTION.test(field)) ? (Object.fromEntries(missing) as Partial<T>) : null;
    }

    private isSeen(key: string, holdMs: number): boolean {
        const time = this.seen.get(key);
        if (time === undefined) {
            return false;
        }
        if (this.now() - time < holdMs) {
            return true;
        }
        this.seen.delete(key);
        return false;
    }
}
