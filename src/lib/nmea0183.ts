/**
 * NMEA 0183 for the apps on board (OpenCPN, iNavX, Aqua Map, SEAiq ...): the PGNs of the bus as sentences
 * (`Nmea0183Encoder`), and the navigation that such an app sends while it follows a route (RMB, APB, XTE) as the PGNs
 * of the navigation (`Nmea0183Reader`), 129283 and 129284, which a chart plotter shows and an autopilot in Track follows.
 *
 * The fields are read as canboatjs decodes them: SI units (rad, m, m/s, K, Pa), degrees for positions, lookups by
 * their names. The sentences carry knots, nautical miles, degrees, °C and bar, as NMEA 0183 has them.
 */
import { checksum, encodeAis, FORWARDED_PGNS } from './aisForward';

const RAD_TO_DEG = 180 / Math.PI;
const MS_TO_KN = 3600 / 1852;
const M_TO_NM = 1 / 1852;
const M_TO_FEET = 3.28084;
const M_TO_FATHOMS = 0.546807;
const KELVIN = 273.15;

/** So long a value of another PGN is used in a sentence, ms */
const FRESH_MS = 5_000;
/** So long the time of the GNSS counts before the clock of the system is taken, ms */
const TIME_FRESH_MS = 10_000;

/** Values that change fast (heading, wind, rudder) go out at most so often, the others once a second */
const FAST_MS = 250;
const SLOW_MS = 1_000;

type Fields = Record<string, unknown>;

