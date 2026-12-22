/**
 * Substitute values: if a sensor fails or the gateway is not connected, the navigation goes on with values of other
 * states (e.g. the wind of a weather service, the position of a second GPS) or with values calculated from the ones
 * that are left (the heading from the course over ground).
 *
 * This class only decides: it is told what the bus and the sources deliver and says which value belongs into which
 * state. `main.ts` writes them, into the same states as the measured values, with the quality `0x40` (substitute value).
 * They are never sent to the bus, and neither the autopilot nor the Signal K server gets them.
 */
import type { SubstituteItem, SubstituteType } from '../types';
import { type LatLon, parseLatLon } from './anchorAlarm';
import { isPlausibleDepth } from './plausibility';
import { computeApparentFromTrue, computeTrueFromApparent, normDeg, signedDeg } from './wind';

/** `state.q` of a substitute value ("substitute value from device or instance") */
export const Q_SUBSTITUTE = 0x40;
/** `state.q` of null: the sensor delivers nothing, and there is no substitute ("sensor not connected") */
export const Q_NO_SENSOR = 0x82;

type Texts = Record<ioBroker.Languages, string>;

/** The values that can have a source of their own, as in the settings */
export const SUBSTITUTE_NAMES: Record<SubstituteType, Texts> = {
    windSpeedApparent: {
        en: 'Apparent wind speed',
        de: 'Scheinbare Windgeschwindigkeit',
        ru: 'Скорость вымпельного ветра',
        pt: 'Velocidade do vento aparente',
        nl: 'Schijnbare windsnelheid',
        fr: 'Vitesse du vent apparent',
        it: 'Velocità del vento apparente',
        es: 'Velocidad del viento aparente',
        pl: 'Prędkość wiatru pozornego',
        uk: 'Швидкість вимпельного вітру',
        'zh-cn': '视风速',
    },
    windAngleApparent: {
        en: 'Apparent wind angle',
        de: 'Scheinbarer Windwinkel',
        ru: 'Угол вымпельного ветра',
        pt: 'Ângulo do vento aparente',
        nl: 'Schijnbare windhoek',
        fr: 'Angle du vent apparent',
        it: 'Angolo del vento apparente',
        es: 'Ángulo del viento aparente',
        pl: 'Kąt wiatru pozornego',
        uk: 'Кут вимпельного вітру',
        'zh-cn': '视风角',
    },
    windSpeed: {
        en: 'True wind speed',
        de: 'Wahre Windgeschwindigkeit',
        ru: 'Скорость истинного ветра',
        pt: 'Velocidade do vento real',
        nl: 'Ware windsnelheid',
        fr: 'Vitesse du vent réel',
        it: 'Velocità del vento reale',
        es: 'Velocidad del viento real',
        pl: 'Prędkość wiatru rzeczywistego',
        uk: 'Швидкість істинного вітру',
        'zh-cn': '真风速',
    },
    windDirection: {
        en: 'True wind direction',
        de: 'Wahre Windrichtung',
        ru: 'Направление истинного ветра',
        pt: 'Direção do vento real',
        nl: 'Ware windrichting',
        fr: 'Direction du vent réel',
        it: 'Direzione del vento reale',
        es: 'Dirección del viento real',
        pl: 'Kierunek wiatru rzeczywistego',
        uk: 'Напрямок істинного вітру',
        'zh-cn': '真风向',
    },
    heading: {
        en: 'Heading (true)',
        de: 'Steuerkurs (rechtweisend)',
        ru: 'Курс (истинный)',
        pt: 'Proa (verdadeira)',
        nl: 'Voorliggende koers (waar)',
        fr: 'Cap (vrai)',
        it: 'Prua (vera)',
        es: 'Rumbo de proa (verdadero)',
        pl: 'Kurs (rzeczywisty)',
        uk: 'Курс (істинний)',
        'zh-cn': '船首向（真）',
    },
    cog: {
        en: 'Course over ground',
        de: 'Kurs über Grund',
        ru: 'Курс относительно грунта',
        pt: 'Rumo sobre o fundo',
        nl: 'Koers over de grond',
        fr: 'Route sur le fond',
        it: 'Rotta sul fondo',
        es: 'Rumbo sobre el fondo',
        pl: 'Kurs nad dnem',
        uk: 'Курс відносно ґрунту',
        'zh-cn': '对地航向',
    },
    sog: {
        en: 'Speed over ground',
        de: 'Fahrt über Grund',
        ru: 'Скорость относительно грунта',
        pt: 'Velocidade sobre o fundo',
        nl: 'Snelheid over de grond',
        fr: 'Vitesse sur le fond',
        it: 'Velocità sul fondo',
        es: 'Velocidad sobre el fondo',
        pl: 'Prędkość nad dnem',
        uk: 'Швидкість відносно ґрунту',
        'zh-cn': '对地航速',
    },
    stw: {
        en: 'Speed through water',
        de: 'Fahrt durchs Wasser',
        ru: 'Скорость относительно воды',
        pt: 'Velocidade na água',
        nl: 'Snelheid door het water',
        fr: 'Vitesse surface',
        it: "Velocità sull'acqua",
        es: 'Velocidad en el agua',
        pl: 'Prędkość po wodzie',
        uk: 'Швидкість відносно води',
        'zh-cn': '对水航速',
    },
    depth: {
        en: 'Water depth',
        de: 'Wassertiefe',
        ru: 'Глубина',
        pt: 'Profundidade',
        nl: 'Waterdiepte',
        fr: 'Profondeur',
        it: 'Profondità',
        es: 'Profundidad',
        pl: 'Głębokość',
        uk: 'Глибина',
        'zh-cn': '水深',
    },
    position: {
        en: 'Position',
        de: 'Position',
        ru: 'Позиция',
        pt: 'Posição',
        nl: 'Positie',
        fr: 'Position',
        it: 'Posizione',
        es: 'Posición',
        pl: 'Pozycja',
        uk: 'Позиція',
        'zh-cn': '位置',
    },
};

