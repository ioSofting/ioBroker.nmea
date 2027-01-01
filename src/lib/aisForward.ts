/**
 * The AIS messages of the other ships that the boat receives go on to a service on the internet that collects them,
 * e.g. AISHub: as NMEA 0183 sentences (`!AIVDM`) over UDP, one sentence a datagram. nmea receives them from NMEA 2000
 * (PGN 129038 ...), so they are encoded back into the messages of ITU-R M.1371: the position of class A (1, 2, 3) and
 * its static and voyage data (5), the position of class B (18), its extended position (19) and its static data (24,
 * parts A and B), and aids to navigation (21). The own boat is not sent: nmea drops its messages before.
 */
import dgram from 'node:dgram';
import { lookup } from 'node:dns/promises';
import { getEnumerationValue } from '@canboat/ts-pgns';

const RAD_TO_DEG = 180 / Math.PI;
const MS_TO_KN = 1.9438444924574;

/** So many characters of the payload a sentence carries at most: 82 characters a sentence in all */
const MAX_PAYLOAD = 60;

/** So long a resolved address of the service is used, ms */
const RESOLVE_MS = 10 * 60_000;

/** So often the states tell how many sentences went, ms */
const STATES_MS = 10_000;

type Fields = Record<string, unknown>;

/** The bits of an AIS message, the first one first */
class Bits {
    private readonly bits: number[] = [];

    get length(): number {
        return this.bits.length;
    }

    /**
     * Adds a number, rounded and kept within what the bits can hold
     *
     * @param value the number
     * @param width so many bits
     * @param isSigned in two's complement
     */
    put(value: number, width: number, isSigned = false): this {
        const min = isSigned ? -(2 ** (width - 1)) : 0;
        const max = isSigned ? 2 ** (width - 1) - 1 : 2 ** width - 1;
        let v = Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : 0)));
        if (v < 0) {
            v += 2 ** width;
        }
        for (let i = width - 1; i >= 0; i--) {
            this.bits.push(Math.floor(v / 2 ** i) % 2);
        }
        return this;
    }

    /**
     * Adds a text in the 6-bit characters of AIS, filled up with `@`
     *
     * @param value the text; what AIS cannot write becomes `?`
     * @param chars so many characters
     * @param isWhole spaces at the end are left out; not of a text that goes on in another field
     */
    text(value: unknown, chars: number, isWhole = true): this {
        const all = typeof value === 'string' ? value : '';
        const clean = (isWhole ? all.replace(/[@\s]+$/, '') : all).toUpperCase();
        for (let i = 0; i < chars; i++) {
            const code = i < clean.length ? clean.charCodeAt(i) : 64;
            this.put(code >= 64 && code <= 95 ? code - 64 : code >= 32 && code < 64 ? code : 63, 6);
        }
        return this;
    }

    /** Zeros up to a whole number of 8 bits */
    padToByte(): this {
        while (this.bits.length % 8) {
            this.bits.push(0);
        }
        return this;
    }

    /** The payload of the sentences: 6 bits a character, and how many bits were added to fill the last one */
    armor(): { payload: string; fill: number } {
        const fill = (6 - (this.bits.length % 6)) % 6;
        const bits = [...this.bits, ...new Array<number>(fill).fill(0)];
        let payload = '';
        for (let i = 0; i < bits.length; i += 6) {
            let v = 0;
            for (let k = 0; k < 6; k++) {
                v = v * 2 + bits[i + k];
            }
            payload += String.fromCharCode(v < 40 ? v + 48 : v + 56);
        }
        return { payload, fill };
    }
}

/** A number, also one written as text; null if there is none */
function num(value: unknown): number | null {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
    }
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
        return Number(value);
    }
    return null;
}

/**
 * The number of a value of a lookup: canboat gives the name, e.g. `Under way using engine`
 *
 * @param enumeration the lookup of canboat, e.g. `NAV_STATUS`
 * @param value the name or the number
 * @param missing if it is not known
 */
function code(enumeration: string, value: unknown, missing: number): number {
    const n = num(value);
    if (n !== null) {
        return n;
    }
    return typeof value === 'string' ? (getEnumerationValue(enumeration, value) ?? missing) : missing;
}

/** Longitude in 1/10000 minutes, 181° if unknown */
function lon(value: unknown): number {
    const deg = num(value);
    return deg === null || Math.abs(deg) > 180 ? 181 * 600_000 : deg * 600_000;
}