/** A number of the fields, or null */
function num(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * A lookup of the fields: canboat gives its name, an adapter may give its number
 *
 * @param value the value of the field
 * @param name the name
 * @param number its number
 */
function isLookup(value: unknown, name: string, number: number): boolean {
    return value === name || value === number;
}

/** A number with so many decimals, empty if there is none */
function fixed(value: number | null, decimals: number): string {
    return value === null ? '' : value.toFixed(decimals);
}

/** An angle in rad as degrees 0 to 360 */
function degrees(rad: number | null, decimals = 1): string {
    if (rad === null) {
        return '';
    }
    let deg = (((rad * RAD_TO_DEG) % 360) + 360) % 360;
    if (Number(deg.toFixed(decimals)) >= 360) {
        deg = 0;
    }
    return deg.toFixed(decimals);
}

/**
 * A latitude or longitude as NMEA 0183 writes it: degrees and minutes, and the hemisphere
 *
 * @param value degrees
 * @param width the digits of the degrees: 2 for a latitude, 3 for a longitude
 * @param hemispheres N and S, or E and W
 */
function coordinate(value: number | null, width: number, hemispheres: [string, string]): [string, string] {
    if (value === null) {
        return ['', ''];
    }
    const abs = Math.abs(value);
    let deg = Math.floor(abs);
    let min = Number(((abs - deg) * 60).toFixed(4));
    if (min >= 60) {
        deg++;
        min = 0;
    }
    return [
        `${String(deg).padStart(width, '0')}${min.toFixed(4).padStart(7, '0')}`,
        value < 0 ? hemispheres[1] : hemispheres[0],
    ];
}

/**
 * A sentence with its checksum
 *
 * @param address talker and type, e.g. `IIMWV`
 * @param fields the fields
 */
export function makeSentence(address: string, fields: (string | number)[]): string {
    const body = [address, ...fields].join(',');
    return `$${body}*${checksum(body)}`;
}

/** The mode indicator of NMEA 0183 (2.3 and newer) for the way a position or the navigation was found */
function modeOf(method: unknown): string {
    switch (method) {
        case 'no GNSS':
        case 0:
            return 'N';
        case 'DGNSS fix':
        case 2:
        case 'Precise GNSS':
        case 3:
        case 'RTK Fixed Integer':
        case 4:
        case 'RTK float':
        case 5:
        case 'Differential enhanced':
            return 'D';
        case 'Estimated (DR) mode':
        case 6:
        case 'Estimated':
            return 'E';
        case 'Manual Input':
        case 7:
        case 'Manual':
            return 'M';
        case 'Simulate mode':
        case 8:
        case 'Simulator':
            return 'S';
        default:
            return 'A';
    }
}

/** The quality of the fix of GGA */
function qualityOf(method: unknown): number {
    switch (method) {
        case 'no GNSS':
        case 0:
            return 0;
        case 'DGNSS fix':
        case 2:
            return 2;
        case 'Precise GNSS':
        case 3:
            return 3;
        case 'RTK Fixed Integer':
        case 4:
            return 4;
        case 'RTK float':
        case 5:
            return 5;
        case 'Estimated (DR) mode':
        case 6:
            return 6;
        case 'Manual Input':
        case 7:
            return 7;
        case 'Simulate mode':
        case 8:
            return 8;
        default:
            return 1;
    }
}

interface Kept<T> {
    value: T;
    at: number;
}

/** The PGNs that go out as sentences */
export const ENCODED_PGNS = [
    126992,
    127245,
    127250,
    127251,
    127258,
    128259,
    128267,
    128275,
    129025,
    129026,
    129029,
    129283,
    129284,
    130306,
    130310,
    130311,
    130312,
    130314,
    130316,
    ...FORWARDED_PGNS,
];

/** The PGNs of the bus as NMEA 0183 sentences */
export class Nmea0183Encoder {
    private readonly sent = new Map<string, number>();

    private variation: Kept<number> | null = null;

    private time: Kept<{ date: string; time: string }> | null = null;

    private gnss: Kept<Fields> | null = null;

    private cogSog: Kept<{ cog: number | null; sog: number | null; isMagnetic: boolean }> | null = null;

    private heading: Kept<{ magnetic: number | null; true: number | null }> | null = null;

    private xte: Kept<{ xte: number; mode: unknown }> | null = null;

    private aisSequence = 0;

    /**
     * The sentences of a PGN, as far as it is time for them
     *
     * @param pgn the PGN
     * @param f its fields
     * @param now the time (ms)
     */
    encode(pgn: number, f: Fields, now = Date.now()): string[] {
        const out: string[] = [];
        switch (pgn) {
            case 126992:
                this.keepTime(f, now);
                this.zda(out, now);
                break;
            case 127258: {
                const variation = num(f.variation);
                if (variation !== null) {
                    this.variation = { value: variation, at: now };
                }
                break;
            }
            case 127250:
                this.onHeading(out, f, now);
                break;
            case 127251: {
                const rate = num(f.rate);
                if (rate !== null && this.isDue('ROT', now, FAST_MS)) {
                    out.push(makeSentence('IIROT', [(rate * RAD_TO_DEG * 60).toFixed(1), 'A']));
                }
                break;
            }
            case 127245: {
                const position = num(f.position);
                if (position !== null && this.isDue(`RSA${num(f.instance) ?? 0}`, now, FAST_MS)) {
                    out.push(makeSentence('IIRSA', [(position * RAD_TO_DEG).toFixed(1), 'A', '', '']));
                }
                break;
            }
            case 128259: {
                const stw = num(f.speedWaterReferenced);
                if (stw !== null && this.isDue('VHW', now, SLOW_MS)) {
                    const heading = this.fresh(this.heading, now);
                    out.push(
                        makeSentence('IIVHW', [
                            degrees(heading?.true ?? null),
                            'T',
                            degrees(heading?.magnetic ?? null),
                            'M',
                            (stw * MS_TO_KN).toFixed(2),
                            'N',
                            (stw * 3.6).toFixed(2),
                            'K',
                        ]),
                    );
                }
                break;
            }
            case 128267: {
                const depth = num(f.depth);
                if (depth !== null && this.isDue('DPT', now, SLOW_MS)) {
                    out.push(
                        makeSentence('IIDBT', [
                            (depth * M_TO_FEET).toFixed(1),
                            'f',
                            depth.toFixed(2),
                            'M',
                            (depth * M_TO_FATHOMS).toFixed(1),
                            'F',
                        ]),
                    );
                    out.push(
                        makeSentence('IIDPT', [depth.toFixed(2), fixed(num(f.offset), 2), fixed(num(f.range), 0)]),
                    );
                }
                break;
            }
            case 128275: {
                const log = num(f.log);
                if (log !== null && this.isDue('VLW', now, SLOW_MS)) {
                    const trip = num(f.tripLog);
                    out.push(
                        makeSentence('IIVLW', [
                            (log * M_TO_NM).toFixed(1),
                            'N',
                            trip === null ? '' : (trip * M_TO_NM).toFixed(2),
                            'N',
                        ]),
                    );
                }
                break;
            }
            case 129025:
                this.onPosition(out, num(f.latitude), num(f.longitude), now);
                break;
            case 129026:
                this.onCogSog(out, f, now);
                break;
            case 129029:
                this.gnss = { value: f, at: now };
                this.keepTime(f, now);
                this.onPosition(out, num(f.latitude), num(f.longitude), now);
                this.zda(out, now);
                break;
            case 129283: {
                const xte = num(f.xte);
                if (xte !== null) {
                    this.xte = { value: { xte, mode: f.xteMode }, at: now };
                    if (!isLookup(f.navigationTerminated, 'Yes', 1) && this.isDue('XTE', now, SLOW_MS)) {
                        const mode = modeOf(f.xteMode);
                        out.push(
                            makeSentence('IIXTE', [
                                'A',
                                'A',
                                (Math.abs(xte) * M_TO_NM).toFixed(3),
                                xte > 0 ? 'L' : 'R',
                                'N',
                                mode,
                            ]),
                        );
                    }
                }
                break;
            }
            case 129284:
                this.onNavigation(out, f, now);
                break;
            case 130306:
                this.onWind(out, f, now);
                break;
            case 130310:
                this.water(out, num(f.waterTemperature), now);
                this.air(out, num(f.outsideAmbientAirTemperature), now);
                this.pressure(out, num(f.atmosphericPressure), now);
                break;
            case 130311:
                this.temperature(out, f.temperatureSource, num(f.temperature), now);
                if (f.humiditySource === 'Outside' && num(f.humidity) !== null && this.isDue('XDRH', now, SLOW_MS)) {
                    out.push(makeSentence('IIXDR', ['H', num(f.humidity)!.toFixed(1), 'P', 'Humidity']));
                }
                this.pressure(out, num(f.atmosphericPressure), now);
                break;
            case 130312:
                this.temperature(out, f.source, num(f.actualTemperature), now);
                break;
            case 130316:
                this.temperature(out, f.source, num(f.temperature), now);
                break;
            case 130314:
                if (isLookup(f.source, 'Atmospheric', 0)) {
                    this.pressure(out, num(f.pressure), now);
                }
                break;
            default:
                if (FORWARDED_PGNS.includes(pgn)) {
                    const sentences = encodeAis(pgn, f, this.aisSequence);
                    if (sentences) {
                        if (sentences.length > 1) {
                            this.aisSequence = (this.aisSequence + 1) % 10;
                        }
                        out.push(...sentences);
                    }
                }
        }
        return out;
    }

    /**
     * Whether a sentence may go out again, and notes that it does
     *
     * @param key the sentence, with what tells its kinds apart
     * @param now the time (ms)
     * @param every at most so often (ms)
     */
    private isDue(key: string, now: number, every: number): boolean {
        const last = this.sent.get(key);
        // a little early counts: what comes once a second by a timer is not always a full second apart
        if (last !== undefined && now - last < every * 0.9 && now >= last) {
            return false;
        }
        this.sent.set(key, now);
        return true;
    }

    /** A kept value, if it is young enough */
    private fresh<T>(kept: Kept<T> | null, now: number, ms = FRESH_MS): T | null {
        return kept && now - kept.at <= ms && now >= kept.at ? kept.value : null;
    }

    /** The magnetic variation of the bus, in rad, east positive */
    private variationAt(now: number): number | null {
        return this.fresh(this.variation, now, 60_000);
    }

    private keepTime(f: Fields, now: number): void {
        if (typeof f.date === 'string' && typeof f.time === 'string' && /^\d{4}\.\d{2}\.\d{2}$/.test(f.date)) {
            this.time = { value: { date: f.date, time: f.time }, at: now };
        }
    }

    /**
     * The time of the GNSS if it is young, else the clock of the system: `hhmmss.ss` and the date
     *
     * @param now the time (ms)
     */
    private utc(now: number): { hms: string; day: string; month: string; year: string } {
        const kept = this.fresh(this.time, now, TIME_FRESH_MS);
        let date: Date;
        if (kept) {
            const [h = '0', m = '0', s = '0'] = kept.time.split(':');
            const ms = Math.round(Number(s) * 1000) + (now - this.time!.at);
            date = new Date(`${kept.date.replace(/\./g, '-')}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:00Z`);
            date = new Date(date.getTime() + ms);
            if (Number.isNaN(date.getTime())) {
                date = new Date(now);
            }
        } else {
            date = new Date(now);
        }
        const two = (n: number): string => String(n).padStart(2, '0');
        return {
            hms: `${two(date.getUTCHours())}${two(date.getUTCMinutes())}${two(date.getUTCSeconds())}.${two(Math.floor(date.getUTCMilliseconds() / 10))}`,
            day: two(date.getUTCDate()),
            month: two(date.getUTCMonth() + 1),
            year: String(date.getUTCFullYear()),
        };
    }

    private zda(out: string[], now: number): void {
        if (this.isDue('ZDA', now, SLOW_MS)) {
            const { hms, day, month, year } = this.utc(now);
            out.push(makeSentence('GPZDA', [hms, day, month, year, '00', '00']));
        }
    }

    private onPosition(out: string[], lat: number | null, lon: number | null, now: number): void {
        if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            return;
        }
        const [latText, ns] = coordinate(lat, 2, ['N', 'S']);
        const [lonText, ew] = coordinate(lon, 3, ['E', 'W']);
        const { hms, day, month, year } = this.utc(now);
        const gnss = this.fresh(this.gnss, now, TIME_FRESH_MS);
        const mode = modeOf(gnss?.method);
        const isValid = mode !== 'N';
        if (this.isDue('RMC', now, SLOW_MS)) {
            const cogSog = this.fresh(this.cogSog, now);
            const variation = this.variationAt(now);
            let cog = cogSog?.cog ?? null;
            if (cog !== null && cogSog?.isMagnetic) {
                cog = variation === null ? null : cog + variation;
            }
            out.push(
                makeSentence('GPRMC', [
                    hms,
                    isValid ? 'A' : 'V',
                    latText,
                    ns,
                    lonText,
                    ew,
                    cogSog?.sog === null || cogSog?.sog === undefined ? '' : (cogSog.sog * MS_TO_KN).toFixed(2),
                    degrees(cog),
                    `${day}${month}${year.slice(2)}`,
                    variation === null ? '' : Math.abs(variation * RAD_TO_DEG).toFixed(1),
                    variation === null ? '' : variation < 0 ? 'W' : 'E',
                    mode,
                ]),
            );
        }
        if (this.isDue('GGA', now, SLOW_MS)) {
            const satellites = num(gnss?.numberOfSvs);
            const age = num(gnss?.ageOfDgnssCorrections);
            const station = num(gnss?.referenceStationId);
            out.push(
                makeSentence('GPGGA', [
                    hms,
                    latText,
                    ns,
                    lonText,
                    ew,
                    gnss ? qualityOf(gnss.method) : 1,
                    satellites === null ? '' : String(satellites).padStart(2, '0'),
                    fixed(num(gnss?.hdop), 1),
                    fixed(num(gnss?.altitude), 1),
                    'M',
                    fixed(num(gnss?.geoidalSeparation), 1),
                    'M',
                    age === null ? '' : age.toFixed(1),
                    age === null || station === null ? '' : String(station).padStart(4, '0'),
                ]),
            );
        }
        if (this.isDue('GLL', now, SLOW_MS)) {
            out.push(makeSentence('GPGLL', [latText, ns, lonText, ew, hms, isValid ? 'A' : 'V', mode]));
        }
    }

    private onCogSog(out: string[], f: Fields, now: number): void {
        const cog = num(f.cog);
        const sog = num(f.sog);
        const isMagnetic = isLookup(f.cogReference, 'Magnetic', 1);
        this.cogSog = { value: { cog, sog, isMagnetic }, at: now };
        if ((cog === null && sog === null) || !this.isDue('VTG', now, SLOW_MS)) {
            return;
        }
        const variation = this.variationAt(now);
        let cogTrue: number | null = cog;
        let cogMagnetic: number | null = null;
        if (cog !== null && isMagnetic) {
            cogMagnetic = cog;
            cogTrue = variation === null ? null : cog + variation;
        } else if (cog !== null && variation !== null) {
            cogMagnetic = cog - variation;
        }
        const mode = modeOf(this.fresh(this.gnss, now, TIME_FRESH_MS)?.method);
        out.push(
            makeSentence('GPVTG', [
                degrees(cogTrue),
                'T',
                degrees(cogMagnetic),
                'M',
                sog === null ? '' : (sog * MS_TO_KN).toFixed(2),
                'N',
                sog === null ? '' : (sog * 3.6).toFixed(2),
                'K',
                mode,
            ]),
        );
    }

    private onHeading(out: string[], f: Fields, now: number): void {
        const heading = num(f.heading);
        const variation = num(f.variation);
        if (variation !== null) {
            this.variation = { value: variation, at: now };
        }
        if (heading === null) {
            return;
        }
        const known = this.variationAt(now);
        let magnetic: number | null = null;
        let trueHeading: number | null = null;
        if (isLookup(f.reference, 'Magnetic', 1)) {
            magnetic = heading;
            trueHeading = known === null ? null : heading + known;
        } else if (isLookup(f.reference, 'True', 0)) {
            trueHeading = heading;
            magnetic = known === null ? null : heading - known;
        } else {
            return;
        }
        this.heading = { value: { magnetic, true: trueHeading }, at: now };
        if (isLookup(f.reference, 'Magnetic', 1) && this.isDue('HDG', now, FAST_MS)) {
            const deviation = num(f.deviation);
            out.push(
                makeSentence('IIHDG', [
                    degrees(heading),
                    deviation === null ? '' : Math.abs(deviation * RAD_TO_DEG).toFixed(1),
                    deviation === null ? '' : deviation < 0 ? 'W' : 'E',
                    known === null ? '' : Math.abs(known * RAD_TO_DEG).toFixed(1),
                    known === null ? '' : known < 0 ? 'W' : 'E',
                ]),
            );
        }
        if (trueHeading !== null && this.isDue('HDT', now, FAST_MS)) {
            out.push(makeSentence('IIHDT', [degrees(trueHeading), 'T']));
        }
    }

    private onNavigation(out: string[], f: Fields, now: number): void {
        if (!this.isDue('RMB', now, SLOW_MS)) {
            return;
        }
        const variation = this.variationAt(now);
        const isMagnetic = isLookup(f.courseBearingReference, 'Magnetic', 1);
        const bearing = num(f.bearingPositionToDestinationWaypoint);
        const fromOrigin = num(f.bearingOriginToDestinationWaypoint);
        const toTrue = (b: number | null): number | null =>
            b === null ? null : isMagnetic ? (variation === null ? null : b + variation) : b;
        const xte = this.fresh(this.xte, now);
        const distance = num(f.distanceToWaypoint);
        const closing = num(f.waypointClosingVelocity);
        const [latText, ns] = coordinate(num(f.destinationLatitude), 2, ['N', 'S']);
        const [lonText, ew] = coordinate(num(f.destinationLongitude), 3, ['E', 'W']);
        const origin = num(f.originWaypointNumber);
        const destination = num(f.destinationWaypointNumber);
        const isArrived = isLookup(f.arrivalCircleEntered, 'Yes', 1);
        const isPassed = isLookup(f.perpendicularCrossed, 'Yes', 1);
        const mode = modeOf(xte?.mode);
        const xteNm = xte ? (Math.abs(xte.xte) * M_TO_NM).toFixed(3) : '';
        const steer = xte ? (xte.xte > 0 ? 'L' : 'R') : '';
        out.push(
            makeSentence('IIRMB', [
                'A',
                xteNm,
                steer,
                origin === null ? '' : origin,
                destination === null ? '' : destination,
                latText,
                ns,
                lonText,
                ew,
                distance === null ? '' : Math.min(distance * M_TO_NM, 999.9).toFixed(1),
                degrees(toTrue(bearing)),
                closing === null ? '' : (closing * MS_TO_KN).toFixed(1),
                isArrived ? 'A' : 'V',
                mode,
            ]),
        );
        const reference = isMagnetic ? 'M' : 'T';
        out.push(
            makeSentence('IIAPB', [
                'A',
                'A',
                xteNm,
                steer,
                'N',
                isArrived ? 'A' : 'V',
                isPassed ? 'A' : 'V',
                degrees(fromOrigin),
                fromOrigin === null ? '' : reference,
                destination === null ? '' : destination,
                degrees(bearing),
                bearing === null ? '' : reference,
                degrees(bearing),
                bearing === null ? '' : reference,
                mode,
            ]),
        );
    }

    private onWind(out: string[], f: Fields, now: number): void {
        const angle = num(f.windAngle);
        const speed = num(f.windSpeed);
        if (angle === null && speed === null) {
            return;
        }
        const reference = typeof f.reference === 'string' ? f.reference.toLowerCase() : '';
        const kn = speed === null ? '' : (speed * MS_TO_KN).toFixed(1);
        if (reference.includes('apparent') || f.reference === 2) {
            if (this.isDue('MWVR', now, FAST_MS)) {
                out.push(makeSentence('IIMWV', [degrees(angle), 'R', kn, 'N', 'A']));
            }
        } else if (
            (reference.includes('true') && (reference.includes('water') || reference.includes('boat'))) ||
            f.reference === 3 ||
            f.reference === 4
        ) {
            if (this.isDue('MWVT', now, FAST_MS)) {
                out.push(makeSentence('IIMWV', [degrees(angle), 'T', kn, 'N', 'A']));
            }
        } else if (reference.includes('north') || f.reference === 0 || f.reference === 1) {
            const isMagnetic = reference.includes('magnetic') || f.reference === 1;
            const variation = this.variationAt(now);
            const direction = isMagnetic ? (variation === null ? null : (angle ?? 0) + variation) : angle;
            const magnetic = isMagnetic ? angle : variation === null || angle === null ? null : angle - variation;
            if (this.isDue('MWD', now, SLOW_MS)) {
                out.push(
                    makeSentence('IIMWD', [
                        angle === null ? '' : degrees(direction),
                        'T',
                        degrees(magnetic),
                        'M',
                        kn,
                        'N',
                        speed === null ? '' : speed.toFixed(1),
                        'M',
                    ]),
                );
            }
        }
    }

    private temperature(out: string[], source: unknown, kelvin: number | null, now: number): void {
        if (isLookup(source, 'Sea Temperature', 0)) {
            this.water(out, kelvin, now);
        } else if (isLookup(source, 'Outside Temperature', 1)) {
            this.air(out, kelvin, now);
        }
    }

    private water(out: string[], kelvin: number | null, now: number): void {
        if (kelvin !== null && this.isDue('MTW', now, SLOW_MS)) {
            out.push(makeSentence('IIMTW', [(kelvin - KELVIN).toFixed(1), 'C']));
        }
    }

    private air(out: string[], kelvin: number | null, now: number): void {
        if (kelvin !== null && this.isDue('XDRC', now, SLOW_MS)) {
            out.push(makeSentence('IIXDR', ['C', (kelvin - KELVIN).toFixed(1), 'C', 'AirTemp']));
        }
    }

    private pressure(out: string[], pascal: number | null, now: number): void {
        if (pascal !== null && this.isDue('XDRP', now, SLOW_MS)) {
            out.push(makeSentence('IIXDR', ['P', (pascal / 100_000).toFixed(5), 'B', 'Barometer']));
        }
    }
}