const TYPES = Object.keys(SUBSTITUTE_NAMES) as SubstituteType[];

type WindType = 'windSpeedApparent' | 'windAngleApparent' | 'windSpeed' | 'windDirection';

/** The values of one wind sensor: if one of them stands for another one, that is no second failure */
export const WIND_TYPES: string[] = [
    'windSpeedApparent',
    'windAngleApparent',
    'windSpeed',
    'windDirection',
] satisfies WindType[];

/** What the bus delivers: the values of the settings and what is calculated or needed besides them */
type Signal = SubstituteType | 'twa' | 'pilotHeading' | 'depthOffset';

/** The states that tell that the bus delivers a value */
const SIGNALS: Record<string, Signal> = {
    'windData.windSpeedTrue': 'windSpeed',
    'windData.windDirectionTrue': 'windDirection',
    'windData.windAngleTrue': 'twa',
    'windData.windAngleApparent': 'windAngleApparent',
    'windData.windSpeedApparent': 'windSpeedApparent',
    'vesselHeading.headingTrue': 'heading',
    'seatalkPilotHeading.headingMagneticTrue': 'pilotHeading',
    'cogSogRapidUpdate.cogTrue': 'cog',
    'cogSogRapidUpdate.sog': 'sog',
    'directionData.cogTrue': 'cog',
    'directionData.sog': 'sog',
    'speed.speedWaterReferenced': 'stw',
    'waterDepth.waterDepthTrue': 'depth',
    'waterDepth.offset': 'depthOffset',
    'gnssPositionData.position': 'position',
    'positionRapidUpdate.position': 'position',
};

/** The states that tell what the bus delivers, without the namespace */
export const SIGNAL_IDS = Object.keys(SIGNALS);

/** A state that gets substitute values */
export interface SubstituteState {
    /** The PGN of its channel */
    pgn: number;
    name: string;
    role: string;
    unit?: string;
    type?: 'string';
}

