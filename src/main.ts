import { type AdapterOptions, Adapter, I18n, getAbsoluteInstanceDataDir } from '@iobroker/adapter-core';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { exec, type ExecException } from 'node:child_process';
import { find } from 'geo-tz';
import { FromPgn } from '@canboat/canboatjs';
import type { PGN } from '@canboat/ts-pgns';

import moment from 'moment';
// @ts-expect-error no types
import 'moment/locale/de';
// @ts-expect-error no types
import 'moment/locale/ru';
// @ts-expect-error no types
import 'moment/locale/it';
// @ts-expect-error no types
import 'moment/locale/fr';
// @ts-expect-error no types
import 'moment/locale/pl';
// @ts-expect-error no types
import 'moment/locale/pt';
// @ts-expect-error no types
import 'moment/locale/nl';
// @ts-expect-error no types
import 'moment/locale/es';
// @ts-expect-error no types
import 'moment/locale/uk';
// @ts-expect-error no types
import 'moment/locale/zh-cn';

import type { PGNType, NmeaConfig, PGNEntry, WritePgnData } from './types';

import META_DATA from './lib/metaData';
import SeaTalkAutoPilot from './lib/seaTalkAutoPilot';
import NavicoAutoPilot from './lib/navicoAutopilot';
import type AutoPilot from './lib/autoPilot';
import Fusion from './lib/fusion';
import NGT1 from './lib/ngt1';
import PicanM from './lib/picanM';
import YDWG from './lib/ydwg';
import OrcaCore, { findOrcaCores } from './lib/orcaCore';
import { Supplement } from './lib/supplement';
import type { GenericDriver } from './lib/genericDriver';
import { SignalKServer } from './lib/signalK';
import { AisForward } from './lib/aisForward';
import { Nmea0183Server } from './lib/nmea0183Server';
import { NoForeignLand } from './lib/noForeignLand';
import { warnIfUsedByOthers } from './lib/usedResources';
import { ENGINE_J1939_PGNS, processEngineJ1939 } from './lib/engineJ1939';
import { AddressClaim } from './lib/addressClaim';
import { AnchorAlarm } from './lib/anchorAlarm';
import { BusMonitor } from './lib/busMonitor';
import { AnchorTracker } from './lib/anchorTracker';
import { OwnShip, type OwnShipInfo } from './lib/ownShip';
import { healthFindings, isLiters, readHealthInput } from './lib/health';
import {
    Q_NO_SENSOR,
    Q_SUBSTITUTE,
    SIGNAL_IDS,
    SUBSTITUTE_STATES,
    Substitutes,
    type Substitution,
} from './lib/substitutes';
import { computeApparentFromTrue, computeTrueFromApparent, normDeg, signedDeg } from './lib/wind';
import { PGNS_WITHOUT_STATES, registerRaymarinePgns } from './lib/raymarinePgns';
import { dropImplausibleFields } from './lib/plausibility';
import { describeField, type FieldInfo } from './lib/fieldTypes';
import { answerStateUsages, StateUsageCache } from './lib/stateUsages';
import { checkPgnRequest, PgnRate } from './lib/pgnsFromAdapters';
import { decodeDsc, isDistressCall } from './lib/dsc';

const pgnPath = require.resolve('@canboat/ts-pgns').replace(/\\/g, '/').split('/');
pgnPath.pop();
pgnPath.pop();
pgnPath.push('canboat.json');
const PGNS: PGNType = JSON.parse(readFileSync(pgnPath.join('/'), 'utf8'));
// Proprietary Raymarine PGNs that canboat does not know: decode them in every driver's parser.
registerRaymarinePgns();

const WELL_KNOWN_AIS_GROUPS = [
    'aisClassAPositionReport',
    'aisClassAStaticAndVoyageRelatedData',
    'aisClassBPositionReport',
    'aisClassBStaticDataMsg24PartA',
    'aisClassBStaticDataMsg24PartB',
    'aisUtcAndDateReport',
];

const DEG = Math.PI / 180;
const MS_TO_KN = 1.9438444924574;

// Port/starboard single-letter abbreviations per language, used to render the Seatalk
// Pilot Wind Datum the way the Raymarine pilot head does (e.g. "130°P" / in German
// "130°B"). Port = wind from the left side (datum 180…360°), starboard = from the right
// (0…180°). Conventional nautical abbreviations; falls back to English P/S.
const WIND_SIDE_ABBR: Record<string, { port: string; starboard: string }> = {
    en: { port: 'P', starboard: 'S' }, // Port / Starboard
    de: { port: 'B', starboard: 'S' }, // Backbord / Steuerbord
    ru: { port: 'Л', starboard: 'П' }, // Левый борт / Правый борт
    uk: { port: 'Л', starboard: 'П' }, // Лівий борт / Правий борт
    pl: { port: 'L', starboard: 'P' }, // Lewa burta / Prawa burta
    nl: { port: 'B', starboard: 'S' }, // Bakboord / Stuurboord
    fr: { port: 'B', starboard: 'T' }, // Bâbord / Tribord
    it: { port: 'B', starboard: 'T' }, // Babordo / Tribordo
    pt: { port: 'B', starboard: 'E' }, // Bombordo / Estibordo
    es: { port: 'B', starboard: 'E' }, // Babor / Estribor
    'zh-cn': { port: '左', starboard: '右' }, // 左舷 / 右舷
};

// Render an absolute wind datum (radians, 0…2π) the way a Raymarine pilot head shows it:
// 0…180° → starboard, 180…360° → port, each shown as a (≤180)° value plus a
// language-dependent side letter. 0° (dead ahead) and 180° (dead astern) carry no side.
function formatWindDatum(rad: number, lang: string): string {
    const side = WIND_SIDE_ABBR[lang] || WIND_SIDE_ABBR.en;
    const deg = Math.round(normDeg((rad * 180) / Math.PI)) % 360;
    if (deg === 0) {
        return '0°';
    }
    if (deg === 180) {
        return '180°';
    }
    return deg < 180 ? `${deg}°${side.starboard}` : `${360 - deg}°${side.port}`;
}

export class NmeaAdapter extends Adapter {
    declare config: NmeaConfig;

    private createsChannelAndStates: Record<string, boolean> = {};

    private pgn2entry: Record<number, PGNEntry> = {};

    /** Type of the state by its ID, so that the definitions are searched only once */
    private fieldInfos: Record<string, FieldInfo> = {};

    private userId2Name: Record<string, { name: string; ts: number }> = {};

    /** The last written values; `q` is set if the value is a substitute */
    private values: Record<string, { val: ioBroker.StateValue; ts: number; q?: number }> = {};
    /** "PGN.field" of the fields whose values were no measurement, logged once */
    private implausibleNoted = new Set<string>();

    /** Knows if messages arrive; null until the driver starts */
    private bus: BusMonitor | null = null;

    private autoPilot: AutoPilot | null = null;

    private fusion: Fusion | null = null;

    /** The states of the DSC calls are there */
    private dscCreated = false;

    private simulationsValues: Record<string, number | null> = {};
    /** The foreign states the settings name, for `getStateUsages`; built once per language */
    private stateUsages: StateUsageCache | null = null;

    /** Lower-cased `common.unit` of each simulated source state, cached on first read. */
    private simulationsUnits: Record<string, string> = {};

    private aisGroups: string[] = [];

    private parser: FromPgn;

    private lastCleanNames = 0;

    private nmeaDriver: GenericDriver | null = null;

    /** An Orca Core beside the gateway, and what is taken from it */
    private orcaCore: OrcaCore | null = null;
    private supplement: Supplement | null = null;

    private signalKServer: SignalKServer | null = null;
    private aisForward: AisForward | null = null;
    private nmea0183: Nmea0183Server | null = null;

    private noForeignLand: NoForeignLand | null = null;

    private addressClaim: AddressClaim | null = null;

    /** Separate Address Claim that announces the simulate source as a Fluid Level sensor. */
    private simulateAddressClaim: AddressClaim | null = null;

    private anchorAlarm: AnchorAlarm | null = null;

    private anchorTracker: AnchorTracker | null = null;

    /** The own boat, which is no AIS target */
    private ownShip = new OwnShip({});

    /** What was published about the own boat, and the MMSI whose AIS objects are deleted */
    private ownShipInfo?: OwnShipInfo;

    /** Replaces the values that the bus does not deliver; null if switched off */
    private substitutes: Substitutes | null = null;

    private substituteInterval: ioBroker.Interval | undefined | null = null;

    private isSubstituting = false;

    private readonly ownAisRemoved = new Set<string>();

    /** The states that exist only because of substitute values, until the bus delivers them */
    private substituteStates = new Set<string>();

    /** The failed values as last published */
    private substitutions: Substitution[] = [];
    /** the PGNs other adapters wrote in the last second */
    private readonly pgnRate = new PgnRate();

    /** When the failure of a value was logged, ms: a loose contact must not fill the log */
    private substituteLogged: Record<string, number> = {};

    /** The failures in the log whose end is not logged yet */
    private readonly substituteOpen = new Set<string>();

    private windSpeeds: { tws: number; ts: number }[] | null = null;

    private windDirs: { twd: number; ts: number }[] | null = null;

    private trueWindSpeedError = 0;

    private trueWindAngleError = 0;

    private currentTimeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone;

    private pressureHistory: Record<string, { val: number; ts: number }[]> = {};

    private pressureAlerts: Record<string, string> = {};

    private lang: ioBroker.Languages = 'en';

    // Per-(pgn,src) fingerprint of the last logged autopilot status frame so the chatty
    // status PGNs (65345/65359/65360/65379) only emit a log line when something actually
    // changes. Command frames (126208/126720) bypass this and are always logged.
    private autoPilotBusLastSeen: Map<string, string> = new Map();

    constructor(options: Partial<AdapterOptions> = {}) {
        super({
            ...options,
            name: 'nmea',
        });

        this.on('ready', this.onReady.bind(this));
        this.on('stateChange', this.onStateChange.bind(this));
        this.on('message', this.onMessage.bind(this));
        this.on('unload', this.onUnload.bind(this));

        this.parser = new FromPgn({ includeRawData: true });
        // Swallow canboatjs 'error' events so an unparsable frame does not surface as Node's
        // ERR_UNHANDLED_ERROR. The test-playback caller reports the failed line itself.
        this.parser.on('error', () => {});

        this.config = {
            serialPort: 'COM3',
            ydwgProtocol: 'tcp',
            ydwgIp: '127.0.0.1',
            ydwgPort: 1457,
            type: 'ngt1',
            canPort: 'can0',
            orcaIp: '',
            orcaEnabled: false,
            updateAtLeastEveryMs: 60000,
            magneticVariation: 'magneticVariation.variation',
            simulationEnabled: false,
            combinedEnvironment: false,
            simulate: [],
            simulateAddress: 204,
            approximateMs: 10000,
            applyGpsTimeZoneToSystem: false,
            boatName: '',
            ownMmsi: '',
            ownCallSign: '',
            boatType: '',
            boatHull: '',
            boatLength: 0,
            boatBeam: 0,
            boatDraft: 0,
            substituteEnabled: false,
            substituteTimeout: 10,
            substitute: [],
            deleteAisAfter: 3600,
            pressureAlertDiff: 4,
            pressureAlertMinutes: 240,
            signalKEnabled: false,
            signalKPort: 3000,
            signalKBidirectional: true,
            announceDevice: false,
            announceSrc: 7,
            announceUniqueNumber: 12345,
            announceManufacturerCode: 2046,
            announceProductCode: 0xc001,
            announceModelId: 'ioBroker.nmea',
            announceRaymarineDeviceId: 0x03,
        };
    }