// ---- the substitute values ----------------------------------------------------------------------------------------

const KN_TO_MS = 1852 / 3600;
const DEG_TO_RAD = Math.PI / 180;

/** A PGN made of substitute values, as canboat would give it */
export interface SubstitutePgn {
    pgn: number;
    fields: Fields;
}

/**
 * The substitute values of the values that the bus does not deliver now (`Substitutes.resolve()`, in the units of the
 * states: kn, degrees, m) as the PGNs they stand for, so that the apps get them as they would get the ones of the bus
 *
 * @param states the substitute values by state ID; null: unknown
 * @param position the substitute of the position
 * @param position.lat latitude
 * @param position.lon longitude
 */
export function substitutePgns(
    states: Map<string, unknown>,
    position: { lat: number; lon: number } | null,
): SubstitutePgn[] {
    const value = (id: string): number | null => num(states.get(id));
    const out: SubstitutePgn[] = [];
    const heading = value('vesselHeading.headingTrue');
    if (heading !== null) {
        out.push({ pgn: 127250, fields: { heading: heading * DEG_TO_RAD, reference: 'True' } });
    }
    const cog = value('cogSogRapidUpdate.cogTrue');
    const sog = value('cogSogRapidUpdate.sog');
    if (cog !== null || sog !== null) {
        out.push({
            pgn: 129026,
            fields: {
                cogReference: 'True',
                cog: cog === null ? undefined : cog * DEG_TO_RAD,
                sog: sog === null ? undefined : sog * KN_TO_MS,
            },
        });
    }
    if (position) {
        out.push({ pgn: 129025, fields: { latitude: position.lat, longitude: position.lon } });
    }
    const stw = value('speed.speedWaterReferenced');
    if (stw !== null) {
        out.push({ pgn: 128259, fields: { speedWaterReferenced: stw * KN_TO_MS } });
    }
    const depth = value('waterDepth.depth');
    const trueDepth = value('waterDepth.waterDepthTrue');
    if (depth !== null) {
        out.push({ pgn: 128267, fields: { depth } });
    } else if (trueDepth !== null) {
        out.push({ pgn: 128267, fields: { depth: trueDepth, offset: 0 } });
    }
    const wind = (angle: number | null, speed: number | null, reference: string): void => {
        if (angle !== null || speed !== null) {
            out.push({
                pgn: 130306,
                fields: {
                    windAngle: angle === null ? undefined : angle * DEG_TO_RAD,
                    windSpeed: speed === null ? undefined : speed * KN_TO_MS,
                    reference,
                },
            });
        }
    };
    const trueSpeed = value('windData.windSpeedTrue');
    wind(value('windData.windDirectionTrue'), trueSpeed, 'True (ground referenced to North)');
    // the angle of the true wind is the direction of the wind less the heading
    const trueAngle = value('windData.windAngleTrue');
    if (trueAngle !== null) {
        wind(trueAngle, trueSpeed, 'True (boat referenced)');
    }
    wind(value('windData.windAngleApparent'), value('windData.windSpeedApparent'), 'Apparent');
    return out;
}