/** The states that get substitute values, as the PGNs create them */
export const SUBSTITUTE_STATES: Record<string, SubstituteState> = {
    'windData.windSpeedTrue': { pgn: 130306, name: 'True Wind Speed', role: 'value.speed.wind', unit: 'kn' },
    'windData.windSpeedAverage': { pgn: 130306, name: 'Average Wind Speed', role: 'value.speed.wind', unit: 'kn' },
    'windData.windSpeedMax': { pgn: 130306, name: 'Maximal Wind Speed', role: 'value.speed.wind', unit: 'kn' },
    'windData.windDirectionTrue': {
        pgn: 130306,
        name: 'True Wind Direction',
        role: 'value.direction.wind',
        unit: '°',
    },
    'windData.windDirectionAverage': {
        pgn: 130306,
        name: 'Average Wind Direction',
        role: 'value.direction.wind',
        unit: '°',
    },
    'windData.windDirectionApparent': {
        pgn: 130306,
        name: 'Apparent Wind Direction',
        role: 'value.direction.wind',
        unit: '°',
    },
    'windData.windAngleTrue': {
        pgn: 130306,
        name: 'True Wind Angle (rel. to bow)',
        role: 'value.direction.wind',
        unit: '°',
    },
    'windData.windAngleApparent': {
        pgn: 130306,
        name: 'Apparent Wind Angle (rel. to bow)',
        role: 'value.direction.wind',
        unit: '°',
    },
    'windData.windSpeedApparent': { pgn: 130306, name: 'Apparent Wind Speed', role: 'value.speed.wind', unit: 'kn' },
    'vesselHeading.headingTrue': { pgn: 127250, name: 'Heading with correction', role: 'value.direction', unit: '°' },
    'cogSogRapidUpdate.cogTrue': { pgn: 129026, name: 'COG with correction', role: 'value.direction', unit: '°' },
    'cogSogRapidUpdate.sog': { pgn: 129026, name: 'SOG', role: 'value.speed.overground', unit: 'kn' },
    'speed.speedWaterReferenced': {
        pgn: 128259,
        name: 'Speed Water Referenced',
        role: 'value.speed.overwater',
        unit: 'kn',
    },
    'waterDepth.waterDepthTrue': {
        pgn: 128267,
        name: 'Corrected water depth (depth + offset)',
        role: 'value.depth',
        unit: 'm',
    },
    'waterDepth.depth': { pgn: 128267, name: 'Depth', role: 'value.depth', unit: 'm' },
    'gnssPositionData.latitude': { pgn: 129029, name: 'Latitude', role: 'value.gps.latitude', unit: '°' },
    'gnssPositionData.longitude': { pgn: 129029, name: 'Longitude', role: 'value.gps.longitude', unit: '°' },
    'gnssPositionData.position': { pgn: 129029, name: 'GPS Position', role: 'value.gps', type: 'string' },
};

/** Below this speed (kn) the course over ground says nothing about where the bow points */
const MIN_COURSE_SPEED = 1.5;

/** So old may the value of a source be, if the settings do not tell: a weather service (true wind) answers once an hour */
const MAX_AGE_WIND_MS = 120 * 60_000;
const MAX_AGE_MS = 5 * 60_000;

/** A source that was not updated for so long is reported, even if its value is not needed now */
const SILENT_MS = 24 * 3_600_000;

/** After such a pause without a value the sensor counts as failed, s */
const DEFAULT_TIMEOUT_S = 10;
const MIN_TIMEOUT_S = 3;

const KNOTS: Record<string, number> = { 'm/s': 1.9438444924574, 'km/h': 0.539956803456, mph: 0.868976241901, kn: 1 };

/**
 * The unit of a speed as one of `kn`, `m/s`, `km/h`, `mph`, `bft`; null if it is none
 *
 * @param unit `common.unit` or the unit of the settings
 */
export function speedUnit(unit: unknown): string | null {
    const text = typeof unit === 'string' ? unit.toLowerCase().replace(/[\s.]/g, '') : '';
    if (['kn', 'kt', 'kts', 'knot', 'knots', 'knoten', 'узл', 'уз'].includes(text)) {
        return 'kn';
    }
    if (['m/s', 'm/sec', 'mps', 'ms', 'м/с', '米/秒'].includes(text)) {
        return 'm/s';
    }
    if (['km/h', 'kmh', 'kph', 'км/ч', 'км/год', '公里/小时'].includes(text)) {
        return 'km/h';
    }
    if (['mph', 'mi/h', 'mp/h'].includes(text)) {
        return 'mph';
    }
    return ['bft', 'bf', 'beaufort'].includes(text) ? 'bft' : null;
}

/** Why a source gives no value */
export type SourceProblem = 'value' | 'unit' | 'old' | 'far';

/**
 * The value of a source in the unit of the NMEA states: kn, degrees, meters
 *
 * @param type what the source stands for
 * @param val the value of the state
 * @param unit its unit
 */
