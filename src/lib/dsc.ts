/**
 * The DSC calls that a VHF radio puts on the bus (PGN 129808, "DSC Call Information"), decoded from the bytes of the
 * PGN. canboat reads the addresses (40 bits) as one binary number, but DSC sends them as digits: each byte holds two of
 * them (00 to 99), ten in all. A station is its MMSI followed by a 0.
 *
 * The bytes: format, category, address (5), the nature of distress or the first telecommand, the mode of the
 * subsequent communication or the second telecommand, the proposed channels to receive and to send (6 characters
 * each), a telephone number (length, encoding, characters), latitude and longitude (1e-7 degrees), the time of the
 * position (0.0001 s of the day), the MMSI of the ship in distress (5).
 */

/** A DSC call, as nmea writes it to `dsc.last` */
export interface DscCall {
    /** ms, when nmea received it */
    received: number;
    /** e.g. "Distress", "All ships", "Individual stations"; '' if unknown */
    format: string;
    /** "Routine", "Safety", "Urgency" or "Distress"; '' if unknown */
    category: string;
    /** the ten digits of the address; '' if none */
    address: string;
    /** the MMSI in the address (nine digits): the station that sent a distress alert or relays one; '' for an area */
    station: string;
    /** what happened, only in a distress call: e.g. "Fire", "Sinking", "EPIRB emission" */
    nature: string;
    /** the first telecommand, not in a distress call: e.g. "Distress relay", "F3E/G3E All modes TP" */
    telecommand: string;
    /** how to go on: in a distress call the mode (e.g. "F3E/G3E All modes TP"), else the second telecommand */
    mode: string;
    /** the channel or frequency to answer on: "16", "2182.0 kHz"; '' if none */
    rxChannel: string;
    txChannel: string;
    phone: string;
    /** degrees; null if the call has no position */
    lat: number | null;
    lon: number | null;
    /** UTC of the position, "HH:MM"; '' if none */
    positionTime: string;
    /** the ship in distress, nine digits; '' if not given */
    distressMmsi: string;
}

const FORMATS: Record<number, string> = {
    102: 'Geographical area',
    112: 'Distress',
    114: 'Common interest',
    116: 'All ships',
    120: 'Individual stations',
    121: 'Non-calling purpose',
    123: 'Individual station automatic',
};

const CATEGORIES: Record<number, string> = { 100: 'Routine', 108: 'Safety', 110: 'Urgency', 112: 'Distress' };

const NATURES: Record<number, string> = {
    100: 'Fire',
    101: 'Flooding',
    102: 'Collision',
    103: 'Grounding',
    104: 'Listing',
    105: 'Sinking',
    106: 'Disabled and adrift',
    107: 'Undesignated',
    108: 'Abandoning ship',
    109: 'Piracy',
    110: 'Man overboard',
    112: 'EPIRB emission',
};

const FIRST_TELECOMMANDS: Record<number, string> = {
    100: 'F3E/G3E All modes TP',
    101: 'F3E/G3E duplex TP',
    103: 'Polling',
    104: 'Unable to comply',
    105: 'End of call',
    106: 'Data',
    109: 'J3E TP',
    110: 'Distress acknowledgement',
    112: 'Distress relay',
    113: 'F1B/J2B TTY-FEC',
    115: 'F1B/J2B TTY-ARQ',
    118: 'Test',
    121: 'Ship position or location registration updating',
    126: 'No information',
};

const SECOND_TELECOMMANDS: Record<number, string> = {
    100: 'No reason given',
    101: 'Congestion at MSC',
    102: 'Busy',
    103: 'Queue indication',
    104: 'Station barred',
    105: 'No operator available',
    106: 'Operator temporarily unavailable',
    107: 'Equipment disabled',
    108: 'Unable to use proposed channel',
    109: 'Unable to use proposed mode',
    110: 'Ships and aircraft of States not parties to an armed conflict',
    111: 'Medical transports',
    112: 'Pay phone/public call office',
    113: 'Fax/data',
    126: 'No information',
};

/** The category of a distress call */
const DISTRESS = 112;

/**
 * The ten digits of a DSC address: each byte two of them
 *
 * @param bytes the PGN
 * @param at where the five bytes begin
 * @returns the digits; '' if not given (0xFF) or not digits
 */
export function addressDigits(bytes: ArrayLike<number>, at: number): string {
    if (at + 5 > bytes.length) {
        return '';
    }
    let digits = '';
    for (let i = at; i < at + 5; i++) {
        const b = bytes[i];
        if (b > 99) {
            return '';
        }
        digits += String(b).padStart(2, '0');
    }
    return digits;
}

