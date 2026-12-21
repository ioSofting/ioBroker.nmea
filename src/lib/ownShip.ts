/**
 * Who this boat is. The own AIS transponder is on the bus as well and reports the boat like any other ship: it must not
 * become an AIS target, which would always be on a collision course.
 */
import type { NmeaConfig } from '../types';

export interface OwnShipInfo {
    name: string;
    mmsi: string;
    callSign: string;
}

/** `aisTransceiverInformation` of what the own transponder sends; all others are "... VDL reception" */
const OWN_TRANSCEIVER = /^Own information|transmission$/;

function normCallSign(value: unknown): string {
    return typeof value === 'string' ? value.replace(/[\s@-]/g, '').toUpperCase() : '';
}

function text(value: unknown): string {
    return typeof value === 'string' ? value.replace(/@+$/, '').trim() : '';
}

export class OwnShip {
    /** From the settings */
    private readonly configured: OwnShipInfo;
    /** From the own transponder */
    private readonly learned: OwnShipInfo = { name: '', mmsi: '', callSign: '' };
    /** The ships that are reported as the own one */
    private readonly marked = new Set<string>();

    /**
     * @param settings the settings of the instance: they win over what the transponder says
     */
    constructor(settings: Pick<NmeaConfig, 'boatName' | 'ownMmsi' | 'ownCallSign'>) {
        this.configured = {
            name: (settings.boatName || '').trim(),
            mmsi: String(settings.ownMmsi || '').replace(/\D/g, ''),
            callSign: normCallSign(settings.ownCallSign),
        };
    }

    /** What is known about the boat; empty: unknown */
    get info(): OwnShipInfo {
        const { configured, learned } = this;
        return {
            name: configured.name || learned.name,
            mmsi: configured.mmsi || learned.mmsi,
            callSign: configured.callSign || learned.callSign,
        };
    }

    /**
     * More than one ship is reported as the own one: the gateway fills this field with nonsense, and nobody may
     * disappear because of it
     */
    get isMarkUnreliable(): boolean {
        return this.marked.size > 1;
    }

    /**
     * An AIS message was received. Takes the name and the call sign, if it is about the own boat
     *
     * @param fields the fields of the PGN
     * @returns true if the message is about the own boat
     */
    onAis(fields: Record<string, unknown>): boolean {
        const mmsi = String((fields.userId as string | number | undefined) ?? '');
        if (!mmsi) {
            return false;
        }
        const { configured, learned } = this;
        const callSign = normCallSign(fields.callsign);
        if (OWN_TRANSCEIVER.test(text(fields.aisTransceiverInformation)) && !this.marked.has(mmsi)) {
            this.marked.add(mmsi);
            if (this.marked.size === 2) {
                // what was learned until now may be another ship
                Object.assign(learned, { name: '', mmsi: '', callSign: '' });
            }
        }
        const isOwn =
            mmsi === configured.mmsi ||
            (!!callSign && callSign === configured.callSign) ||
            mmsi === learned.mmsi ||
            (this.marked.has(mmsi) && !this.isMarkUnreliable);
        if (isOwn) {
            learned.mmsi = mmsi;
            learned.name = text(fields.name) || learned.name;
            learned.callSign = callSign || learned.callSign;
        }
        return isOwn;
    }
}