export function convertSource(type: SubstituteType, val: unknown, unit: unknown): number | LatLon | SourceProblem {
    if (type === 'position') {
        const pos = parseLatLon(val);
        const isPlace = pos && Math.abs(pos.lat) <= 90 && Math.abs(pos.lon) <= 180 && (pos.lat || pos.lon);
        return isPlace ? pos : 'value';
    }
    const isText = typeof val === 'string' && val.trim();
    const num = typeof val === 'number' ? val : isText ? Number(val.trim().replace(',', '.')) : NaN;
    if (!Number.isFinite(num)) {
        return 'value';
    }
    const unitText = typeof unit === 'string' ? unit.trim().toLowerCase() : '';
    if (type === 'windDirection' || type === 'windAngleApparent' || type === 'heading' || type === 'cog') {
        const deg = unitText === 'rad' ? (num * 180) / Math.PI : num;
        if (Math.abs(deg) > 360) {
            return 'value';
        }
        return type === 'windAngleApparent' ? signedDeg(deg) : normDeg(deg);
    }
    if (type === 'depth') {
        const factor =
            { cm: 0.01, mm: 0.001, ft: 0.3048, feet: 0.3048, fathom: 1.8288, fathoms: 1.8288 }[unitText] ?? 1;
        return isPlausibleDepth(num * factor) ? num * factor : 'value';
    }
    const known = speedUnit(unit);
    if (!known) {
        return 'unit';
    }
    // Beaufort: the middle of the force
    const knots = known === 'bft' ? 0.836 * Math.pow(num, 1.5) * KNOTS['m/s'] : num * KNOTS[known];
    return num >= 0 && knots <= 200 ? knots : 'value';
}

/** A source of the settings with its last value */
interface Source {
    type: SubstituteType;
    oid: string;
    maxAgeMs: number;
    /** The unit of the settings */
    unit: string;
    /** The unit of the state; null if it does not exist */
    stateUnit: string | null;
    state: { val: unknown; ts: number; q?: number } | null;
}

/** A value and where it comes from: null is the bus */
interface Found<T = number> {
    val: T;
    /** A state ID, or the value it is calculated from */
    source: string | null;
}

/** A value that the bus does not deliver now */
export interface Substitution {
    type: SubstituteType;
    /** ID of the state, or the value (`cog`, `heading` ...) it is calculated from; null if there is no substitute */
    source: string | null;
    /** The last value of the bus, or the start of the adapter, ms */
    since: number;
    /** The bus delivered it before */
    seen: boolean;
}

/** What `main.ts` has to write */
export interface Resolved {
    /** The values by state ID, null: unknown */
    states: Map<string, ioBroker.StateValue>;
    position: LatLon | null;
    failed: Substitution[];
}

/** The settings of the substitute values */
export interface SubstituteSettings {
    substitute?: SubstituteItem[];
    substituteTimeout?: number | string;
    /** The auxiliary position of the anchor alarm is also a substitute */
    auxPosition?: string;
}

/** Decides which values are replaced, and by what */
export class Substitutes {
    private readonly sources: Source[] = [];
    private readonly timeoutMs: number;
    private readonly bus = new Map<Signal, { val: number | LatLon; ts: number }>();
    /** The values that the bus delivered at some time, also before this start */
    private readonly known = new Set<Signal>();
    /** The states that hold a substitute, and when it was the last time needed, ms */
    private readonly written = new Map<string, number>();

    /**
     * @param settings the settings of the instance
     * @param namespace the namespace of the instance: a state that gets substitutes cannot be a source
     * @param startedAt since when the adapter waits for values, ms
     */
    constructor(
        settings: SubstituteSettings,
        private readonly namespace: string,
        private readonly startedAt: number = Date.now(),
    ) {
        const timeout = Number(settings.substituteTimeout) || DEFAULT_TIMEOUT_S;
        this.timeoutMs = Math.max(MIN_TIMEOUT_S, timeout) * 1000;
        const rows = Array.isArray(settings.substitute) ? [...settings.substitute] : [];
        if (settings.auxPosition) {
            rows.push({ type: 'position', oid: settings.auxPosition });
        }
        for (const row of rows) {
            const oid = typeof row?.oid === 'string' ? row.oid.trim() : '';
            if (!oid || !TYPES.includes(row.type) || this.isOwnTarget(oid)) {
                continue;
            }
            if (this.sources.some(source => source.type === row.type && source.oid === oid)) {
                continue;
            }
            const minutes = Number(row.maxAge);
            const isWind = row.type === 'windSpeed' || row.type === 'windDirection';
            this.sources.push({
                type: row.type,
                oid,
                maxAgeMs: minutes > 0 ? minutes * 60_000 : isWind ? MAX_AGE_WIND_MS : MAX_AGE_MS,
                unit: row.unit || '',
                stateUnit: null,
                state: null,
            });
        }
    }