    sendCombinedEnvironment(): void {
        const obj = {
            dst: 255,
            prio: 2,
            pgn: 130311,
            fields: {
                sid: 0,
                temperatureSource: 'Outside Temperature',
                temperature: 0,
                atmosphericPressure: 0,
                humidity: 50,
                humiditySource: 'Outside',
            },
            src: this.config.simulateAddress || 204,
        };

        for (let s = 0; s < this.config.simulate.length; s++) {
            const sim = this.config.simulate[s];
            if (sim.type === 'temperature') {
                if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                    obj.fields.temperature = (this.simulationsValues[sim.oid] as number) + 273.15;
                    obj.fields.temperatureSource = sim.subType || 'Outside Temperature';
                }
            } else if (sim.type === 'humidity') {
                if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                    obj.fields.humidity = this.simulationsValues[sim.oid] as number;
                    obj.fields.humiditySource = sim.subType || 'Outside';
                }
            } else if (sim.type === 'pressure' && sim.subType === 'Atmospheric') {
                if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                    // ioBroker state is in hPa/mbar; N2K PGN 130311 expects Pa.
                    obj.fields.atmosphericPressure = Math.round((this.simulationsValues[sim.oid] as number) * 100);
                }
            }
        }

        console.log(`send combined${JSON.stringify(obj)}`);

        this.nmeaDriver?.write(obj);
    }

    sendTemperature(temperature: number, subType: string, instance = 0): void {
        // Convert °C → K. canboatjs encodes the temperature fields at sub-K resolution, so keep decimals.
        const kelvin = temperature + 273.15;
        const src = this.config.simulateAddress || 204;
        const source = subType || 'Outside Temperature';

        // PGN 130312 (Temperature) — the legacy message, kept for older displays.
        this.nmeaDriver?.write({
            dst: 255,
            prio: 2,
            pgn: 130312,
            fields: {
                sid: 0,
                instance,
                source,
                actualTemperature: kelvin,
                setTemperature: 0,
                reserved: 0,
            },
            src,
        });

        // PGN 130316 (Temperature, Extended Range) — the current message. Modern plotters (incl.
        // Raymarine LightHouse) display temperature from 130316 and ignore the deprecated 130312,
        // which is why temperature stayed hidden while humidity (130313) and pressure (130314) showed.
        this.nmeaDriver?.write({
            dst: 255,
            prio: 2,
            pgn: 130316,
            fields: {
                sid: 0,
                instance,
                source,
                temperature: kelvin,
                setTemperature: 0,
            },
            src,
        });
    }

    sendHumidity(humidity = 97, subType: string, instance = 0): void {
        const obj = {
            dst: 255,
            prio: 2,
            pgn: 130313,
            fields: {
                sid: 0,
                instance,
                source: subType || 'Outside',
                actualHumidity: Math.round(humidity),
                setHumidity: 0,
                reserved: 0,
            },
            src: this.config.simulateAddress || 204,
        };
        this.nmeaDriver?.write(obj);
    }

    sendPressure(pressure = 0, subType: string, instance = 0): void {
        const obj = {
            dst: 255,
            prio: 2,
            pgn: 130314,
            fields: {
                sid: 0,
                instance,
                source: subType || 'Atmospheric',
                // ioBroker state is in hPa/mbar; N2K PGN 130314 expects Pa.
                pressure: Math.round(pressure * 100),
                reserved: 0,
            },
            src: this.config.simulateAddress || 204,
        };
        this.nmeaDriver?.write(obj);
    }

    /**
     * Emit PGN 127505 (Fluid Level). Called once per configured tank row on each simulate tick.
     * - `level` is the percentage read from the ioBroker state (-131.068 .. +131.056 is the raw
     *   encodable range; practical sources produce 0..100).
     * - `subType` is the TANK_TYPE enum name (Fuel / Water / Gray water / Live well / Oil / Black water).
     * - `instance` is the NMEA bus instance — up to 14 tanks per type can coexist on the network.
     * - `capacity` is the nominal total volume in liters. Set to 0 to let plotters ignore it.
     */
    sendTank(level: number, subType: string, instance = 0, capacity = 0): void {
        const obj = {
            dst: 255,
            prio: 6,
            pgn: 127505,
            fields: {
                // sid is required by WritePgnData; PGN 127505 has no sid field, canboat ignores extras.
                sid: 0,
                instance: Math.max(0, Math.min(13, Math.round(instance))),
                type: subType || 'Fuel',
                level: Math.max(-131, Math.min(131, level)),
                capacity: Math.max(0, capacity),
                reserved: 0,
            },
            src: this.config.simulateAddress || 204,
        };
        this.nmeaDriver?.write(obj);
    }

    async sendEnvironment(): Promise<void> {
        if (this.config.simulate) {
            let anyData = false;
            for (let s = 0; s < this.config.simulate.length; s++) {
                const sim = this.config.simulate[s];
                if (!sim?.oid) {
                    continue;
                }
                if (this.simulationsValues[sim.oid] === undefined) {
                    await this.subscribeForeignStatesAsync(sim.oid);
                    const state = await this.getForeignStateAsync(sim.oid);
                    if (state) {
                        this.simulationsValues[sim.oid] = state.val as number;
                    } else {
                        this.simulationsValues[sim.oid] = null;
                    }
                    // Cache the unit so tank values delivered in liters can be converted to % (PGN 127505).
                    const obj = await this.getForeignObjectAsync(sim.oid);
                    this.simulationsUnits[sim.oid] = (obj?.common?.unit || '').trim().toLowerCase();
                }

                this.log.debug(`Simulate [${sim.type}] ${sim.oid} = ${this.simulationsValues[sim.oid]}`);

                // Tanks use PGN 127505 (one packet per tank) regardless of the combined-environment
                // setting — they can't share a frame with temperature/humidity/pressure.
                if (sim.type === 'tank') {
                    if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                        let level = this.simulationsValues[sim.oid] as number;
                        // PGN 127505 expects the level in % (0..100). If the source state is in liters,
                        // convert it to a percentage via the configured capacity.
                        const unit = this.simulationsUnits[sim.oid];
                        if (isLiters(unit)) {
                            if (sim.capacity && sim.capacity > 0) {
                                level = (level / sim.capacity) * 100;
                            } else {
                                this.log.warn(
                                    `Tank ${sim.oid}: source unit is "${unit}" but capacity is 0 — cannot convert liters to %`,
                                );
                            }
                        }
                        this.sendTank(level, sim.subType, sim.instance, sim.capacity);
                    }
                } else if (!this.config.combinedEnvironment) {
                    // Instance identifies the sensor on the bus. Use the value configured per row;
                    // if none is set (older config), fall back to a position-based unique instance so
                    // two sensors of the same type don't collide (same effect seen with tanks).
                    const instance =
                        typeof sim.instance === 'number'
                            ? sim.instance
                            : this.config.simulate.slice(0, s).filter(x => x.type === sim.type).length;
                    if (sim.type === 'temperature') {
                        if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                            this.sendTemperature(this.simulationsValues[sim.oid] as number, sim.subType, instance);
                        }
                    } else if (sim.type === 'humidity') {
                        if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                            this.sendHumidity(this.simulationsValues[sim.oid] as number, sim.subType, instance);
                        }
                    } else if (sim.type === 'pressure') {
                        if (this.simulationsValues[sim.oid] !== null && this.simulationsValues[sim.oid] !== undefined) {
                            this.sendPressure(this.simulationsValues[sim.oid] as number, sim.subType, instance);
                        }
                    }
                } else if (sim.type) {
                    anyData = true;
                }
            }
            if (anyData) {
                this.sendCombinedEnvironment();
            }
        }
    }

    async writeState(id: string, val: ioBroker.StateValue, states?: Record<string, string>, q = 0): Promise<void> {
        if (val !== undefined) {
            if (!q) {
                this.onMeasured(id, val);
            }
            if (
                !this.values[id] ||
                val !== this.values[id].val ||
                q !== (this.values[id].q ?? 0) ||
                !this.config.updateAtLeastEveryMs ||
                Date.now() - this.values[id].ts >= this.config.updateAtLeastEveryMs
            ) {
                this.values[id] = { val, ts: Date.now(), q };
                if (q) {
                    await this.setState(id, { val, ack: true, q: q as ioBroker.State['q'] });
                } else if (states && val !== null && val !== undefined) {
                    if (states[val.toString()] !== undefined) {
                        await this.setState(id, states[val.toString()], true);
                    } else {
                        await this.setState(id, val.toString(), true);
                    }
                } else {
                    await this.setState(id, val, true);
                }
            }
        }
    }

    async processWindEvent(data: PGN): Promise<void> {
        const fields: Record<string, any> = data.fields;
        const windAngleDeg = (fields.windAngle * 180) / Math.PI;
        const windSpeedKn = fields.windSpeed * MS_TO_KN;
        const reference: string = typeof fields.reference === 'string' ? fields.reference : '';
        const num = (id: string): number | undefined => {
            const val = this.values[id]?.val;
            return typeof val === 'number' ? val : undefined;
        };

        const magVariation = num(this.config.magneticVariation || 'magneticVariation.variation');

        // Resolve vessel heading (compass, true). Prefer a true-heading source, then magnetic + variation,
        // then COG as a last-resort approximation (ignores leeway/current).
        let heading = num('vesselHeading.headingTrue') ?? num('seatalkPilotHeading.headingMagneticTrue');
        if (heading === undefined && magVariation !== undefined) {
            const magnetic = num('vesselHeading.headingMagnetic');
            heading = magnetic === undefined ? undefined : normDeg(magnetic + magVariation);
        }
        heading ??= num('cogSogRapidUpdate.cogTrue') ?? num('directionData.cogTrue');

        if (heading === undefined && this.trueWindAngleError < 50 && ++this.trueWindAngleError === 50) {
            this.log.warn('Could not find vessel heading for true-wind calculation');
        }
        // without a heading everything is relative to the bow: only the compass directions are missing
        const bow = heading ?? 0;

        // Resolve boat motion: prefer STW (water-referenced TW) with heading, fall back to SOG+COG.
        let motionSpeed: number | undefined;
        let motionCourse = bow;
        const stw = num('speed.speedWaterReferenced');
        const sogChannel = ['cogSogRapidUpdate', 'directionData'].find(channel => num(`${channel}.sog`) !== undefined);
        if (stw !== undefined && (!sogChannel || !this.values['speed.speedWaterReferenced'].q)) {
            motionSpeed = stw;
        } else if (sogChannel) {
            motionSpeed = num(`${sogChannel}.sog`);
            motionCourse = heading === undefined ? bow : (num(`${sogChannel}.cogTrue`) ?? bow);
        }

        if (motionSpeed === undefined && this.trueWindSpeedError < 50 && ++this.trueWindSpeedError === 50) {
            this.log.warn('Could not find boat speed for true-wind calculation');
        }

        // Derive the set {AWA, AWS, AWD, TWA, TWS, TWD} from whatever the PGN provides.
        const wind: { twa?: number; tws?: number; twd?: number; awa?: number; aws?: number; awd?: number } = {};

        if (reference.includes('Apparent')) {
            wind.awa = signedDeg(windAngleDeg);
            wind.aws = windSpeedKn;
            wind.awd = normDeg(bow + wind.awa);
            if (motionSpeed !== undefined) {
                Object.assign(wind, computeTrueFromApparent(wind.awa, wind.aws, motionSpeed, motionCourse, bow));
            }
        } else if (reference.includes('True (boat')) {
            wind.twa = signedDeg(windAngleDeg);
            wind.tws = windSpeedKn;
            wind.twd = normDeg(bow + wind.twa);
            if (motionSpeed !== undefined) {
                Object.assign(wind, computeApparentFromTrue(wind.twd, wind.tws, motionSpeed, motionCourse, bow));
            }
        } else if (reference.includes('True')) {
            // True, referenced to North — windAngle is a compass bearing.
            const twd = reference.includes('Magnetic')
                ? normDeg(windAngleDeg + (magVariation ?? 0))
                : normDeg(windAngleDeg);
            wind.tws = windSpeedKn;
            if (heading === undefined) {
                await this.writeWind(this.pgn2entry[data.pgn].Id, { tws: wind.tws, twd });
                return;
            }
            wind.twd = twd;
            wind.twa = signedDeg(twd - heading);
            if (motionSpeed !== undefined) {
                Object.assign(wind, computeApparentFromTrue(twd, wind.tws, motionSpeed, motionCourse, heading));
            }
        } else {
            this.log.debug(`Unknown wind Reference: ${reference}`);
            return;
        }
        if (heading === undefined) {
            delete wind.twd;
            delete wind.awd;
        }
        await this.writeWind(this.pgn2entry[data.pgn].Id, wind);
    }

    /** Writes the measured wind as far as it is known, and its average and maximum over `approximateMs` */
    private async writeWind(
        channelId: string,
        wind: { twa?: number; tws?: number; twd?: number; awa?: number; aws?: number; awd?: number },
    ): Promise<void> {
        const write = async (
            name: string,
            title: string,
            val: number | undefined,
            digits: number,
            isSpeed = false,
        ): Promise<void> => {
            if (val !== undefined) {
                const id = `${channelId}.${name}`;
                await this.ensureWindState(
                    id,
                    title,
                    isSpeed ? 'kn' : '°',
                    isSpeed ? 'value.speed.wind' : 'value.direction.wind',
                );
                await this.writeState(id, Math.round(val * 10 ** digits) / 10 ** digits);
            }
        };
        await write('windDirectionTrue', 'True Wind Direction', wind.twd, 1);
        await write('windSpeedTrue', 'True Wind Speed', wind.tws, 2, true);
        await write('windDirectionApparent', 'Apparent Wind Direction', wind.awd, 1);
        await write('windSpeedApparent', 'Apparent Wind Speed', wind.aws, 2, true);
        await write('windAngleTrue', 'True Wind Angle (rel. to bow)', wind.twa, 1);
        await write('windAngleApparent', 'Apparent Wind Angle (rel. to bow)', wind.awa, 1);

        // Rolling window for averages / max over `approximateMs`.
        const now = Date.now();
        if (wind.twd !== undefined) {
            this.windDirs ||= [];
            this.windDirs.push({ twd: wind.twd, ts: now });
            this.windDirs = this.windDirs.filter(w => now - w.ts < this.config.approximateMs);
            // Circular mean for direction — arithmetic mean wraps badly near 0°/360°.
            let sumSin = 0;
            let sumCos = 0;
            for (const w of this.windDirs) {
                sumSin += Math.sin(w.twd * DEG);
                sumCos += Math.cos(w.twd * DEG);
            }
            const average = normDeg((Math.atan2(sumSin, sumCos) * 180) / Math.PI);
            await write('windDirectionAverage', 'Average Wind Direction', average, 1);
        }
        if (wind.tws !== undefined) {
            this.windSpeeds ||= [];
            this.windSpeeds.push({ tws: wind.tws, ts: now });
            this.windSpeeds = this.windSpeeds.filter(w => now - w.ts < this.config.approximateMs);
            const sum = this.windSpeeds.reduce((total, w) => total + w.tws, 0);
            await write('windSpeedAverage', 'Average Wind Speed', sum / this.windSpeeds.length, 2, true);
            await write('windSpeedMax', 'Maximal Wind Speed', Math.max(...this.windSpeeds.map(w => w.tws)), 2, true);
        }
    }

    /** The bus delivered a value: it needs no substitute */
    private onMeasured(id: string, val: ioBroker.StateValue): void {
        this.substitutes?.onBus(id, val);
        if (val !== null && this.substituteStates.delete(id)) {
            this.extendObject(id, { native: { substitute: false } }).catch(e =>
                this.log.warn(`Cannot update ${id}: ${e}`),
            );
        }
    }

    /** Starts to replace the values that the bus does not deliver, with the sources of the settings */
    private async startSubstitutes(): Promise<void> {
        if (!this.config.substituteEnabled) {
            if (await this.getObjectAsync('substitute.active')) {
                await this.setState('substitute.active', false, true);
                await this.setState('substitute.values', '[]', true);
            }
            return;
        }
        await this.setObjectNotExistsAsync('substitute', {
            type: 'channel',
            common: { name: I18n.getTranslatedObject('Substitute values') },
            native: {},
        });
        await this.setObjectNotExistsAsync('substitute.active', {
            type: 'state',
            common: {
                name: I18n.getTranslatedObject('Substitute values are used'),
                type: 'boolean',
                role: 'indicator',
                read: true,
                write: false,
                def: false,
            },
            native: {},
        });
        await this.setObjectNotExistsAsync('substitute.values', {
            type: 'state',
            common: {
                name: I18n.getTranslatedObject('Values that the bus does not deliver'),
                type: 'string',
                role: 'json',
                read: true,
                write: false,
                def: '[]',
            },
            native: {},
        });

        const substitutes = new Substitutes(this.config, this.namespace);
        for (const id of new Set([...SIGNAL_IDS, ...Object.keys(SUBSTITUTE_STATES)])) {
            const obj = await this.getObjectAsync(id);
            if (obj?.native?.substitute) {
                this.substituteStates.add(id);
            } else if (obj) {
                substitutes.setKnown(id);
            }
        }
        for (const oid of substitutes.sourceIds) {
            try {
                const obj = await this.getForeignObjectAsync(oid);
                if (!obj) {
                    this.log.warn(`The source ${oid} of the substitute values does not exist`);
                }
                substitutes.setSource(oid, obj && ((obj.common as ioBroker.StateCommon)?.unit ?? ''));
                await this.subscribeForeignStatesAsync(oid);
                substitutes.onSource(oid, await this.getForeignStateAsync(oid));
            } catch (e) {
                this.log.warn(`Cannot read the source ${oid} of the substitute values: ${(e as Error).message}`);
            }
        }
        this.substitutes = substitutes;
        this.substituteInterval = this.setInterval(() => void this.updateSubstitutes(), 1000);
    }

    /** Writes the substitutes of the values that the bus does not deliver now */
    private async updateSubstitutes(): Promise<void> {
        if (!this.substitutes || this.isSubstituting) {
            return;
        }
        this.isSubstituting = true;
        try {
            const { states, position, failed } = this.substitutes.resolve();
            for (const [id, val] of states) {
                await this.writeSubstitute(id, val);
            }
            // the apps get them too, as if the bus delivered them
            this.nmea0183?.onSubstitutes(states, position);
            if (position) {
                // the anchor alarm must not wait for a GPS that is dead
                this.anchorAlarm?.onPosition(position.lat, position.lon);
                this.anchorTracker?.onNmeaPosition(position.lat, position.lon);
                this.noForeignLand?.onPosition(position.lat, position.lon);
            }
            await this.publishSubstitutions(failed);
        } catch (e) {
            this.log.warn(`Cannot write the substitute values: ${(e as Error).message}`);
        } finally {
            this.isSubstituting = false;
        }
    }

    private async writeSubstitute(id: string, val: ioBroker.StateValue): Promise<void> {
        if (val === null) {
            // an old value would look like a measured one
            if (this.values[id]?.val === null) {
                return;
            }
            if (!this.values[id] && !(await this.getObjectAsync(id))) {
                this.values[id] = { val: null, ts: Date.now() };
                return;
            }
            await this.writeState(id, null, undefined, Q_NO_SENSOR);
            return;
        }
        if (!this.values[id]?.val && !(await this.getObjectAsync(id))) {
            // the gateway never delivered this value
            const { pgn, name, role, unit, type } = SUBSTITUTE_STATES[id];
            await this.createNmeaChannel(pgn);
            await this.setObjectNotExistsAsync(id, {
                type: 'state',
                common: { name, role, type: type ?? 'number', unit, read: true, write: false },
                native: { substitute: true },
            });
            this.substituteStates.add(id);
        }
        await this.writeState(id, val, undefined, Q_SUBSTITUTE);
    }

    /** Tells which values the bus does not deliver, in the states and in the log */
    private async publishSubstitutions(failed: Substitution[]): Promise<void> {
        const before = this.substitutions;
        const isSame = (a: Substitution, b: Substitution): boolean => a.type === b.type && a.source === b.source;
        const started = failed.filter(item => !before.some(old => isSame(old, item)));
        const ended = before.filter(item => !failed.some(({ type }) => type === item.type));
        const isFirst = !before.length && !this.values['substitute.values'];
        if (!started.length && !ended.length && !isFirst) {
            return;
        }
        this.substitutions = failed;
        this.values['substitute.values'] = { val: null, ts: Date.now() };
        await this.setState('substitute.active', !!failed.filter(({ source }) => source).length, true);
        await this.setState(
            'substitute.values',
            JSON.stringify(failed.map(({ type, source, since }) => ({ value: type, source, since }))),
            true,
        );

        const now = Date.now();
        // a failure after the start is news, also if the value was missing during the start
        const getKey = ({ type, seen, source }: Substitution): string => `${type} ${seen} ${!!source}`;
        // an echo sounder in the harbor loses the bottom all the time: without a substitute once is enough
        const isNew = started.some(item => {
            const last = this.substituteLogged[getKey(item)];
            return last === undefined || (!!item.source && now - last >= 600_000);
        });
        if (started.length) {
            const list = started.map(({ type, source }) => `${type}: ${source ? `using ${source}` : 'no substitute'}`);
            const isWarning = started.some(({ source, seen }) => source && seen);
            const text = `Values that the bus does not deliver: ${list.join(', ')}`;
            this.log[isNew ? (isWarning ? 'warn' : 'info') : 'debug'](text);
            if (isNew) {
                started.forEach(item => {
                    this.substituteLogged[getKey(item)] = now;
                    this.substituteOpen.add(item.type);
                });
            }
        }
        if (ended.length) {
            const isLogged = ended.filter(({ type }) => this.substituteOpen.delete(type)).length > 0;
            this.log[isLogged ? 'info' : 'debug'](
                `The bus delivers again: ${ended.map(({ type }) => type).join(', ')}`,
            );
        }
    }

    private async ensureWindState(id: string, name: string, unit: string, role: string): Promise<void> {
        if (this.createsChannelAndStates[id]) {
            return;
        }
        this.createsChannelAndStates[id] = true;
        await this.updateObject({
            _id: id,
            common: {
                name,
                type: 'number',
                unit,
                role,
                read: true,
                write: false,
            },
            type: 'state',
            native: {},
        });
    }

    async processPositionEvent(data: PGN): Promise<void> {
        const id = `${this.pgn2entry[data.pgn].Id}.position`;
        const fields: Record<string, any> = data.fields;
        const val = `${fields.latitude};${fields.longitude}`;
        if (!this.createsChannelAndStates[id]) {
            this.createsChannelAndStates[id] = true;
            const positionObject: ioBroker.StateObject = {
                _id: id,
                common: {
                    name: 'GPS Position',
                    type: 'string',
                    role: 'value.gps',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            await this.setObjectNotExistsAsync(id, positionObject);
        }
        if (fields.time) {
            // detect time zone
            const timeZone = find(fields.latitude, fields.longitude); // ['America/Los_Angeles']
            if (timeZone?.[0]) {
                const timeZoneID = `${this.pgn2entry[data.pgn].Id}.timeZone`;
                if (!this.createsChannelAndStates[timeZoneID]) {
                    this.createsChannelAndStates[timeZoneID] = true;
                    const timeZoneObject: ioBroker.StateObject = {
                        _id: timeZoneID,
                        common: {
                            name: 'Current Time Zone',
                            type: 'string',
                            role: 'value',
                            read: true,
                            write: false,
                        },
                        type: 'state',
                        native: {},
                    };
                    await this.setObjectNotExistsAsync(timeZoneID, timeZoneObject);
                }

                if (this.currentTimeZone !== timeZone[0]) {
                    this.currentTimeZone = timeZone[0];
                    await this.setState(timeZoneID, this.currentTimeZone, true);
                    this.setSystemTimeZone(timeZone[0]);
                }
            }
        }

        await this.writeState(id, val);

        // Feed the anchor-alarm watcher with every fresh fix. The watcher itself decides whether
        // to use this stream or an external aux-position state (see AnchorAlarm.onNmeaPosition).
        if (typeof fields.latitude === 'number' && typeof fields.longitude === 'number') {
            this.anchorAlarm?.onNmeaPosition(fields.latitude, fields.longitude);
            this.anchorTracker?.onNmeaPosition(fields.latitude, fields.longitude);
            this.noForeignLand?.onPosition(fields.latitude, fields.longitude);
        }
    }

    /**
     * Fields of a PGN carried values that are no measurement (see `lib/plausibility.ts`): their states become null,
     * unknown, instead of keeping the last value - for the depth also `waterDepthTrue`. Logged once per field.
     *
     * @param pgn number of the PGN
     * @param names the fields
     */
    async onImplausibleFields(pgn: number, names: string[]): Promise<void> {
        const channelId = this.pgn2entry[pgn]?.Id;
        if (!channelId) {
            return;
        }
        for (const name of names) {
            const ids = [`${channelId}.${name}`];
            if (pgn === 128267 && name === 'depth') {
                ids.push(`${channelId}.waterDepthTrue`);
            }
            for (const id of ids) {
                // null already, or a substitute stands there
                if (this.values[id]?.val === null || this.values[id]?.q) {
                    continue;
                }
                if (this.values[id] || (await this.getObjectAsync(id))) {
                    await this.writeState(id, null);
                } else {
                    // no state yet: nothing to clear, and no need to look again
                    this.values[id] = { val: null, ts: Date.now() };
                }
            }
            const key = `${pgn}.${name}`;
            if (!this.implausibleNoted.has(key)) {
                this.implausibleNoted.add(key);
                this.log.info(
                    `PGN ${pgn}: the value of "${name}" is no measurement (e.g. an echo sounder that finds no bottom), the state is set to null`,
                );
            }
        }
    }

    /**
     * PGN 128267 (Water Depth) carries `depth` (transducer reading) and `offset` (transducer-to-
     * waterline/keel correction). Publishes the corrected value as `waterDepth.waterDepthTrue`
     * so downstream consumers don't have to recompute it. The clamp at 0 is for the keel-offset
     * case (negative offset + shallow water can mathematically go below zero).
     */
    async processDepthEvent(data: PGN): Promise<void> {
        const channelId = this.pgn2entry[data.pgn]?.Id;
        if (!channelId) {
            return;
        }
        const fields: Record<string, any> = data.fields;
        const depth = Number(fields.depth);
        if (!isFinite(depth)) {
            return;
        }
        const offset = Number(fields.offset);
        const corrected = Math.max(0, depth + (isFinite(offset) ? offset : 0));
        const id = `${channelId}.waterDepthTrue`;
        if (!this.createsChannelAndStates[id]) {
            this.createsChannelAndStates[id] = true;
            const stateObject: ioBroker.StateObject = {
                _id: id,
                common: {
                    name: 'Corrected water depth (depth + offset)',
                    type: 'number',
                    role: 'value.depth',
                    unit: 'm',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            await this.setObjectNotExistsAsync(id, stateObject);
        }
        await this.writeState(id, corrected);

        // Anchor tracker uses the corrected depth (not the raw transducer value) to decide
        // when the chain length matches the water depth (anchor on bottom).
        this.anchorTracker?.onNmeaDepth(corrected);
    }

    setSystemTimeZone(zone: string): void {
        if (zone !== Intl.DateTimeFormat().resolvedOptions().timeZone && this.config.applyGpsTimeZoneToSystem) {
            if (process.platform === 'linux') {
                exec(`timedatectl set-timezone ${zone}`, (error, stdout, stderr) => {
                    if (error || stderr) {
                        if (error) {
                            this.log.error(`timedatectl set-timezone ${zone} error: ${error.toString()}`);
                        }
                        if (stderr) {
                            this.log.error(`timedatectl set-timezone ${zone} error: ${stderr}`);
                        }
                    } else {
                        this.log.info(`Time Zone changed to ${zone}`);
                    }
                });
            } else {
                this.log.warn('Detected new time zone via GPS, but ioBroker cannot change it on this system');
            }
        }
    }

    async processMagneticVariation(data: PGN, withReference: string[]): Promise<void> {
        for (let r = 0; r < withReference.length; r++) {
            const name = withReference[r];
            const pgnObj = this.pgn2entry[data.pgn];
            const field = pgnObj?.Fields.find(f => f.Id === name);
            if (!field) {
                continue;
            }
            const channelId = this.pgn2entry[data.pgn].Id;
            const mId = `${channelId}.${field.Id}True`;
            if (!this.createsChannelAndStates[mId]) {
                const headingObject: ioBroker.StateObject = {
                    _id: mId,
                    common: {
                        name: `${field.Name} with correction`,
                        type: 'number',
                        unit: '°',
                        role: 'value.direction',
                        read: true,
                        write: false,
                    },
                    type: 'state',
                    native: {},
                };
                await this.updateObject(headingObject);
                this.createsChannelAndStates[mId] = true;
            }
            const rawValue = this.values[`${channelId}.${field.Id}`]?.val;
            if (typeof rawValue !== 'number') {
                continue;
            }
            let val: number = rawValue;
            let referenceVal = this.values[`${channelId}.${field.Id}Reference`];
            if (!referenceVal) {
                referenceVal = this.values[`${channelId}.reference`];
            }
            if (referenceVal?.val === 'Magnetic') {
                // Magnetic reading → apply compass deviation (installation-specific) then variation
                // (geographic). Deviation comes from the same PGN (e.g. vesselHeading.deviation);
                // variation is taken from the central source configured via `magneticVariation`.
                const deviationState = this.values[`${channelId}.deviation`];
                if (deviationState && typeof deviationState.val === 'number') {
                    val += deviationState.val;
                }
                const variationState = this.values[this.config.magneticVariation || 'magneticVariation.variation'];
                if (variationState && typeof variationState.val === 'number') {
                    val += variationState.val;
                }
                val = normDeg(val);
            }
            // Any other reference (True / Error / Null / unset) writes through unchanged so the
            // `…True` state always carries a usable heading for downstream consumers.
            await this.writeState(mId, val);
        }
    }

    static nameToId(name: string): string {
        const parts = name.split(' ');
        return parts.map(p => p[0].toUpperCase() + p.substring(1).toLowerCase()).join('_');
    }

    /**
     * A DSC call of the VHF radio (PGN 129808): the whole call as JSON in `dsc.last`, every time, so that a second call
     * alike is seen as well; a distress call also in `dsc.distress`
     *
     * @param data the PGN with its bytes
     */
    async processDsc(data: PGN & { rawData?: number[] }): Promise<void> {
        const call = data.rawData ? decodeDsc(data.rawData) : null;
        if (!call) {
            this.log.debug('DSC call without its bytes: not decoded');
            return;
        }
        if (!this.dscCreated) {
            this.dscCreated = true;
            await this.setObjectNotExistsAsync('dsc', {
                type: 'channel',
                common: { name: I18n.getTranslatedObject('DSC calls of the VHF radio') },
                native: {},
            });
            for (const [id, name] of [
                ['dsc.last', 'The last DSC call (JSON)'],
                ['dsc.distress', 'The last DSC distress call (JSON)'],
            ]) {
                await this.setObjectNotExistsAsync(id, {
                    type: 'state',
                    common: {
                        name: I18n.getTranslatedObject(name),
                        type: 'string',
                        role: 'json',
                        read: true,
                        write: false,
                        def: '',
                    },
                    native: {},
                });
            }
        }
        const json = JSON.stringify(call);
        await this.setState('dsc.last', json, true);
        if (isDistressCall(call)) {
            const who = call.distressMmsi || call.station || 'unknown';
            this.log.info(
                `DSC distress (${call.format}${call.nature ? `, ${call.nature}` : ''}) of ${who}${call.station && call.station !== who ? ` from ${call.station}` : ''}`,
            );
            await this.setState('dsc.distress', json, true);
        }
    }

    async processPressureEvent(data: PGN): Promise<void> {
        const fields: Record<string, any> = data.fields;
        const source: string = fields.source || '';
        const pressure = Math.round(fields.pressure / 10) / 10;
        const pressureId = `${this.pgn2entry[data.pgn].Id}.pressure${NmeaAdapter.nameToId(source)}`;

        // check what the type of event it is
        if (source) {
            // create the according pressure
            if (!this.createsChannelAndStates[pressureId]) {
                this.createsChannelAndStates[pressureId] = true;
                const pressureObject: ioBroker.StateObject = {
                    _id: pressureId,
                    common: {
                        name: `Pressure ${fields.source}`,
                        type: 'number',
                        unit: 'mbar',
                        role: 'value.pressure',
                        read: true,
                        write: false,
                    },
                    type: 'state',
                    native: {},
                };
                await this.updateObject(pressureObject);
            }
            await this.setState(pressureId, Math.round(pressure), true);
        }

        // create the alert flag
        const pressureAlertTextId = `${this.pgn2entry[data.pgn].Id}.pressure${NmeaAdapter.nameToId(fields.source)}AlertText`;
        if (!this.createsChannelAndStates[pressureAlertTextId]) {
            this.createsChannelAndStates[pressureAlertTextId] = true;
            const pressureAlertTextObject: ioBroker.StateObject = {
                _id: pressureAlertTextId,
                common: {
                    name: `Pressure ${fields.source} Alert`,
                    type: 'string',
                    role: 'value',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            await this.updateObject(pressureAlertTextObject);
        }

        const pressureAlertId = `${this.pgn2entry[data.pgn].Id}.pressure${NmeaAdapter.nameToId(fields.source)}Alert`;
        if (!this.createsChannelAndStates[pressureAlertId]) {
            this.createsChannelAndStates[pressureAlertId] = true;
            const pressureAlertObject: ioBroker.StateObject = {
                _id: pressureAlertId,
                common: {
                    name: `Pressure ${fields.source} Alert`,
                    type: 'boolean',
                    role: 'indicator.alarm',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            await this.updateObject(pressureAlertObject);
        }

        // create the according flag
        const pressureAlertHistoryId = `${this.pgn2entry[data.pgn].Id}.pressure${NmeaAdapter.nameToId(fields.source)}AlertHistory`;
        if (!this.createsChannelAndStates[pressureAlertHistoryId]) {
            this.createsChannelAndStates[pressureAlertHistoryId] = true;
            const pressureHistoryObject: ioBroker.StateObject = {
                _id: pressureAlertHistoryId,
                common: {
                    name: `Pressure ${fields.source} Alert History`,
                    type: 'array',
                    role: 'state',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            await this.updateObject(pressureHistoryObject);

            // read history
            const history = await this.getStateAsync(pressureAlertHistoryId);
            if (history?.val) {
                try {
                    this.pressureHistory[pressureId] = JSON.parse(history.val as string);
                } catch {
                    this.pressureHistory[pressureId] = [];
                }
            }
        }

        const history = this.pressureHistory[pressureId];
        if (history) {
            // Drop entries older than pressureAlertMinutes; sample at ~1/min.
            const now = Date.now();
            const maxAge = this.config.pressureAlertMinutes * 60000;
            const trimmed = history.filter(h => now - h.ts <= maxAge);
            this.pressureHistory[pressureId] = trimmed;
            if (!trimmed.length || now - trimmed[trimmed.length - 1].ts > 60000) {
                trimmed.push({ val: pressure, ts: now });
                await this.setState(pressureAlertHistoryId, JSON.stringify(trimmed), true);
                // find out if the pressure is falling on more than 4 mbar in 4 hours
                let min: { val: number; ts: number } | undefined;
                let max: { val: number; ts: number } | undefined;
                for (let i = 0; i < trimmed.length; i++) {
                    if (!min || min.val > trimmed[i].val) {
                        min = trimmed[i];
                    }
                    if (!max || max.val < trimmed[i].val) {
                        max = trimmed[i];
                    }
                }
                if (min && max && min.ts > max.ts) {
                    const diff = max.val - min.val;
                    if (diff > this.config.pressureAlertDiff) {
                        const minTs = moment(new Date(min.ts));
                        const maxTs = moment(new Date(max.ts));
                        const tsDiff = minTs.from(maxTs);

                        const alertText = I18n.t('pressureAlarm', diff, tsDiff);
                        if (this.pressureAlerts[pressureId] !== alertText) {
                            if (!this.pressureAlerts[pressureId]) {
                                await this.setState(pressureAlertId, true, true);
                            }
                            this.pressureAlerts[pressureId] = alertText;
                            await this.setState(pressureAlertTextId, alertText, true);
                        }
                    } else if (this.pressureAlerts[pressureId]) {
                        this.pressureAlerts[pressureId] = '';
                        await this.setState(pressureAlertTextId, '', true);
                        await this.setState(pressureAlertId, false, true);
                    }
                }
            }
        }
    }

    async processTemperatureEvent(data: PGN): Promise<void> {
        const fields: Record<string, any> = data.fields;
        // check what the type of event it is
        if (fields.temperatureSource) {
            // create the according pressure
            const tempId = `${this.pgn2entry[data.pgn].Id}.temperature${NmeaAdapter.nameToId(fields.temperatureSource)}`;
            if (!this.createsChannelAndStates[tempId]) {
                this.createsChannelAndStates[tempId] = true;
                const tempObject: ioBroker.StateObject = {
                    _id: tempId,
                    common: {
                        name: `Temperature ${fields.temperatureSource}`,
                        type: 'number',
                        unit: '°C',
                        role: 'value.temperature',
                        read: true,
                        write: false,
                    },
                    type: 'state',
                    native: {},
                };
                await this.updateObject(tempObject);
            }

            await this.setState(tempId, Math.round((fields.temperature - 273.15) * 10) / 10, true);
        }
    }

    async processActualTemperatureEvent(data: PGN): Promise<void> {
        const fields: Record<string, any> = data.fields;
        // check what the type of event it is
        // (data.fields['Actual Temperature'] && data.fields.Source) {
        if (fields.source) {
            // create the according pressure
            const tempId = `${this.pgn2entry[data.pgn].Id}.actualTemperature${NmeaAdapter.nameToId(fields.source)}`;
            if (!this.createsChannelAndStates[tempId]) {
                this.createsChannelAndStates[tempId] = true;
                const tempObject: ioBroker.StateObject = {
                    _id: tempId,
                    common: {
                        name: `Temperature ${fields.source}`,
                        type: 'number',
                        unit: '°C',
                        role: 'value.temperature',
                        read: true,
                        write: false,
                    },
                    type: 'state',
                    native: {},
                };
                await this.updateObject(tempObject);
            }

            await this.setState(tempId, Math.round((fields.actualTemperature - 273.15) * 10) / 10, true);
        }
    }

    cleanAisNames(): void {
        // `deleteAisAfter` is in seconds; compare against an ms delta.
        if (this.lastCleanNames && Date.now() - this.lastCleanNames < this.config.deleteAisAfter * 1000) {
            return;
        }
        this.lastCleanNames = Date.now();
        Object.keys(this.userId2Name).forEach(k => {
            if (Date.now() - this.userId2Name[k].ts > 3600000) {
                delete this.userId2Name[k];
            }
        });

        // delete all AIS data older than one hour
        this.setTimeout(async (): Promise<void> => {
            const groups = [...WELL_KNOWN_AIS_GROUPS, ...this.aisGroups];
            const prefix = `${this.namespace}.`;
            for (let l = 0; l < groups.length; l++) {
                const states = await this.getStatesAsync(`${this.namespace}.${groups[l]}.*`);
                const ids = Object.keys(states);
                for (let s = 0; s < ids.length; s++) {
                    const id = ids[s];
                    if (!states[id] || states[id].ts < Date.now() - this.config.deleteAisAfter * 1000) {
                        // delete object
                        await this.delObjectAsync(id);
                        // Invalidate the in-memory create-cache flag so the next packet
                        // for this MMSI recreates the object. Without this, processAisData
                        // would skip the create path (flag still true) and setState would
                        // warn "State X has no existing object" on every subsequent packet.
                        // delObjectAsync uses the namespaced id; createsChannelAndStates
                        // keys are relative — strip the prefix to match.
                        const cacheKey = id.startsWith(prefix) ? id.substring(prefix.length) : id;
                        delete this.createsChannelAndStates[cacheKey];
                    }
                }
            }
        }, 1000);
    }

    /**
     * The own AIS transponder reports this boat like any other ship: it is no AIS target, neither in the objects nor
     * in Signal K
     *
     * @param fields the fields of an AIS message
     * @returns true if the message is about the own boat
     */
    private async isOwnAis(fields: Record<string, any>): Promise<boolean> {
        const wasUnreliable = this.ownShip.isMarkUnreliable;
        const isOwn = this.ownShip.onAis(fields);
        if (this.ownShip.isMarkUnreliable && !wasUnreliable) {
            this.log.info(
                'Several ships are reported as the own AIS transponder. Enter the MMSI of the boat in the settings, so that it does not appear as an AIS target',
            );
        }
        if (isOwn) {
            await this.publishOwnShip();
            const mmsi = String(fields.userId);
            if (!this.ownAisRemoved.has(mmsi)) {
                this.ownAisRemoved.add(mmsi);
                await this.removeAis(mmsi);
            }
        }
        return isOwn;
    }

    /** Deletes what an older version or a run without the MMSI has written about the own boat */
    private async removeAis(mmsi: string): Promise<void> {
        const prefix = `${this.namespace}.`;
        const view = await this.getObjectViewAsync('system', 'state', {
            startkey: prefix,
            endkey: `${prefix}香`,
        });
        for (const { id } of view.rows) {
            if (/^\w*ais\w*\.\d+$/i.test(id.substring(prefix.length)) && id.endsWith(`.${mmsi}`)) {
                await this.delObjectAsync(id);
                delete this.createsChannelAndStates[id.substring(prefix.length)];
            }
        }
    }

    /** Who and what the boat is, as soon as it is known */
    private async publishOwnShip(): Promise<void> {
        const info = this.ownShip.info;
        const names: Record<keyof OwnShipInfo, string> = {
            name: 'boatName',
            mmsi: 'mmsi',
            callSign: 'callSign',
            boatType: 'boatType',
            catamaran: 'catamaran',
            length: 'length',
            beam: 'beam',
            draft: 'draft',
        };
        for (const key of Object.keys(names) as (keyof OwnShipInfo)[]) {
            if (info[key] === this.ownShipInfo?.[key]) {
                continue;
            }
            // who the boat is stays until the transponder says it again. A draft that was taken out of the settings must
            // not stay, the chart relies on it
            const isIdentity = key === 'name' || key === 'mmsi' || key === 'callSign';
            if (info[key] || !isIdentity) {
                await this.setState(`info.${names[key]}`, info[key] === '' ? null : info[key], true);
            }
        }
        this.ownShipInfo = info;
        this.signalKServer?.setOwnShip(info);
    }

    async processAisData(data: PGN): Promise<void> {
        const fields: Record<string, any> = data.fields;
        const aisId = `${this.pgn2entry[data.pgn].Id}.${fields.userId}`;
        if (fields.name) {
            this.userId2Name[fields.userId] = { name: fields.name as string, ts: Date.now() };
        }
        if (!this.aisGroups.includes(this.pgn2entry[data.pgn].Id)) {
            this.aisGroups.push(this.pgn2entry[data.pgn].Id);
        }

        this.cleanAisNames();

        if (!this.createsChannelAndStates[aisId]) {
            const aisObject: ioBroker.StateObject = {
                _id: aisId,
                common: {
                    name: (fields.name as string) || this.userId2Name[fields.userId]?.name || '',
                    type: 'object',
                    role: 'value',
                    read: true,
                    write: false,
                },
                type: 'state',
                native: {},
            };
            // Create the object BEFORE flipping the flag — otherwise a second AIS packet for
            // the same MMSI arriving while the first updateObject() is still pending would
            // skip the create path and call setState() on a non-existent object.
            await this.updateObject(aisObject);
            this.createsChannelAndStates[aisId] = true;
        }

        if (fields.sid) {
            delete fields.sid;
        }

        await this.setState(aisId, JSON.stringify(fields), true);
    }

    onData = (data: PGN): Promise<void> => {
        this.bus?.onMessage();
        return this.processPgn(data);
    };

    /** An Orca Core beside the gateway: only what the gateway does not deliver is taken from it */
    onSupplement = async (data: PGN): Promise<void> => {
        const fields = this.supplement?.getMissing(data.pgn, data.fields as Record<string, unknown>);
        if (fields) {
            await this.processPgn({ ...data, fields } as unknown as PGN, true);
        }
    };

    /**
     * Takes a message into the states
     *
     * @param data the message
     * @param isSupplement it does not come from the gateway
     */
    async processPgn(data: PGN, isSupplement?: boolean): Promise<void> {
        // ── Autopilot bus snooping ───────────────────────────────────────────────────────
        // Surface every autopilot-related frame seen on the bus at info-level so the operator
        // can correlate physical Control-Panel (p70/p70s/p70R) button presses with what the
        // adapter is actually decoding. Two categories:
        //   • Command frames — 126208 (NMEA group function, used by Raymarine for mode/heading
        //     commands) and 126720 (manufacturer proprietary fast packet, used for Seatalk1
        //     keystroke encodings). These are infrequent and every occurrence is interesting.
        //   • Status frames — 65345/65359/65360/65379 (Seatalk pilot wind datum / heading /
        //     locked heading / mode). The autopilot broadcasts these continuously, so we
        //     dedupe on (pgn, src) + JSON-fields fingerprint and only log on change.
        // if (data.pgn) {
        //     const isCmd = data.pgn === 126208 || data.pgn === 126720;
        //     const isStatus = false;
        //         // data.pgn === 65345 || data.pgn === 65359 || data.pgn === 65360 || data.pgn === 65379;
        //     if (isCmd || isStatus) {
        //         const raw = (data as any).rawData
        //             ? Buffer.from((data as any).rawData).toString('hex').match(/.{2}/g)?.join(' ') ?? ''
        //             : '';
        //         const payload = JSON.stringify(data.fields ?? {});
        //         const tag = isCmd ? 'CMD' : 'STATUS';
        //         const line = `[autoPilot ← src=${(data as any).src ?? '?'} dst=${(data as any).dst ?? '?'}] PGN ${data.pgn} ${tag} raw=[${raw}] ${payload}`;
        //         if (isCmd) {
        //             this.log.info(line);
        //         } else {
        //             const fp = `${data.pgn}:${(data as any).src ?? '?'}`;
        //             if (this.autoPilotBusLastSeen.get(fp) !== payload) {
        //                 this.autoPilotBusLastSeen.set(fp, payload);
        //                 this.log.info(line);
        //             }
        //         }
        //     }
        // }
        // ────────────────────────────────────────────────────────────────────────────────

        if (data.pgn && ENGINE_J1939_PGNS.has(data.pgn)) {
            // J1939 engine PGNs aren't in canboat's definition set — handle the raw 8-byte frame directly.
            await processEngineJ1939(this, data);
            return;
        }

        if (data.pgn && data.fields) {
            // values that are no measurement (e.g. the depth of an echo sounder without bottom) reach nothing
            const dropped = dropImplausibleFields(data.pgn, data.fields as Record<string, unknown>);
            if (dropped.length) {
                await this.onImplausibleFields(data.pgn, dropped);
            }

            if (!isSupplement) {
                this.supplement?.onGateway(data.pgn, data.fields as Record<string, unknown>);
            }

            if ((data.fields as Record<string, any>).userId && (await this.isOwnAis(data.fields))) {
                return;
            }

            this.signalKServer?.onPGN(data);
            this.nmea0183?.onPGN(data);
            this.autoPilot?.onPGN(data);
            if (!isSupplement) {
                // only what the own receiver heard goes to the internet
                this.aisForward?.onPGN(data);
            }
            if (data.pgn === 129808) {
                await this.processDsc(data);
            }

            if (PGNS_WITHOUT_STATES.has(data.pgn)) {
                return;
            }

            // PGN 130820 is Fusion's proprietary status PGN (37 sub-variants). Route it to the
            // dedicated Fusion handler (which surfaces a `mediaPlayer.*` device) instead of the
            // generic state factory — the latter cannot tell the sub-variants apart and would
            // create a mess of ambiguous states. Auto-detect the stereo the first time we see it.
            if (data.pgn === 130820) {
                if (!this.fusion && this.nmeaDriver && data.src !== undefined) {
                    this.fusion = new Fusion(this, this.config, this.nmeaDriver, data.src);
                    await this.fusion.start();
                }
                await this.fusion?.onPGN(data);
                return;
            }

            if (await this.createNmeaChannel(data.pgn, data.src)) {
                const keys = Object.keys(data.fields);
                const withReference: string[] = [];
                const fields: Record<string, any> = data.fields;
                if (!fields.userId) {
                    for (let k = 0; k < keys.length; k++) {
                        if (keys[k] === 'sid') {
                            continue;
                        }
                        if (fields[`${keys[k]}Reference`]) {
                            withReference.push(keys[k]);
                        } else if (keys[k] === 'heading' && fields.reference) {
                            withReference.push(keys[k]);
                        }
                        const val = fields[keys[k]];
                        const options = { pgn: data.pgn, name: keys[k], value: val };
                        const { id, states } = await this.createNmeaState(options);
                        if (id) {
                            await this.writeState(id, options.value, states);
                        }
                    }
                }
                if (fields.userId) {
                    // AIS PGNs also carry Latitude/Longitude — route them to the AIS handler first.
                    await this.processAisData(data);
                } else if (typeof fields.windSpeed === 'number' && typeof fields.windAngle === 'number') {
                    await this.processWindEvent(data);
                } else if (fields.longitude && fields.latitude) {
                    await this.processPositionEvent(data);
                } else if (withReference.length) {
                    // Always produce the `…True` state: magnetic values get deviation + variation
                    // applied; true/error/null pass through unchanged.
                    await this.processMagneticVariation(data, withReference);
                } else if (fields.pressure && fields.source) {
                    await this.processPressureEvent(data);
                } else if (fields.temperature && fields.temperatureSource) {
                    await this.processTemperatureEvent(data);
                } else if (fields.actualTemperature && fields.source) {
                    await this.processActualTemperatureEvent(data);
                } else if (typeof fields.depth === 'number') {
                    // PGN 128267 (Water Depth) — derive `waterDepthTrue = depth + offset`.
                    await this.processDepthEvent(data);
                }

                // SOG fan-out runs outside the else-if chain because it can appear in several
                // PGNs (129026 rapid update, 129025 position rapid, plus AIS PGNs which already
                // returned above). canboatjs delivers it in m/s; the tracker converts internally.
                if (!fields.userId && typeof fields.sog === 'number') {
                    this.anchorTracker?.onNmeaSog(fields.sog);
                }
            }
        }
    }

    async onReady(): Promise<void> {
        await this.updateInstance();

        const connectionState = await this.getStateAsync('info.connection');
        if (connectionState?.val) {
            await this.setState('info.connection', false, true);
        }
        if (this.config.updateAtLeastEveryMs === undefined) {
            this.config.updateAtLeastEveryMs = 60000;
        }

        this.config.approximateMs = parseInt(this.config.approximateMs as any as string, 10) || 10000;
        this.config.deleteAisAfter = parseInt(this.config.deleteAisAfter as any as string, 10) || 3600;
        this.config.pressureAlertDiff = parseInt(this.config.pressureAlertDiff as any as string, 10) || 4;
        this.config.pressureAlertMinutes = parseInt(this.config.pressureAlertMinutes as any as string, 10) || 240;

        const systemConfig: ioBroker.SystemConfigObject | null | undefined =
            await this.getForeignObjectAsync('system.config');

        this.lang = systemConfig?.common?.language || 'en';
        moment.locale(this.lang); // set default locale
        await I18n.init(__dirname, this.lang);

        await this.subscribeStatesAsync('test.rawString');

        // Before the driver starts: no state of this run can be written yet without its object
        await this.deleteOrphanedStates();

        // an Orca Core takes nothing for the bus
        const canSend = this.config.type !== 'orca';
        this.bus = new BusMonitor(this, this.config.simulationEnabled && canSend ? () => this.sendEnvironment() : null);
        const onOrcaConnection = await this.prepareOrcaState();

        if (this.config.type === 'ngt1') {
            this.nmeaDriver = new NGT1(this, this.config, this.onData);
        } else if (this.config.type === 'picanm') {
            this.nmeaDriver = new PicanM(this, this.config, this.onData);
        } else if (this.config.type === 'ydwg') {
            this.nmeaDriver = new YDWG(this, this.config, this.onData);
        } else if (this.config.type === 'orca') {
            this.nmeaDriver = new OrcaCore(this, this.config, this.onData, onOrcaConnection);
        } else {
            this.log.error(`Unknown driver type: ${this.config.type as string}`);
            return;
        }

        if (this.config.orcaEnabled && this.config.type !== 'orca') {
            const gateway = this.nmeaDriver;
            this.supplement = new Supplement(() => gateway.isAlive());
            this.orcaCore = new OrcaCore(this, this.config, this.onSupplement, onOrcaConnection);
        }

        // Analyse which autopilot it could be here
        let autoPilotObj =
            (await this.getObjectAsync('seatalkPilotMode')) || (await this.getObjectAsync('seatalk1PilotMode'));
        if (autoPilotObj) {
            this.autoPilot = new SeaTalkAutoPilot(
                this,
                this.config,
                this.nmeaDriver,
                this.values,
                autoPilotObj.native.src,
            );
        }
        if (!this.autoPilot) {
            autoPilotObj = await this.getObjectAsync('simnetDeviceStatus');
            if (autoPilotObj) {
                this.autoPilot = new NavicoAutoPilot(
                    this,
                    this.config,
                    this.nmeaDriver,
                    this.values,
                    autoPilotObj.native.src,
                );
            }
        }

        // Recreate the Fusion media-player handler if we already discovered the stereo in a
        // previous run, so the `mediaPlayer.*` controls work immediately after a restart (before
        // the first status frame re-detects it). The stereo's bus address was stored in native.src.
        const fusionObj = await this.getObjectAsync('mediaPlayer');
        if (fusionObj && this.nmeaDriver && typeof fusionObj.native?.src === 'number') {
            this.fusion = new Fusion(this, this.config, this.nmeaDriver, fusionObj.native.src);
            await this.fusion.start();
        }

        await this.startSubstitutes();

        this.ownShip = new OwnShip(this.config);
        await this.publishOwnShip();
        if (this.ownShipInfo?.mmsi) {
            this.ownAisRemoved.add(this.ownShipInfo.mmsi);
            await this.removeAis(this.ownShipInfo.mmsi);
        }

        // before the port is opened: afterwards the system has already decided who gets it
        await warnIfUsedByOthers(this, this.nmeaDriver?.usedResource());
        this.nmeaDriver?.start();
        this.orcaCore?.start();

        // Anchor-alarm watcher — creates `anchorAlarm.*` states (isActive/isAlarm/alarmRadius/
        // anchorPosition), subscribes to the operator-writable ones, and starts evaluating
        // every position fix coming through processPositionEvent (or via config.auxPosition).
        this.anchorAlarm = new AnchorAlarm(this, this.config, I18n);
        await this.anchorAlarm.start();

        // Anchor-drop tracker — watches `config.chainLength`, `waterDepth.depth`, and the live
        // GNSS position. Records the drop position when the chain starts paying out and a
        // second "bottom reached" position when chain length ≈ depth.
        this.anchorTracker = new AnchorTracker(this, this.config, I18n);
        await this.anchorTracker.start();

        // the route planner and the track are in marine-nav now, which took over the route and the tracks
        await this.deleteMovedObjects();

        // Optional NMEA-2000 device announcement. Some autopilots silently drop group-function
        // commands from unknown source addresses; broadcasting an Address Claim + Product Info
        // (and optionally a Raymarine-style Device Identification) gets us into the device list
        // and unblocks those commands. Off by default — enable via `announceDevice` in config.
        if (this.config.announceDevice && this.nmeaDriver && canSend) {
            const cfgSrc = parseInt(this.config.announceSrc as unknown as string, 10);
            this.addressClaim = new AddressClaim(this, this.nmeaDriver, {
                src: isFinite(cfgSrc) && cfgSrc > 0 && cfgSrc < 252 ? cfgSrc : 7,
                uniqueNumber: parseInt(this.config.announceUniqueNumber as unknown as string, 10) || 12345,
                manufacturerCode: parseInt(this.config.announceManufacturerCode as unknown as string, 10) || 2046,
                productCode: parseInt(this.config.announceProductCode as unknown as string, 10) || 0xc001,
                modelId: this.config.announceModelId || 'ioBroker.nmea',
                raymarineDeviceId: parseInt(this.config.announceRaymarineDeviceId as unknown as string, 10) || 0,
            });
            this.addressClaim.start();
        }

        // Announce the simulate source as an NMEA-2000 Fluid Level sensor (Device Class 75 "Sensors",
        // Function 150 "Fluid Level"). Only meaningful on a direct CAN interface (PiCAN-M): the YDEN/
        // YDWG and NGT-1 gateways transmit from their OWN claimed address and manage address claims
        // themselves, so injecting a 60928 there gets remapped onto the gateway's address and causes
        // an address conflict — the plotter then drops ALL data from that source. So skip it for
        // gateways. Also gated behind `announceDevice` and only needed with at least one tank row.
        if (
            this.config.announceDevice &&
            this.config.type === 'picanm' &&
            this.config.simulationEnabled &&
            this.nmeaDriver &&
            this.config.simulate?.some(s => s.type === 'tank')
        ) {
            const simSrc = this.config.simulateAddress || 204;
            this.simulateAddressClaim = new AddressClaim(this, this.nmeaDriver, {
                src: simSrc,
                uniqueNumber: 23456,
                manufacturerCode: 2046,
                deviceClass: 75, // Sensors
                deviceFunction: 150, // Fluid Level
                productCode: 0xc002,
                modelId: 'ioBroker.nmea tank',
            });
            this.simulateAddressClaim.start();
        }

        if (this.config.signalKEnabled) {
            const port = parseInt(this.config.signalKPort as unknown as string, 10) || 3000;
            let version = '0.0.0';
            try {
                const pkg = JSON.parse(readFileSync(`${__dirname}/../package.json`, 'utf8')) as {
                    version?: string;
                };
                version = pkg.version || version;
            } catch {
                // ignore — keep default
            }
            this.signalKServer = new SignalKServer({
                adapter: this,
                config: this.config,
                serverVersion: version,
                writePgn: (pgn: WritePgnData) => this.nmeaDriver?.write(pgn),
                simulateAddress: this.config.simulateAddress,
            });
            this.signalKServer.setOwnShip(this.ownShip.info);
            await warnIfUsedByOthers(this, this.signalKServer.usedResource(port));
            this.signalKServer.start(port);
        }

        if (this.config.nmea0183Enabled) {
            const port = parseInt(this.config.nmea0183Port as unknown as string, 10);
            const udpPort = parseInt(this.config.nmea0183UdpPort as unknown as string, 10);
            const src = this.config.simulateAddress || 204;
            this.nmea0183 = new Nmea0183Server(this, {
                port: port > 0 && port < 65536 ? port : 10110,
                udpHost: (this.config.nmea0183UdpHost || '').trim(),
                udpPort: udpPort > 0 && udpPort < 65536 ? udpPort : 10110,
                acceptNavigation: !!this.config.nmea0183Navigation,
                src,
                writePgn: ({ pgn, fields }) => {
                    if (!this.nmeaDriver) {
                        throw new Error('no connection to the bus');
                    }
                    if (!this.pgnRate.take()) {
                        throw new Error('too many PGNs in one second');
                    }
                    this.nmeaDriver.write(checkPgnRequest({ pgn, fields }, src) as WritePgnData);
                },
            });
            await warnIfUsedByOthers(this, this.nmea0183.usedResource());
            await this.nmea0183.start();
        }

        const aisPort = parseInt(this.config.aisForwardPort as unknown as string, 10);
        const aisHost = (this.config.aisForwardHost || '').trim();
        if (this.config.aisForwardEnabled) {
            if (aisHost && aisPort > 0 && aisPort < 65536) {
                this.aisForward = new AisForward(this, { host: aisHost, port: aisPort });
                await this.aisForward.start();
            } else {
                this.log.warn('AIS is not sent to the internet: the host or the port is missing in the settings');
            }
        }

        if (this.config.nflEnabled) {
            const boatKey = (this.config.nflBoatKey || '').trim();
            const appKey = (this.config.nflAppKey || '').trim();
            if (boatKey && appKey) {
                this.noForeignLand = new NoForeignLand(this, {
                    boatKey,
                    appKey,
                    file: join(getAbsoluteInstanceDataDir(this), 'noforeignland.json'),
                    userAgent: `ioBroker.nmea/${this.version || ''}`,
                });
                await this.noForeignLand.start();
            } else {
                this.log.warn(
                    'The position does not go to noforeignland: the key of the boat or of the application is missing in the settings',
                );
            }
        }
    }

    /** `info.orcaCore` exists only if an Orca Core is used */
    async prepareOrcaState(): Promise<(isConnected: boolean) => void> {
        const id = 'info.orcaCore';
        if (this.config.type === 'orca' || this.config.orcaEnabled) {
            await this.setObjectNotExistsAsync(id, {
                type: 'state',
                common: {
                    name: I18n.getTranslatedObject('Orca Core connected'),
                    type: 'boolean',
                    role: 'indicator.reachable',
                    read: true,
                    write: false,
                    def: false,
                },
                native: {},
            });
        } else if (await this.getObjectAsync(id)) {
            await this.delObjectAsync(id);
        }
        return isConnected => {
            this.setState(id, isConnected, true).catch(e => this.log.warn(`Cannot write ${id}: ${e?.message ?? e}`));
        };
    }

    /**
     * Delete the states of this instance which have no object, e.g. the AIS data of old vessels: versions before
     * 1.0.0 deleted their objects, but wrote the next packets of the vessel again, now without object.
     * getStatesAsync() reads only the states of existing objects, so cleanAisNames() never finds them.
     * Only js-controller 7.2.3 and newer read the states without objects (maintenance mode), older ones find none.
     */
    async deleteOrphanedStates(): Promise<void> {
        try {
            // not a literal argument: the types of the adapter do not know `maintenance`
            const maintenance = { user: 'system.user.admin', maintenance: true } as const;
            const states = await this.getForeignStatesAsync(`${this.namespace}.*`, maintenance);
            const view = await this.getObjectViewAsync('system', 'state', {
                startkey: `${this.namespace}.`,
                endkey: `${this.namespace}.香`,
            });
            const objects = new Set(view.rows.map(row => row.id));
            let deleted = 0;
            for (const id of Object.keys(states)) {
                // the rare state of an object of another type is no orphan either
                if (!objects.has(id) && !(await this.getForeignObjectAsync(id))) {
                    await this.delForeignStateAsync(id);
                    deleted++;
                }
            }
            if (deleted) {
                this.log.info(`Deleted ${deleted} states without object, left by older versions`);
            }
        } catch (e) {
            this.log.warn(`Cannot delete the states without object: ${(e as Error).message}`);
        }
    }

    async updateInstance(): Promise<void> {
        const instance = await this.getForeignObjectAsync(`system.adapter.${this.namespace}`);
        const adapter = await this.getForeignObjectAsync('system.adapter.nmea');
        if (
            instance &&
            adapter &&
            JSON.stringify(instance.common.deviceWidgets) !== JSON.stringify(adapter.common.deviceWidgets)
        ) {
            instance.common.deviceWidgets = adapter?.common.deviceWidgets;
            if (instance) {
                await this.setForeignObjectAsync(instance._id, instance);
            }
        }
    }

    async createNmeaChannel(pgn: number, srcAddress?: number): Promise<boolean> {
        if (this.pgn2entry[pgn]) {
            return true;
        }

        const obj: PGNEntry | undefined = PGNS.PGNs.find(p => p.PGN === pgn);
        if (obj) {
            await this.setObjectNotExistsAsync(obj.Id, {
                common: {
                    name: obj.Description,
                    desc: obj.Explanation,
                },
                type: 'channel',
                native: {
                    pgn,
                    src: srcAddress,
                    transmissionIrregular: obj.TransmissionIrregular,
                },
            });
            this.pgn2entry[pgn] = obj;

            // if seatalk1PilotMode
            if (!this.autoPilot) {
                if (pgn === 126720 && this.nmeaDriver && srcAddress) {
                    this.autoPilot = new SeaTalkAutoPilot(this, this.config, this.nmeaDriver, this.values, srcAddress);
                } else if (pgn === 130860 && this.nmeaDriver && srcAddress) {
                    this.autoPilot = new NavicoAutoPilot(this, this.config, this.nmeaDriver, this.values, srcAddress);
                }
            }
            return true;
        }

        this.log.warn(`Unknown pgn: ${pgn}`);
        return false;
    }

    async updateObject(stateObj: ioBroker.StateObject): Promise<void> {
        let existingObject: ioBroker.StateObject | undefined;
        try {
            existingObject = (await this.getObjectAsync(stateObj._id)) as ioBroker.StateObject;
        } catch {
            // ignore
        }
        if (existingObject) {
            // try to update all settings
            let changed = false;
            Object.keys(stateObj.common).forEach(attr => {
                if (
                    JSON.stringify((stateObj.common as Record<string, any>)[attr]) !==
                    JSON.stringify((existingObject.common as Record<string, any>)[attr])
                ) {
                    (existingObject.common as Record<string, any>)[attr] = (stateObj.common as Record<string, any>)[
                        attr
                    ];
                    changed = true;
                }
            });
            if (changed) {
                await this.setObjectAsync(stateObj._id, existingObject);
            }
        } else {
            await this.setObjectNotExistsAsync(stateObj._id, stateObj);
        }
    }

    async createNmeaState(options: {
        pgn: number;
        name: string;
        value: number | string;
    }): Promise<{ id: string | false; states?: Record<string, string> }> {
        const { pgn, name, value } = options;
        const pgnObj = this.pgn2entry[pgn];
        const id = `${pgnObj.Id}.${name}`;
        const info = (this.fieldInfos[id] ||= describeField(PGNS, pgn, name));
        if (!info.type) {
            // reserved bits
            return { id: false };
        }
        const { field, states } = info;
        let commonType = info.type;
        let role = info.role;
        let unit: string | undefined;
        if (commonType === 'mixed') {
            if (typeof value === 'object' && value !== null) {
                options.value = JSON.stringify(value);
            }
        } else if (commonType === 'number' && typeof value === 'string' && value.startsWith('0x')) {
            options.value = parseInt(value.substring(2), 16);
        }

        if (name === 'aisTransceiverInformation') {
            commonType = 'string';
        }

        // try to find meta-data
        let metaData = META_DATA[id];
        if (!metaData) {
            const fieldId: string = id.split('.').pop() as string;
            metaData = META_DATA[fieldId];
        }
        // a text is no measurement: `length` is also the duration of a song ("00:03:21")
        if (metaData && commonType !== 'string') {
            role = metaData.role || role;
            unit = metaData.unit;
            const valueNum = parseFloat(value as string);
            if (metaData.radians) {
                options.value = (valueNum * 180) / Math.PI;
            } else if (metaData.meterPerSecond) {
                options.value = valueNum * 1.9438444924574;
            }
            if (metaData.factor) {
                options.value = (options.value as number) * metaData.factor;
            }
            if (metaData.offset !== undefined) {
                options.value = (options.value as number) + metaData.offset;
            }
            // round value to X digits
            if (metaData.round !== undefined) {
                options.value = Math.round((options.value as number) * metaData.round) / metaData.round;
            }
            // Sanity bounds — drop the sample if the converted value is outside the field's
            // realistic physical range. Used e.g. for depth where echo sounders emit huge
            // out-of-range placeholders (0xFFFFFFFF → ~4.3e9 m) when they lose the bottom; those
            // would otherwise overwrite the last good reading with bogus data. We return the
            // false-id sentinel so callers know to skip the writeState() too.
            const numericValue = options.value as number;
            if (typeof numericValue === 'number' && Number.isFinite(numericValue)) {
                if (metaData.min !== undefined && numericValue < metaData.min) {
                    return { id: false };
                }
                if (metaData.max !== undefined && numericValue > metaData.max) {
                    return { id: false };
                }
            }

            if (metaData.applyMagneticVariation) {
                if (this.values[this.config.magneticVariation || 'magneticVariation.variation']) {
                    const val = normDeg(
                        (options.value as number) +
                            (this.values[this.config.magneticVariation || 'magneticVariation.variation'].val as number),
                    );
                    // create state with magnetic variation
                    const mId = `${id}True`;
                    const stateObj: ioBroker.StateObject = {
                        _id: mId,
                        common: {
                            name: `${field ? field.Name : name} with magnetic variation`,
                            role: 'value.direction',
                            type: 'number',
                            unit: '°',
                            read: true,
                            write: false,
                        },
                        type: 'state',
                        native: {},
                    };

                    await this.updateObject(stateObj);

                    await this.writeState(mId, val);
                }
            }
        }

        // Raymarine "Pilot Wind Datum" (PGN 65345): expose an extra read-only state that
        // renders the angle the way the Raymarine pilot head does — 0…180° to starboard,
        // 180…360° to port, with a language-dependent side letter (e.g. datum 230° →
        // "130°P" in English, "130°B" in German). The numeric `windDatum` itself stays in
        // radians on purpose: the autopilot wind-angle adjustment reads it back as radians
        // (see seaTalkAutoPilot.ts setWindAngle/setWindAngleAbsolute), so the +/-1°/±10°
        // buttons keep working unchanged.
        if (id === 'seatalkPilotWindDatum.windDatum') {
            const raw = parseFloat(options.value as string);
            if (Number.isFinite(raw)) {
                const displayId = 'seatalkPilotWindDatum.windDatumDisplay';
                await this.updateObject({
                    _id: displayId,
                    common: {
                        name: 'Wind datum (Raymarine display, port/starboard)',
                        role: 'text',
                        type: 'string',
                        read: true,
                        write: false,
                    },
                    type: 'state',
                    native: {},
                });
                await this.writeState(displayId, formatWindDatum(raw, this.lang));
            }
        }

        if (this.createsChannelAndStates[id]) {
            return { id, states };
        }

        const stateObj: ioBroker.StateObject = {
            _id: id,
            common: {
                name: field ? field.Name : name,
                desc: field ? field.Description : undefined,
                role: 'state',
                type: commonType,
                read: true,
                write: false,
            },
            type: 'state',
            native: {},
        };
        if (unit) {
            stateObj.common.unit = unit;
        }
        if (role) {
            stateObj.common.role = role;
        }
        if (states && Object.keys(states).length) {
            stateObj.native.states = states;
            const texts: Record<string, string> = {};
            Object.keys(states).forEach(s => (texts[states[s]] = states[s]));
            stateObj.common.states = texts;
        }
        await this.updateObject(stateObj);
        this.createsChannelAndStates[id] = true;
        return { id, states };
    }

    async onStateChange(id: string, state?: ioBroker.State | null): Promise<void> {
        if (id.endsWith('.test.rawString') && state?.val && !state.ack && typeof state.val === 'string') {
            let lines = [];
            if (state.val.endsWith('.txt')) {
                if (existsSync(`${__dirname}/test/${state.val}`)) {
                    lines = readFileSync(`${__dirname}/test/${state.val}`).toString().split('\n');
                } else {
                    this.log.warn(`File ${__dirname}/test/${state.val} not found`);
                    return;
                }
            } else {
                lines = state.val.split('\n');
            }
            for (let i = 0; i < lines.length; i++) {
                lines[i] = lines[i].replace('\r', '');
                try {
                    const json = this.parser.parseString(lines[i]);
                    console.log(`Play "${lines[i]} => ${JSON.stringify(json)}`);
                    if (json?.fields) {
                        await this.onData(json);
                    } else {
                        this.log.warn(`Cannot decode line: ${lines[i]}, ${JSON.stringify(json)}`);
                    }
                } catch {
                    this.log.warn(`Cannot decode line: ${lines[i]}`);
                }
            }
            // played back: confirm the command
            await this.setState('test.rawString', state.val, true);
        }
        if (this.config.simulate) {
            for (let s = 0; s < this.config.simulate.length; s++) {
                if (this.config.simulate[s].oid === id) {
                    this.simulationsValues[id] = state ? (state.val as number) : null;
                }
            }
        }
        this.substitutes?.onSource(id, state);
        this.autoPilot?.onStateChange(id, state);
        await this.fusion?.onStateChange(id, state);
        await this.anchorAlarm?.onStateChange(id, state);
        await this.anchorTracker?.onStateChange(id, state);
    }

    onMessage(obj: ioBroker.Message): void {
        if (!obj?.command) {
            return;
        }

        switch (obj.command) {
            case 'list':
                if (obj.callback) {
                    try {
                        // serialport comes with canboatjs as an optional dependency, it may be missing
                        // @repochecker: optional dependency "serialport"
                        import('serialport')
                            .then(def => {
                                const SerialPort = def.SerialPort;
                                if (SerialPort) {
                                    // read all found serial ports
                                    SerialPort.list()
                                        .then(ports => {
                                            this.log.info(`List of port: ${JSON.stringify(ports)}`);

                                            this.sendTo(
                                                obj.from,
                                                obj.command,
                                                ports.map(item => ({
                                                    label: item.path,
                                                    value: item.path,
                                                })),
                                                obj.callback,
                                            );
                                        })
                                        .catch((e: string) => {
                                            this.sendTo(obj.from, obj.command, [], obj.callback);
                                            this.log.error(e);
                                        });
                                } else {
                                    this.log.warn('Module "serialport" is not available');
                                    this.sendTo(
                                        obj.from,
                                        obj.command,
                                        [{ label: 'Not available', value: '' }],
                                        obj.callback,
                                    );
                                }
                            })
                            .catch((e: string) => {
                                this.log.error(`Cannot list serial ports: ${e}`);
                                this.sendTo(
                                    obj.from,
                                    obj.command,
                                    [{ label: 'Not available', value: '' }],
                                    obj.callback,
                                );
                            });
                    } catch (e) {
                        this.log.error(`Cannot list serial ports: ${e}`);
                        this.sendTo(obj.from, obj.command, [{ label: 'Not available', value: '' }], obj.callback);
                    }
                }

                break;

            case 'listOrca':
                if (obj.callback) {
                    findOrcaCores(this)
                        .then(cores => cores.map(({ name, ip }) => ({ label: `${ip} (${name})`, value: ip })))
                        .catch(e => {
                            this.log.warn(`Cannot look for an Orca Core: ${e?.message ?? e}`);
                            return [];
                        })
                        .then(cores => this.sendTo(obj.from, obj.command, cores, obj.callback))
                        .catch(e => this.log.warn(`Cannot answer: ${e?.message ?? e}`));
                }
                break;

            case 'listCan':
                if (obj.callback) {
                    try {
                        // cmd: ip link show
                        import('node:child_process')
                            .then(def => {
                                const exec = def.exec;
                                // Output of "ip link show"
                                // ~$ ip link show
                                // 1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN mode DEFAULT group default qlen 1000
                                // link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
                                // 2: ens33: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc pfifo_fast state UP mode DEFAULT group default qlen 1000
                                // link/ether 00:0c:29:35:8c:af brd ff:ff:ff:ff:ff:ff
                                // 3: can0: <NOARP,ECHO> mtu 16 qdisc noop state DOWN mode DEFAULT group default qlen 10
                                // link/can

                                exec(
                                    'ip link show',
                                    (error: ExecException | null, stdout: string | Buffer, stderr: string | Buffer) => {
                                        if (error) {
                                            this.log.error(`error: ${error.message}`);
                                            return;
                                        }
                                        if (stderr) {
                                            this.log.error(`stderr: ${stderr.toString()}`);
                                            return;
                                        }
                                        // analyse stdout
                                        const lines = (stdout || '').toString().split('\n');
                                        const ports: { label: string; value: string }[] = [];

                                        for (let l = 0; l < lines.length; l++) {
                                            const line = lines[l].trim();
                                            const m = line.match(/^\d+: (can\d+): /);
                                            if (m) {
                                                ports.push({
                                                    label: m[1],
                                                    value: m[1],
                                                });
                                            }
                                        }

                                        this.sendTo(obj.from, obj.command, ports, obj.callback);
                                    },
                                );
                            })
                            .catch((e: string) => {
                                this.log.error(`Cannot list CAN ports: ${e}`);
                                this.sendTo(
                                    obj.from,
                                    obj.command,
                                    [{ label: 'Not available', value: '' }],
                                    obj.callback,
                                );
                            });
                    } catch {
                        this.sendTo(obj.from, obj.command, [{ label: 'Not available', value: '' }], obj.callback);
                    }
                }

                break;

            case 'getStateUsages':
                // admin asks which states the instance uses (common.supportedMessages.stateUsages): without ids for
                // all of them whenever its object browser opens
                if (obj.callback) {
                    this.stateUsages ||= new StateUsageCache(this.config, this.namespace);
                    const usages = this.stateUsages;
                    this.sendTo(
                        obj.from,
                        obj.command,
                        answerStateUsages(obj.message, lang => usages.get(lang)),
                        obj.callback,
                    );
                }
                break;

            case 'writePgn':
                // the man overboard and the navigation of marine-nav: only the PGNs of pgnsFromAdapters.ts
                this.writePgnFromAdapter(obj);
                break;

            case 'getHealth':
                // admin asks during its check of the system health (common.supportedMessages.health)
                if (obj.callback) {
                    void readHealthInput(this, {
                        config: this.config,
                        anchorAlarm: this.anchorAlarm,
                        substitutes: this.substitutes,
                        // else admin reports the connection, and every value has failed
                        substitutions: this.bus?.isAlive ? this.substitutions : [],
                    })
                        .then(healthFindings)
                        .catch(e => {
                            this.log.warn(`Cannot check the health: ${e?.message ?? e}`);
                            return [];
                        })
                        .then(findings => this.sendTo(obj.from, obj.command, findings, obj.callback));
                }
                break;

            default:
                this.log.warn(`Unknown command: ${obj.command}`);
                break;
        }
    }

    /**
     * Writes a PGN of another adapter to the bus, if it is one that may be written
     *
     * @param obj the message "writePgn"
     */
    private writePgnFromAdapter(obj: ioBroker.Message): void {
        let answer: { ok: true } | { error: string };
        try {
            if (!this.nmeaDriver) {
                throw new Error('no connection to the bus');
            }
            if (!this.pgnRate.take()) {
                throw new Error('too many PGNs in one second');
            }
            // the list of the waypoints of 129285 is a field the type does not know
            const request = checkPgnRequest(obj.message, this.config.simulateAddress || 204);
            this.nmeaDriver.write(request as WritePgnData);
            // the apps see the navigation of marine-nav, and do not navigate at the same time
            this.nmea0183?.onAdapterPgn(request.pgn, request.fields);
            answer = { ok: true };
        } catch (e) {
            answer = { error: (e as Error).message };
            this.log.debug(`writePgn of ${obj.from}: ${answer.error}`);
        }
        if (obj.callback) {
            this.sendTo(obj.from, obj.command, answer, obj.callback);
        }
    }

    /**
     * Up to the development versions of 3.4.3 nmea planned routes and recorded the track (`route.*`, `track.*`);
     * marine-nav does it now and takes over the route at its first start
     */
    private async deleteMovedObjects(): Promise<void> {
        for (const id of ['route', 'track']) {
            try {
                if (await this.getObjectAsync(id)) {
                    await this.delObjectAsync(id, { recursive: true });
                    this.log.info(`Deleted "${id}": the route planner and the track are in the adapter marine-nav now`);
                }
            } catch (e) {
                this.log.warn(`Cannot delete "${id}": ${(e as Error).message}`);
            }
        }
    }

    onUnload(callback: () => void): void {
        try {
            this.autoPilot?.stop();
            this.autoPilot = null;
            this.fusion?.stop();
            this.fusion = null;
            this.bus?.stop();
            this.setState('info.connection', false, true).catch(e =>
                this.log.error(`Cannot set info.connection to false: ${e}`),
            );
            this.signalKServer?.stop();
            this.signalKServer = null;
            this.aisForward?.stop();
            this.aisForward = null;
            this.nmea0183?.stop();
            this.nmea0183 = null;
            this.noForeignLand?.stop();
            this.noForeignLand = null;
            this.addressClaim?.stop();
            this.addressClaim = null;
            this.simulateAddressClaim?.stop();
            this.simulateAddressClaim = null;
            if (this.substituteInterval) {
                this.clearInterval(this.substituteInterval);
                this.substituteInterval = null;
            }
            this.substitutes = null;
            this.anchorAlarm = null;
            this.anchorTracker?.stop();
            this.anchorTracker = null;
            this.nmeaDriver?.stop();
            this.orcaCore?.stop();
            this.orcaCore = null;
            callback();
        } catch {
            callback();
        }
    }
}

if (require.main !== module) {
    // Export the constructor in compact mode
    module.exports = (options: Partial<AdapterOptions>) => new NmeaAdapter(options);
} else {
    // otherwise start the instance directly
    new NmeaAdapter();
}