/** Latitude in 1/10000 minutes, 91° if unknown */
function lat(value: unknown): number {
    const deg = num(value);
    return deg === null || Math.abs(deg) > 90 ? 91 * 600_000 : deg * 600_000;
}

/** Speed over ground from m/s in 0.1 kn, 1023 if unknown */
function sog(value: unknown): number {
    const ms = num(value);
    return ms === null || ms < 0 ? 1023 : Math.min(1022, Math.round(ms * MS_TO_KN * 10));
}

/** Course over ground from radians in 0.1°, 3600 if unknown */
function cog(value: unknown): number {
    const rad = num(value);
    return rad === null ? 3600 : Math.round(((((rad * RAD_TO_DEG) % 360) + 360) % 360) * 10) % 3600;
}

/** Heading from radians in degrees, 511 if unknown */
function heading(value: unknown): number {
    const rad = num(value);
    return rad === null ? 511 : Math.round((((rad * RAD_TO_DEG) % 360) + 360) % 360) % 360;
}

/** Rate of turn from rad/s as AIS writes it, 4.733 · √(°/min); -128 if unknown */
function rateOfTurn(value: unknown): number {
    const rad = num(value);
    if (rad === null) {
        return -128;
    }
    const perMinute = rad * RAD_TO_DEG * 60;
    return Math.sign(perMinute) * Math.min(126, Math.round(4.733 * Math.sqrt(Math.abs(perMinute))));
}

/**
 * The size of a ship as AIS has it: from the reference point to the bow (A), to the stern (B), to port (C) and to
 * starboard (D), m; with the size but no reference point A and C are 0
 *
 * @param length length, m
 * @param beam beam, m
 * @param fromStarboard the reference point from starboard, m
 * @param fromBow the reference point from the bow, m
 */
function dimensions(length: unknown, beam: unknown, fromStarboard: unknown, fromBow: unknown): number[] {
    const l = num(length);
    const w = num(beam);
    if (l === null || w === null || l <= 0 || w <= 0) {
        return [0, 0, 0, 0];
    }
    const a = num(fromBow);
    const d = num(fromStarboard);
    if (a === null || d === null) {
        return [0, Math.round(l), 0, Math.round(w)];
    }
    return [a, l - a, w - d, d].map(v => Math.max(0, Math.round(v)));
}

function putDimensions(bits: Bits, [a, b, c, d]: number[]): void {
    bits.put(a, 9).put(b, 9).put(c, 6).put(d, 6);
}

/** The estimated time of arrival as AIS has it: month, day, hour, minute; 0, 0, 24, 60 if unknown */
function eta(date: unknown, time: unknown): number[] {
    let [month, day, hour, minute] = [0, 0, 24, 60];
    const days = num(date);
    const dated = typeof date === 'string' ? /^(\d{4})[.-](\d{1,2})[.-](\d{1,2})/.exec(date) : null;
    if (dated) {
        [month, day] = [Number(dated[2]), Number(dated[3])];
    } else if (days !== null) {
        const d = new Date(days * 86_400_000);
        [month, day] = [d.getUTCMonth() + 1, d.getUTCDate()];
    }
    const seconds = num(time);
    const timed = typeof time === 'string' ? /^(\d{1,2}):(\d{2})/.exec(time) : null;
    if (timed) {
        [hour, minute] = [Number(timed[1]), Number(timed[2])];
    } else if (seconds !== null) {
        [hour, minute] = [Math.floor(seconds / 3600) % 24, Math.floor((seconds % 3600) / 60)];
    }
    return [month, day, hour, minute];
}

/** The start of each message: type, repeat indicator and MMSI */
function head(type: number, f: Fields): Bits {
    return new Bits()
        .put(type, 6)
        .put(code('REPEAT_INDICATOR', f.repeatIndicator, 0), 2)
        .put(num(f.userId) ?? 0, 30);
}

/** Position report of class A: messages 1, 2 and 3 */
function classAPosition(f: Fields): Bits {
    const id = code('AIS_MESSAGE_ID', f.messageId, 1);
    return head(id >= 1 && id <= 3 ? id : 1, f)
        .put(code('NAV_STATUS', f.navStatus, 15), 4)
        .put(rateOfTurn(f.rateOfTurn), 8, true)
        .put(sog(f.sog), 10)
        .put(code('POSITION_ACCURACY', f.positionAccuracy, 0), 1)
        .put(lon(f.longitude), 28, true)
        .put(lat(f.latitude), 27, true)
        .put(cog(f.cog), 12)
        .put(heading(f.heading), 9)
        .put(code('TIME_STAMP', f.timeStamp, 60), 6)
        .put(code('AIS_SPECIAL_MANEUVER', f.specialManeuverIndicator, 0), 2)
        .put(0, 3)
        .put(code('RAIM_FLAG', f.raim, 0), 1)
        .put(num(f.communicationState) ?? 0, 19);
}