    private isOwnTarget(oid: string): boolean {
        return oid.startsWith(`${this.namespace}.`) && !!SUBSTITUTE_STATES[oid.substring(this.namespace.length + 1)];
    }

    /** The states to subscribe to */
    get sourceIds(): string[] {
        return [...new Set(this.sources.map(source => source.oid))];
    }

    /**
     * The object of a source was read
     *
     * @param oid ID of the state
     * @param unit its `common.unit`, null if the state does not exist
     */
    setSource(oid: string, unit: string | null | undefined): void {
        for (const source of this.sources) {
            if (source.oid === oid) {
                source.stateUnit = unit ?? null;
            }
        }
    }

    /**
     * A source has a new value
     *
     * @param oid ID of the state
     * @param state its state
     */
    onSource(oid: string, state: { val: unknown; ts: number; q?: number } | null | undefined): void {
        for (const source of this.sources) {
            if (source.oid === oid) {
                source.state = state ? { val: state.val, ts: state.ts, q: state.q } : null;
            }
        }
    }

    /**
     * The state exists: the boat has this sensor
     *
     * @param id ID of the state without the namespace
     */
    setKnown(id: string): void {
        if (SIGNALS[id]) {
            this.known.add(SIGNALS[id]);
        }
    }

    /**
     * The bus delivered a value
     *
     * @param id ID of its state without the namespace
     * @param val the value of the state
     * @param now the current time, ms
     */
    onBus(id: string, val: unknown, now: number = Date.now()): void {
        this.written.delete(id);
        const signal = SIGNALS[id];
        if (!signal) {
            return;
        }
        const value = signal === 'position' ? parseLatLon(val) : typeof val === 'number' ? val : null;
        if (value !== null && (typeof value !== 'number' || Number.isFinite(value))) {
            this.bus.set(signal, { val: value, ts: now });
            this.known.add(signal);
        }
    }

    /** The value of the bus, null if it failed */
    private fromBus(signal: Signal, now: number): number | LatLon | null {
        const last = this.bus.get(signal);
        return last && now - last.ts < this.timeoutMs ? last.val : null;
    }

    /** The bus had the time to deliver this value and did not */
    private isFailed(signal: Signal, now: number): boolean {
        return now - (this.bus.get(signal)?.ts ?? this.startedAt) >= this.timeoutMs;
    }

    /** The value of a source, or why it has none */
    private read(source: Source, now: number): number | LatLon | SourceProblem {
        const { state } = source;
        // general problem or no connection
        if (!state || (state.q ?? 0) & 0x0f) {
            return 'value';
        }
        const value = convertSource(source.type, state.val, source.unit || source.stateUnit);
        return typeof value === 'string' || now - state.ts <= source.maxAgeMs ? value : 'old';
    }

    /** Measured, or from a source of the settings */
    private direct(type: SubstituteType, now: number): Found<number | LatLon> | null {
        const val = this.fromBus(type, now);
        if (val !== null) {
            return { val, source: null };
        }
        for (const source of this.sources) {
            const value = source.type === type ? this.read(source, now) : 'value';
            if (typeof value !== 'string') {
                return { val: value, source: source.oid };
            }
        }
        return null;
    }

    private directNumber(type: Exclude<SubstituteType, 'position'>, now: number): Found | null {
        return this.direct(type, now) as Found | null;
    }