// ---- in: the navigation of an app ---------------------------------------------------------------------------------

/** A PGN of the navigation, in the units of canboat, as `writePgn` of nmea takes it */
export interface NavigationPgn {
    pgn: 129283 | 129284;
    fields: Record<string, string | number>;
}

/**
 * A sentence, if its checksum is right: its type (without the talker) and its fields
 *
 * @param line a line as it came
 */
export function parseSentence(line: string): { type: string; fields: string[] } | null {
    const match = /^[$!]([A-Z][A-Z0-9]{1,5}),([^*$!]*)\*([0-9A-Fa-f]{2})\s*$/.exec(line.trim());
    if (!match || line.length > 100) {
        return null;
    }
    const body = `${match[1]},${match[2]}`;
    if (checksum(body) !== match[3].toUpperCase()) {
        return null;
    }
    // the talker is the first two letters; a proprietary sentence (P...) has none
    const address = match[1];
    return { type: address.startsWith('P') ? address : address.slice(2), fields: match[2].split(',') };
}

/** A number of a field, or null */
function field(value: string | undefined): number | null {
    if (value === undefined || value.trim() === '') {
        return null;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

/** A latitude or longitude of NMEA 0183 in degrees, or null */
function parseCoordinate(value: string | undefined, hemisphere: string | undefined, max: number): number | null {
    const n = field(value);
    if (n === null || !hemisphere) {
        return null;
    }
    const deg = Math.floor(n / 100);
    const result = deg + (n - deg * 100) / 60;
    if (result > max || n - deg * 100 >= 60) {
        return null;
    }
    return /[SW]/.test(hemisphere) ? -result : result;
}

const RESIDUAL_MODES: Record<string, string> = {
    A: 'Autonomous',
    D: 'Differential enhanced',
    E: 'Estimated',
    S: 'Simulator',
    M: 'Manual',
};

/** The id of a waypoint as a number of 129284, if it is one */
function waypointNumber(value: string | undefined): number | null {
    return value && /^\d{1,9}$/.test(value) ? Number(value) : null;
}

/**
 * Reads the navigation that an app sends while it follows a route: RMB, APB and XTE. What one sentence lacks, another
 * of the last seconds may have: APB has the bearing from the origin and whether the boat passed the perpendicular.
 */
export class Nmea0183Reader {
    private apb: Kept<{ fromOrigin: number | null; isMagnetic: boolean; isPassed: boolean }> | null = null;

    /**
     * The PGNs of a sentence; none for a sentence that is not navigation or says that it is not valid
     *
     * @param line the sentence
     * @param variation the magnetic variation of the bus (rad, east positive), to turn magnetic bearings into true
     * @param now the time (ms)
     */
    read(line: string, variation: number | null, now = Date.now()): NavigationPgn[] {
        const sentence = parseSentence(line);
        if (!sentence) {
            return [];
        }
        const f = sentence.fields;
        switch (sentence.type) {
            case 'RMB': {
                // status, XTE, steer, origin, destination, lat, N/S, lon, E/W, range, bearing true, closing, arrived,
                // mode
                if (f[0] !== 'A' || f[13] === 'N') {
                    return [];
                }
                const out: NavigationPgn[] = [];
                const xte = this.xte(f[1], f[2], f[13]);
                if (xte) {
                    out.push(xte);
                }
                const apb = this.apb && now - this.apb.at <= FRESH_MS && now >= this.apb.at ? this.apb.value : null;
                const navigation: Record<string, string | number> = {
                    courseBearingReference: 'True',
                    perpendicularCrossed: apb?.isPassed ? 'Yes' : 'No',
                    arrivalCircleEntered: f[12] === 'A' ? 'Yes' : 'No',
                    calculationType: 'Rhumbline',
                };
                const distance = field(f[9]);
                if (distance !== null && distance >= 0) {
                    navigation.distanceToWaypoint = Math.round((distance / M_TO_NM) * 100) / 100;
                }
                const bearing = field(f[10]);
                if (bearing !== null) {
                    navigation.bearingPositionToDestinationWaypoint = this.rad(bearing);
                }
                if (apb && apb.fromOrigin !== null) {
                    const fromOrigin = apb.isMagnetic
                        ? variation === null
                            ? null
                            : apb.fromOrigin + variation * RAD_TO_DEG
                        : apb.fromOrigin;
                    if (fromOrigin !== null) {
                        navigation.bearingOriginToDestinationWaypoint = this.rad(fromOrigin);
                    }
                }
                const origin = waypointNumber(f[3]);
                const destination = waypointNumber(f[4]);
                if (origin !== null) {
                    navigation.originWaypointNumber = origin;
                }
                if (destination !== null) {
                    navigation.destinationWaypointNumber = destination;
                }
                const lat = parseCoordinate(f[5], f[6], 90);
                const lon = parseCoordinate(f[7], f[8], 180);
                if (lat !== null && lon !== null) {
                    navigation.destinationLatitude = Math.round(lat * 1e7) / 1e7;
                    navigation.destinationLongitude = Math.round(lon * 1e7) / 1e7;
                }
                const closing = field(f[11]);
                if (closing !== null) {
                    navigation.waypointClosingVelocity = Math.round((closing / MS_TO_KN) * 100) / 100;
                }
                out.push({ pgn: 129284, fields: navigation });
                return out;
            }
            case 'APB': {
                // status, status, XTE, steer, N, arrival circle, perpendicular, bearing origin, M/T, destination,
                // bearing position, M/T, heading to steer, M/T, mode
                if (f[0] !== 'A' || f[1] !== 'A' || f[14] === 'N') {
                    return [];
                }
                this.apb = {
                    value: { fromOrigin: field(f[7]), isMagnetic: f[8] === 'M', isPassed: f[6] === 'A' },
                    at: now,
                };
                const out: NavigationPgn[] = [];
                const xte = this.xte(f[2], f[3], f[14]);
                if (xte) {
                    out.push(xte);
                }
                const bearing = field(f[10]);
                const isMagnetic = f[11] === 'M';
                const navigation: Record<string, string | number> = {
                    courseBearingReference: isMagnetic ? 'Magnetic' : 'True',
                    perpendicularCrossed: f[6] === 'A' ? 'Yes' : 'No',
                    arrivalCircleEntered: f[5] === 'A' ? 'Yes' : 'No',
                };
                if (bearing !== null) {
                    navigation.bearingPositionToDestinationWaypoint = this.rad(bearing);
                }
                const fromOrigin = field(f[7]);
                if (fromOrigin !== null && (f[8] === 'M') === isMagnetic) {
                    navigation.bearingOriginToDestinationWaypoint = this.rad(fromOrigin);
                }
                const destination = waypointNumber(f[9]);
                if (destination !== null) {
                    navigation.destinationWaypointNumber = destination;
                }
                out.push({ pgn: 129284, fields: navigation });
                return out;
            }
            case 'XTE': {
                if (f[0] !== 'A' || f[1] !== 'A' || f[5] === 'N') {
                    return [];
                }
                const xte = this.xte(f[2], f[3], f[5]);
                return xte ? [xte] : [];
            }
            default:
                return [];
        }
    }

    /** 129283 of the cross track error in NM and the side to steer to */
    private xte(nm: string | undefined, steer: string | undefined, mode: string | undefined): NavigationPgn | null {
        const value = field(nm);
        if (value === null || (steer !== 'L' && steer !== 'R')) {
            return null;
        }
        // steer left: the boat is right of the track, positive as on NMEA 2000
        const metres = (Math.abs(value) / M_TO_NM) * (steer === 'L' ? 1 : -1);
        return {
            pgn: 129283,
            fields: {
                xteMode: RESIDUAL_MODES[mode ?? ''] ?? 'Autonomous',
                navigationTerminated: 'No',
                xte: Math.round(metres * 100) / 100,
            },
        };
    }

    /** Degrees as rad 0 to 2π, rounded as the PGN keeps them */
    private rad(deg: number): number {
        const value = ((((deg % 360) + 360) % 360) / RAD_TO_DEG) % (2 * Math.PI);
        return Math.round(value * 10_000) / 10_000;
    }
}