/** Static and voyage related data of class A: message 5 */
function classAStatic(f: Fields): Bits {
    const bits = head(5, f)
        .put(code('AIS_VERSION', f.aisVersionIndicator, 0), 2)
        .put(num(f.imoNumber) ?? 0, 30)
        .text(f.callsign, 7)
        .text(f.name, 20)
        .put(code('SHIP_TYPE', f.typeOfShip, 0), 8);
    putDimensions(bits, dimensions(f.length, f.beam, f.positionReferenceFromStarboard, f.positionReferenceFromBow));
    const [month, day, hour, minute] = eta(f.etaDate, f.etaTime);
    const draft = num(f.draft);
    return bits
        .put(code('POSITION_FIX_DEVICE', f.gnssType, 0), 4)
        .put(month, 4)
        .put(day, 5)
        .put(hour, 5)
        .put(minute, 6)
        .put(draft === null ? 0 : draft * 10, 8)
        .text(f.destination, 20)
        .put(code('AVAILABLE', f.dte, 1), 1)
        .put(0, 1);
}

/** Position report of class B: message 18 */
function classBPosition(f: Fields): Bits {
    return head(18, f)
        .put(num(f.regionalApplication) ?? 0, 8)
        .put(sog(f.sog), 10)
        .put(code('POSITION_ACCURACY', f.positionAccuracy, 0), 1)
        .put(lon(f.longitude), 28, true)
        .put(lat(f.latitude), 27, true)
        .put(cog(f.cog), 12)
        .put(heading(f.heading), 9)
        .put(code('TIME_STAMP', f.timeStamp, 60), 6)
        .put(num(f.regionalApplicationB) ?? 0, 2)
        .put(code('AIS_TYPE', f.unitType, 1), 1)
        .put(code('YES_NO', f.integratedDisplay, 0), 1)
        .put(code('YES_NO', f.dsc, 0), 1)
        .put(code('AIS_BAND', f.band, 0), 1)
        .put(code('YES_NO', f.canHandleMsg22, 0), 1)
        .put(code('AIS_MODE', f.aisMode, 0), 1)
        .put(code('RAIM_FLAG', f.raim, 0), 1)
        .put(code('AIS_COMMUNICATION_STATE', f.aisCommunicationState, 0), 1)
        .put(num(f.communicationState) ?? 0, 19);
}

/** Extended position report of class B: message 19 */
function classBExtended(f: Fields): Bits {
    const bits = head(19, f)
        .put(num(f.regionalApplication) ?? 0, 8)
        .put(sog(f.sog), 10)
        .put(code('POSITION_ACCURACY', f.positionAccuracy, 0), 1)
        .put(lon(f.longitude), 28, true)
        .put(lat(f.latitude), 27, true)
        .put(cog(f.cog), 12)
        .put(heading(f.trueHeading), 9)
        .put(code('TIME_STAMP', f.timeStamp, 60), 6)
        .put(num(f.regionalApplicationB) ?? 0, 4)
        .text(f.name, 20)
        .put(code('SHIP_TYPE', f.typeOfShip, 0), 8);
    putDimensions(bits, dimensions(f.length, f.beam, f.positionReferenceFromStarboard, f.positionReferenceFromBow));
    return bits
        .put(code('POSITION_FIX_DEVICE', f.gnssType, 0), 4)
        .put(code('RAIM_FLAG', f.raim, 0), 1)
        .put(code('AVAILABLE', f.dte, 1), 1)
        .put(code('AIS_MODE', f.aisMode, 0), 1)
        .put(0, 4);
}

/** Static data of class B, part A (the name): message 24, 160 bits */
function classBStaticA(f: Fields): Bits {
    return head(24, f).put(0, 2).text(f.name, 20);
}

/** Static data of class B, part B: message 24; an auxiliary craft (MMSI 98...) has the MMSI of its mother ship */
function classBStaticB(f: Fields): Bits {
    const bits = head(24, f)
        .put(1, 2)
        .put(code('SHIP_TYPE', f.typeOfShip, 0), 8)
        .text(f.vendorId, 7)
        .text(f.callsign, 7);
    if (String(num(f.userId) ?? '').startsWith('98')) {
        bits.put(num(f.mothershipUserId) ?? 0, 30);
    } else {
        putDimensions(bits, dimensions(f.length, f.beam, f.positionReferenceFromStarboard, f.positionReferenceFromBow));
    }
    return bits.put(code('POSITION_FIX_DEVICE', f.gnssType, 0), 4).put(0, 2);
}