    /** A value of the settings, else calculated from what is left. A boat that never had the sensor needs none */
    private find(type: Exclude<SubstituteType, 'position'>, now: number): Found | null {
        const found = this.directNumber(type, now);
        if (found || !this.known.has(type)) {
            return found;
        }
        const cog = this.directNumber('cog', now);
        const sog = this.directNumber('sog', now);
        const stw = this.directNumber('stw', now);
        if (type === 'heading') {
            const pilot = this.fromBus('pilotHeading', now) as number | null;
            if (pilot !== null) {
                return { val: pilot, source: 'pilotHeading' };
            }
            return cog && sog && sog.val >= MIN_COURSE_SPEED ? { val: cog.val, source: 'cog' } : null;
        }
        if (type === 'cog') {
            const heading = this.directNumber('heading', now);
            return heading && stw && stw.val >= MIN_COURSE_SPEED ? { val: heading.val, source: 'heading' } : null;
        }
        if (type === 'sog') {
            return stw && { val: stw.val, source: 'stw' };
        }
        return type === 'stw' ? sog && { val: sog.val, source: 'sog' } : null;
    }

    /**
     * What to write now
     *
     * @param now the current time, ms
     */
    resolve(now: number = Date.now()): Resolved {
        const states = new Map<string, ioBroker.StateValue>();
        const failed: Substitution[] = [];
        const round = (val: number, digits: number): number => Math.round(val * 10 ** digits) / 10 ** digits;
        const note = (type: SubstituteType, source: string | null): void => {
            failed.push({
                type,
                source,
                since: this.bus.get(type)?.ts ?? this.startedAt,
                seen: this.known.has(type),
            });
        };
        /** The value for the calculations; writes it if the bus does not deliver it */
        const write = (
            type: Exclude<SubstituteType, 'position'>,
            found: Found | null,
            digits: number,
            ids: string[],
        ): number | null => {
            if (this.isFailed(type, now) && (found || this.known.has(type))) {
                ids.forEach(id => states.set(id, found && round(found.val, digits)));
                note(type, found && found.source);
            }
            return found && found.val;
        };
        const use = (type: Exclude<SubstituteType, 'position'>, digits: number, ...ids: string[]): number | null =>
            write(type, this.find(type, now), digits, ids);

        const heading = use('heading', 1, 'vesselHeading.headingTrue');
        const cog = use('cog', 1, 'cogSogRapidUpdate.cogTrue');
        const sog = use('sog', 2, 'cogSogRapidUpdate.sog');
        const stw = use('stw', 2, 'speed.speedWaterReferenced');
        const depth = use('depth', 2, 'waterDepth.waterDepthTrue');
        if (states.has('waterDepth.waterDepthTrue')) {
            const offset = (this.bus.get('depthOffset')?.val as number | undefined) ?? 0;
            states.set('waterDepth.depth', depth === null ? null : round(Math.max(0, depth - offset), 2));
        }
        this.resolveWind({ heading, cog, sog, stw }, now, states, write, note);

        // the last known position is worth more than none: it stays, and its time tells its age
        const place = this.isFailed('position', now) ? this.direct('position', now) : null;
        const position = place && (place.val as LatLon);
        if (place && position) {
            states.set('gnssPositionData.latitude', position.lat);
            states.set('gnssPositionData.longitude', position.lon);
            states.set('gnssPositionData.position', `${position.lat};${position.lon}`);
            note('position', place.source);
        }
        this.clearOld(states, now);
        return { states, position, failed };
    }

    /**
     * A sensor is back, but it delivers its value in another state than the substitute was written to, e.g. the
     * position with PGN 129025: the old substitute must not stay.
     */
    private clearOld(states: Map<string, ioBroker.StateValue>, now: number): void {
        for (const [id, val] of states) {
            if (val === null) {
                this.written.delete(id);
            } else {
                this.written.set(id, now);
            }
        }
        for (const [id, ts] of this.written) {
            const isLastPosition = id.startsWith('gnssPositionData.') && this.isFailed('position', now);
            if (now - ts >= this.timeoutMs && !isLastPosition) {
                states.set(id, null);
                this.written.delete(id);
            }
        }
    }

