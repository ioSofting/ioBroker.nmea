/**
 * Who this boat is. The own AIS transponder is on the bus as well and reports the boat like any other ship: it must not
 * become an AIS target, which would always be on a collision course.
 */
import type { NmeaConfig } from '../types';

/** What is not known is empty or null */
export interface OwnShipInfo {
    name: string;
    mmsi: string;
    callSign: string;
    boatType: '' | 'sail' | 'motor';
    /** Two hulls: a sailing or a motor boat */
    catamaran: boolean | null;
    /** m */
    length: number | null;
    /** m */
    beam: number | null;
    /** m. Transponders of class B do not send it */
    draft: number | null;
}

type OwnShipSettings = Pick<
    NmeaConfig,
    'boatName' | 'ownMmsi' | 'ownCallSign' | 'boatType' | 'boatHull' | 'boatLength' | 'boatBeam' | 'boatDraft'
>;

const UNKNOWN: OwnShipInfo = {
    name: '',
    mmsi: '',
    callSign: '',
    boatType: '',
    catamaran: null,
    length: null,
    beam: null,
    draft: null,
};

/** The types of AIS (`typeOfShip`) that are boats of private people */
const BOAT_TYPES: Record<string, OwnShipInfo['boatType']> = { Sailing: 'sail', Pleasure: 'motor' };

/**
 * AIS knows no catamarans, but no other yacht is about half as wide as long
 *
 * @param length m
 * @param beam m
 */
function looksLikeCatamaran(length: number, beam: number): boolean {
    return length >= 8 && length <= 40 && beam >= length * 0.45;
}

/** A size in meters, null if it is unknown: AIS sends 0 then */
function size(value: unknown): number | null {
    const meters = Number(value);
    return Number.isFinite(meters) && meters > 0 ? meters : null;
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
    private readonly learned: OwnShipInfo = { ...UNKNOWN };
    /** The ships that are reported as the own one */
    private readonly marked = new Set<string>();

    /**
     * @param settings the settings of the instance: they win over what the transponder says
     */
    constructor(settings: OwnShipSettings) {
        this.configured = {
            name: (settings.boatName || '').trim(),
            mmsi: String(settings.ownMmsi || '').replace(/\D/g, ''),
            callSign: normCallSign(settings.ownCallSign),
            boatType: settings.boatType || '',
            catamaran: settings.boatHull ? settings.boatHull === 'catamaran' : null,
            length: size(settings.boatLength),
            beam: size(settings.boatBeam),
            draft: size(settings.boatDraft),
        };
    }

    /** What is known about the boat */
    get info(): OwnShipInfo {
        const { configured, learned } = this;
        const length = configured.length ?? learned.length;
        const beam = configured.beam ?? learned.beam;
        return {
            name: configured.name || learned.name,
            mmsi: configured.mmsi || learned.mmsi,
            callSign: configured.callSign || learned.callSign,
            boatType: configured.boatType || learned.boatType,
            catamaran: configured.catamaran ?? (length && beam ? looksLikeCatamaran(length, beam) : null),
            length,
            beam,
            draft: configured.draft ?? learned.draft,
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
     * An AIS message was received. Takes what it says about the boat, if it is about the own one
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
                Object.assign(learned, UNKNOWN);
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
            learned.boatType = BOAT_TYPES[text(fields.typeOfShip)] || learned.boatType;
            learned.length = size(fields.length) ?? learned.length;
            learned.beam = size(fields.beam) ?? learned.beam;
            learned.draft = size(fields.draft) ?? learned.draft;
        }
        return isOwn;
    }
}