/** Aid to navigation: message 21; a name longer than 20 characters goes on in the extension */
function aidToNavigation(f: Fields): Bits {
    const name = (typeof f.atonName === 'string' ? f.atonName : '').replace(/[@\s]+$/, '');
    const extension = name.slice(20, 34);
    const bits = head(21, f)
        .put(code('ATON_TYPE', f.atonType, 0), 5)
        .text(name.slice(0, 20), 20, !extension)
        .put(code('POSITION_ACCURACY', f.positionAccuracy, 0), 1)
        .put(lon(f.longitude), 28, true)
        .put(lat(f.latitude), 27, true);
    putDimensions(
        bits,
        dimensions(
            f.lengthDiameter,
            f.beamDiameter,
            f.positionReferenceFromStarboardEdge,
            f.positionReferenceFromTrueNorthFacingEdge,
        ),
    );
    bits.put(code('POSITION_FIX_DEVICE', f.positionFixingDeviceType, 0), 4)
        .put(code('TIME_STAMP', f.timeStamp, 60), 6)
        .put(code('YES_NO', f.offPositionIndicator, 0), 1)
        .put(num(f.atonStatus) ?? 0, 8)
        .put(code('RAIM_FLAG', f.raim, 0), 1)
        .put(code('YES_NO', f.virtualAtonFlag, 0), 1)
        .put(code('AIS_ASSIGNED_MODE', f.assignedModeFlag, 0), 1)
        .put(0, 1);
    if (extension) {
        bits.text(extension, extension.length).padToByte();
    }
    return bits;
}

const ENCODERS: Record<number, (f: Fields) => Bits> = {
    129038: classAPosition,
    129794: classAStatic,
    129039: classBPosition,
    129040: classBExtended,
    129809: classBStaticA,
    129810: classBStaticB,
    129041: aidToNavigation,
};

/** The PGNs that are sent on */
export const FORWARDED_PGNS = Object.keys(ENCODERS).map(Number);

/** `aisTransceiverInformation` of what the own transponder sends; what others send is "... VDL reception" */
const OWN_TRANSCEIVER = /^Own information|transmission$/;

/**
 * The checksum of a sentence: the characters between `!` and `*` XORed
 *
 * @param body the sentence without `!` and `*`
 */
export function checksum(body: string): string {
    let sum = 0;
    for (let i = 0; i < body.length; i++) {
        sum ^= body.charCodeAt(i);
    }
    return sum.toString(16).toUpperCase().padStart(2, '0');
}

/**
 * The sentences of an AIS message of NMEA 2000
 *
 * @param pgn the PGN
 * @param fields its fields as canboat gives them
 * @param sequence the number of a message of several sentences, 0 to 9
 * @returns the sentences, null for a PGN that is no AIS message of another ship or has no MMSI
 */
export function encodeAis(pgn: number, fields: Fields, sequence = 0): string[] | null {
    const encode = ENCODERS[pgn];
    const transceiver = typeof fields.aisTransceiverInformation === 'string' ? fields.aisTransceiverInformation : '';
    if (!encode || !num(fields.userId) || OWN_TRANSCEIVER.test(transceiver)) {
        return null;
    }
    const { payload, fill } = encode(fields).armor();
    // the channel the message came on; A if that is not known
    const channel = /channel b/i.test(transceiver) ? 'B' : 'A';
    const count = Math.ceil(payload.length / MAX_PAYLOAD);
    const sentences: string[] = [];
    for (let i = 0; i < count; i++) {
        const body = [
            'AIVDM',
            count,
            i + 1,
            count > 1 ? sequence % 10 : '',
            channel,
            payload.slice(i * MAX_PAYLOAD, (i + 1) * MAX_PAYLOAD),
            i === count - 1 ? fill : 0,
        ].join(',');
        sentences.push(`!${body}*${checksum(body)}`);
    }
    return sentences;
}

export type AisForwardAdapter = Pick<
    ioBroker.Adapter,
    'log' | 'setObjectNotExistsAsync' | 'setState' | 'setInterval' | 'clearInterval'
>;

export interface AisForwardOptions {
    /** the service, e.g. data.aishub.net */
    host: string;
    /** the UDP port that the service gave the station */
    port: number;
}