/**
 * The MMSI of an address: its first nine digits, if the tenth is 0 and it is not all zeros
 *
 * @param digits the ten digits
 */
export function mmsiOf(digits: string): string {
    return /^\d{9}0$/.test(digits) && !/^0+$/.test(digits) ? digits.substring(0, 9) : '';
}

/**
 * A proposed channel: "900016" is VHF channel 16, six digits from 0 to 2 a frequency in 100 Hz
 *
 * @param text the six characters
 */
export function channelOf(text: string): string {
    const clean = text.replace(/[\s\0\xff@]+$/g, '').trim();
    const vhf = /^9\d(\d{4})$/.exec(clean);
    if (vhf) {
        return String(Number(vhf[1]));
    }
    if (/^[0-2]\d{5}$/.test(clean)) {
        return `${(Number(clean) / 10).toFixed(1)} kHz`;
    }
    return clean;
}

function ascii(bytes: ArrayLike<number>, at: number, length: number): string {
    let text = '';
    for (let i = at; i < at + length && i < bytes.length; i++) {
        const b = bytes[i];
        if (b === 0 || b === 0xff) {
            break;
        }
        text += String.fromCharCode(b);
    }
    return text;
}

function int32(bytes: ArrayLike<number>, at: number): number | null {
    if (at + 4 > bytes.length) {
        return null;
    }
    const v = bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24) | 0;
    return v === 0x7fffffff ? null : v;
}

function uint32(bytes: ArrayLike<number>, at: number): number | null {
    if (at + 4 > bytes.length) {
        return null;
    }
    const v = (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24)) >>> 0;
    return v >= 0xfffffffe ? null : v;
}

/**
 * The time of day of a position, "HH:MM"
 *
 * @param units 0.0001 s since midnight UTC
 */
function timeOf(units: number | null): string {
    if (units === null) {
        return '';
    }
    const minutes = Math.floor(units / 10_000 / 60);
    if (minutes >= 24 * 60) {
        return '';
    }
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * A DSC call from the bytes of PGN 129808
 *
 * @param bytes the data of the PGN (`rawData` of canboat)
 * @param received ms
 * @returns the call; null if the PGN is too short
 */
export function decodeDsc(bytes: ArrayLike<number>, received = Date.now()): DscCall | null {
    // format, category, address, two telecommands, two channels and the two bytes before a telephone number
    if (!bytes || bytes.length < 23) {
        return null;
    }
    const format = bytes[0];
    const category = bytes[1];
    const address = addressDigits(bytes, 2);
    const isDistress = category === DISTRESS || format === DISTRESS;
    // the telephone number: its length counts the length and the encoding; at least these two bytes
    const phoneLength = Math.max(2, bytes[21]);
    const phone = bytes[21] > 2 && bytes[22] === 1 ? ascii(bytes, 23, bytes[21] - 2).trim() : '';
    const at = 21 + phoneLength;
    const lat = int32(bytes, at);
    const lon = int32(bytes, at + 4);
    const hasPosition = lat !== null && lon !== null && Math.abs(lat) <= 900_000_000 && Math.abs(lon) <= 1_800_000_000;
    const distressMmsi = mmsiOf(addressDigits(bytes, at + 12));
    const formatName = FORMATS[format] ?? '';
    return {
        received,
        format: formatName,
        category: CATEGORIES[category] ?? '',
        address,
        station: format === 102 ? '' : mmsiOf(address),
        nature: isDistress ? (NATURES[bytes[7]] ?? '') : '',
        telecommand: isDistress ? '' : (FIRST_TELECOMMANDS[bytes[7]] ?? ''),
        mode: isDistress ? (FIRST_TELECOMMANDS[bytes[8]] ?? '') : (SECOND_TELECOMMANDS[bytes[8]] ?? ''),
        rxChannel: channelOf(ascii(bytes, 9, 6)),
        txChannel: channelOf(ascii(bytes, 15, 6)),
        phone,
        lat: hasPosition ? Math.round(lat / 10) / 1e6 : null,
        lon: hasPosition ? Math.round(lon / 10) / 1e6 : null,
        positionTime: timeOf(uint32(bytes, at + 8)),
        distressMmsi,
    };
}

/**
 * Whether a call is about a ship in distress: an alert, its relay or its acknowledgement
 *
 * @param call the call
 */
export function isDistressCall(call: Pick<DscCall, 'category' | 'format'>): boolean {
    return call.category === 'Distress' || call.format === 'Distress';
}