    /**
     * The wind: a wind meter on board measures the apparent one, a weather service knows the true one, and the other is
     * calculated with the motion of the boat. What is measured on board comes first.
     */
    private resolveWind(
        boat: Record<'heading' | 'cog' | 'sog' | 'stw', number | null>,
        now: number,
        states: Map<string, ioBroker.StateValue>,
        write: (type: WindType, found: Found | null, digits: number, ids: string[]) => number | null,
        note: (type: WindType, source: string | null) => void,
    ): void {
        const { heading, cog, sog, stw } = boat;
        // through the water first, as for the measured wind
        const isWater = stw !== null && this.fromBus('stw', now) !== null;
        const speed = isWater ? stw : (sog ?? stw);
        const course = isWater ? heading : (cog ?? heading);

        const aws = this.directNumber('windSpeedApparent', now);
        const awa = this.directNumber('windAngleApparent', now);
        // without a heading everything is relative to the bow: only the compass directions are missing
        const measured =
            aws && awa && speed !== null
                ? computeTrueFromApparent(
                      awa.val,
                      aws.val,
                      speed,
                      heading === null ? 0 : (course ?? heading),
                      heading ?? 0,
                  )
                : null;
        const findTrue = (type: WindType, val: number | null | undefined, source: WindType): Found | null =>
            typeof val === 'number' && this.isFailed(type, now) ? { val, source } : this.directNumber(type, now);

        const tws = write('windSpeed', findTrue('windSpeed', measured?.tws, 'windSpeedApparent'), 2, [
            'windData.windSpeedTrue',
            'windData.windSpeedAverage',
            'windData.windSpeedMax',
        ]);
        const measuredTwd = heading === null ? null : measured?.twd;
        const twd = write('windDirection', findTrue('windDirection', measuredTwd, 'windAngleApparent'), 1, [
            'windData.windDirectionTrue',
            'windData.windDirectionAverage',
        ]);
        const calculated =
            tws === null || twd === null || heading === null || speed === null || course === null
                ? null
                : computeApparentFromTrue(twd, tws, speed, course, heading);

        const isKnown = twd !== null || this.known.has('windSpeed') || this.known.has('windSpeedApparent');
        const set = (id: string, val: number | null, digits: number): void => {
            if (val !== null || isKnown) {
                states.set(id, val === null ? null : Math.round(val * 10 ** digits) / 10 ** digits);
            }
        };
        /** Only with a source of its own: else the apparent wind is no value of the settings */
        const tell = (type: WindType, found: Found | null, source: WindType): void => {
            if (this.sources.some(item => item.type === type)) {
                note(type, found ? found.source : calculated && source);
            }
        };
        if (this.isFailed('twa', now)) {
            const angle = twd === null || heading === null ? measured?.twa : signedDeg(twd - heading);
            set('windData.windAngleTrue', angle ?? null, 1);
        }
        if (this.isFailed('windSpeedApparent', now)) {
            set('windData.windSpeedApparent', aws ? aws.val : calculated && calculated.aws, 2);
            tell('windSpeedApparent', aws, 'windSpeed');
        }
        if (this.isFailed('windAngleApparent', now)) {
            const angle = awa ? awa.val : calculated && calculated.awa;
            set('windData.windAngleApparent', angle, 1);
            set(
                'windData.windDirectionApparent',
                angle === null || heading === null ? null : normDeg(heading + angle),
                1,
            );
            tell('windAngleApparent', awa, 'windDirection');
        }
    }

    /**
     * The sources that could not help now: nobody notices it before the sensor fails
     *
     * @param now the current time, ms
     */
    getProblems(
        now: number = Date.now(),
    ): { type: SubstituteType; oid: string; problem: SourceProblem; value: unknown; unit: string }[] {
        const result = [];
        const place = this.fromBus('position', now) as LatLon | null;
        for (const source of this.sources) {
            const value = this.read(source, now);
            // a state that does not exist is reported by admin
            let problem = typeof value === 'string' && source.stateUnit !== null ? value : null;
            if (problem === 'old' && now - (source.state?.ts ?? 0) < Math.max(SILENT_MS, source.maxAgeMs)) {
                // a source may write only changes, e.g. a GPS in the harbor
                problem = null;
            }
            if (place && value !== null && typeof value === 'object' && !isNear(place, value)) {
                problem = 'far';
            }
            if (problem) {
                result.push({
                    type: source.type,
                    oid: source.oid,
                    problem,
                    value: source.state?.val ?? null,
                    unit: source.unit || source.stateUnit || '',
                });
            }
        }
        return result;
    }
}

/** Two positions of the same boat: within about a kilometer */
function isNear(a: LatLon, b: LatLon): boolean {
    const north = (a.lat - b.lat) * 111_195;
    const east = signedDeg(a.lon - b.lon) * 111_195 * Math.cos((a.lat * Math.PI) / 180);
    return Math.hypot(north, east) <= 1000;
}