/** Sends the AIS messages of the other ships to a service on the internet */
export class AisForward {
    private socket: dgram.Socket | null = null;

    private address: string | null = null;

    private resolvedAt = 0;

    private resolving: Promise<string | null> | null = null;

    private sequence = 0;

    private sent = 0;

    private lastSent = 0;

    private written = -1;

    private error = '';

    private timer: ioBroker.Interval | undefined;

    /**
     * @param adapter the adapter
     * @param options where the messages go
     * @param send sends a datagram; for the tests
     */
    constructor(
        private readonly adapter: AisForwardAdapter,
        private readonly options: AisForwardOptions,
        private readonly send?: (line: string, port: number, address: string) => void,
    ) {}

    async start(): Promise<void> {
        await this.adapter.setObjectNotExistsAsync('aisForward', {
            type: 'channel',
            common: { name: 'AIS to the internet' },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('aisForward.sentences', {
            type: 'state',
            common: {
                name: 'Sentences sent since the start',
                type: 'number',
                role: 'value',
                read: true,
                write: false,
                def: 0,
            },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('aisForward.lastSent', {
            type: 'state',
            common: { name: 'Last sentence sent', type: 'number', role: 'date', read: true, write: false },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('aisForward.error', {
            type: 'state',
            common: {
                name: 'Why nothing can be sent',
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },
            native: {},
        });
        await this.adapter.setState('aisForward.sentences', 0, true);
        await this.adapter.setState('aisForward.error', '', true);
        if (!this.send) {
            this.socket = dgram.createSocket('udp4');
            this.socket.on('error', e => this.fail(e.message));
            this.socket.unref();
        }
        this.timer = this.adapter.setInterval(() => void this.writeStates(), STATES_MS);
    }

    /**
     * A PGN of the bus: an AIS message of another ship goes on
     *
     * @param data the PGN as canboat gives it
     * @param data.pgn its number
     * @param data.fields its fields
     */
    onPGN(data: { pgn?: number; fields?: unknown }): void {
        if (!data.pgn || !data.fields || !(data.pgn in ENCODERS)) {
            return;
        }
        const sentences = encodeAis(data.pgn, data.fields as Fields, this.sequence);
        if (!sentences) {
            return;
        }
        if (sentences.length > 1) {
            this.sequence = (this.sequence + 1) % 10;
        }
        void this.forward(sentences);
    }

    stop(): void {
        if (this.timer) {
            this.adapter.clearInterval(this.timer);
            this.timer = undefined;
        }
        try {
            this.socket?.close();
        } catch {
            // closed already
        }
        this.socket = null;
    }

    private async forward(sentences: string[]): Promise<void> {
        const address = await this.resolve();
        if (!address) {
            return;
        }
        for (const sentence of sentences) {
            const line = `${sentence}\r\n`;
            if (this.send) {
                this.send(line, this.options.port, address);
            } else if (this.socket) {
                this.socket.send(line, this.options.port, address, e => e && this.fail(e.message));
            } else {
                return;
            }
        }
        if (!this.sent) {
            this.adapter.log.info(`AIS goes to ${this.options.host}:${this.options.port}`);
        }
        this.sent += sentences.length;
        this.lastSent = Date.now();
        if (this.error) {
            this.error = '';
            void this.adapter.setState('aisForward.error', '', true);
        }
    }

    /** The address of the service, looked up again every few minutes; the last one while the lookup fails */
    private resolve(): Promise<string | null> {
        if (this.address && Date.now() - this.resolvedAt < RESOLVE_MS) {
            return Promise.resolve(this.address);
        }
        this.resolving ??= lookup(this.options.host, { family: 4 })
            .then(({ address }) => {
                this.address = address;
                this.resolvedAt = Date.now();
                return address;
            })
            .catch((e: Error) => {
                this.fail(`${this.options.host}: ${e.message}`);
                // without the internet: again in a minute
                this.resolvedAt = Date.now() - RESOLVE_MS + 60_000;
                return this.address;
            })
            .finally(() => {
                this.resolving = null;
            });
        return this.resolving;
    }

    private fail(text: string): void {
        if (text !== this.error) {
            this.error = text;
            this.adapter.log.warn(`AIS cannot be sent: ${text}`);
            void this.adapter.setState('aisForward.error', text, true);
        }
    }

    private async writeStates(): Promise<void> {
        if (this.sent === this.written) {
            return;
        }
        this.written = this.sent;
        await this.adapter.setState('aisForward.sentences', this.sent, true);
        await this.adapter.setState('aisForward.lastSent', this.lastSent, true);
    }
}
