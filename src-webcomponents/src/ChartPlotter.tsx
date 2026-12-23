/**
 * The chart plotter as a web component: `<iob-nmea-chart-plotter>` - a sea chart with the boat, and beside it the
 * instruments one needs while steering. It has no native widget.
 *
 * The chart: a street map (or satellite, or a chart of the own) with the depths as colored areas and the sea marks
 * (`charts.ts`), the boat with its heading and its COG vector, the track, the active route, the AIS targets with
 * their vectors and names, range rings and a scale. It follows the boat until it is moved, and again when the boat is
 * moved back into the middle; north up or course up, for the day or for the night. A tap on a ship shows its data with CPA and TCPA, a tap on the water the position,
 * bearing, distance and the depth on the chart.
 *
 * The track has the color of the speed (`track.ts`). On the chart one can plan a route: the adapter finds the way
 * between the waypoints (`routePlan.ts`).
 *
 * With the adapter marine-vision the chart also shows the boats without AIS its camera sees, at the position it
 * estimates, and the data of a boat come with its picture (`vision.ts`).
 *
 * The instruments: depth with its last minutes, SOG, COG, heading, speed through the water, the wind and the way
 * to the waypoint. Water below the safety depth and ships that come too close turn red.
 *
 * The element measures its chart (`ResizeObserver`), against the custom of the other components: the symbols and
 * texts of a chart keep their size when it gets bigger, only the visible part of the world changes.
 */
import type { CSSProperties, JSX, KeyboardEvent, PointerEvent, ReactNode } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import {
    AIS_DETAIL_GROUPS,
    AIS_GROUPS,
    AisTargets,
    DISCOVERY_MS,
    findAisStates,
    type AisTarget,
    type ShipKind,
} from './ais';
import { copyText } from './clipboard';
import { getChartDepth, getCustomSource, getDepthSource, SEAMARKS } from './charts';
import { type ChartColors, CSS, DANGER, DAY, type IconName, ICONS, NIGHT, WIND } from './chartStyles';
import {
    type ChartView,
    formatDistance,
    formatMinutes,
    makeView,
    niceBelow,
    type Pixel,
    type Point,
    polyline,
} from './chartView';
import { type ChartWordKey, getChartWord } from './chartWords';
import { type ChartPlotterSettings, getTag } from './constants';
import { getRoutePoints, type GpxRoute, readGpx, writeGpx } from './gpx';
import { getSatelliteLabel, isSatelliteName, SATELLITE_NAMES, SatelliteLoader, type SatelliteName } from './satellite';
import { Reading, RudderBar, SubstituteSign } from './chartGauge';
import { ShipHull, ShipSymbol } from './ships';
import { Hint } from './Hint';
import type { WordKey } from './i18n';
import { MapTiles, TILE_SOURCES, type TileSource } from './MapTiles';
import {
    AngleUnwrapper,
    type Approach,
    approachPoints,
    beaufort,
    bearingTo,
    type Box,
    closestApproach,
    crossTrack,
    DEG_TO_RAD,
    formatCoordinate,
    formatNum,
    haversine,
    LABEL_HEIGHT,
    LABEL_PLACES,
    M_PER_NM,
    movePoint,
    normDeg,
    pad3,
    placeLabels,
    polar,
    textWidth,
    windDrop,
} from './nautic';
import { NmeaElement, SYSTEM_CONFIG } from './NmeaElement';
import {
    getPilotCommand,
    getStepLabel,
    MODES,
    PILOT_DIAL_CSS,
    PILOT_STEPS,
    PilotDial,
    type PilotValues,
} from './pilotDial';
import { PlanCard, PlannedRoute } from './PlannedRoute';
import { MAX_WAYPOINTS, type PlanPoint, type PlanProblem, RoutePlan } from './routePlan';
import { findOnTrack, loadRecordedTrack, loadTrack, thinTrack, type TrackPoint } from './track';
import { makeTrack, type SpeedTrack, TrackLegend, TrackLine } from './TrackLine';
import { findVisionStates, type Photo, selectVisionStates, type VisionBoat, VisionBoats } from './vision';
import {
    addSample,
    DEFAULT_CLOSE_HAULED,
    DEFAULT_HISTORY_SECONDS,
    getDialAngles,
    type Sample,
    WIND_DIAL_CSS,
    WindDial,
} from './windDial';

const DEFAULTS = {
    rangeNm: 2,
    safetyDepth: 3,
    vectorMinutes: 6,
    staleMinutes: 10,
    cpaNm: 0.5,
    tcpaMinutes: 12,
    trackHours: 4,
} as const;

const MIN_RANGE_NM = 0.03;
const MAX_RANGE_NM = 400;

/** A value the adapter has not repeated for so long is no longer true: it writes every value once a minute */
const MIN_STALE_MS = 90_000;
/** The minutes of the small depth chart */
const DEPTH_WINDOW_MS = 10 * 60_000;
/** Water under the keel (m), where the settings do not say how deep it has to be */
const UNDER_KEEL = 1;
/** So long it says that something was copied */
const COPIED_MS = 2500;
/** Boats without AIS nearer to each other than this (px) are one on the chart */
const SEEN_GAP = 7;
/** So many rows of the data of a ship are short enough for a picture beside them: COG to TCPA */
const PHOTO_ROWS = 5;
/** What is written on the color of the wind */
const WIND_INK = '#0A1B30';
/** Ships slower than this (kn) lie in a harbor or at anchor: no vector, no collision warning */
const MIN_SPEED = 0.5;
/** Farther than this from the finger (px) nothing is hit */
const HIT_RADIUS = 24;
/** A finger that moves less than this (px) taps */
const TAP_TOLERANCE = 8;
/** A chart that is moved so that the boat is closer than this (px) to the middle follows the boat again */
const FOLLOW_RADIUS = 24;
/** At most so many ships show their name, besides the selected and the dangerous ones */
const MAX_LABELS = 40;
/** Size of the names of the ships, px */
const NAME_SIZE = 12;
/** Radius of the ring around a ship that comes too close, px */
const RISK_RING = 20;
/** Values of the history, the newest: at one position per second almost three hours */
const MAX_HISTORY = 10_000;
/** Points of the track that are drawn */
const MAX_TRACK = 2000;
/** What one can choose for the track, hours */
const TRACK_HOURS = [4, 24, 168, 720];
/** So near to the track (px) a tap shows when the boat was there */
const TRACK_RADIUS = 10;
/** And so near to the planned route it is meant */
const ROUTE_RADIUS = 14;
/** The most urgent warnings are written out, the others counted */
const MAX_WARNINGS = 2;
/** What an arrow key moves the chart by, px */
const KEY_STEP = 60;

/** The size of the own boat on the chart, where its type is known: a little larger than the other yachts */
const BOAT_SIZE = 1.6;
/** The hull of the boat, the bow up, where its type is unknown */
const BOAT_PATH = 'M 0 -22 C 8 -12 10 0 9 15 Q 0 19 -9 15 C -10 0 -8 -12 0 -22 Z';

type PlotterWord = WordKey | ChartWordKey;
type LayerName = 'depths' | 'seamarks' | 'ais' | 'seen' | 'route' | 'track' | 'wind' | 'rings';
type MapName = 'chart' | 'street' | 'satellite';
type DialName = 'wind' | 'autopilot';
/** The autopilot has to report a mode within this time after it was asked for it */
const MODE_TIMEOUT_MS = 5_000;
/** The chart says so long that it did not */
const MODE_FAILED_MS = 10_000;
/** The position of the boat or the one that was tapped on the chart */
type CopySource = 'boat' | 'point';

const LAYER_WORDS: [LayerName, PlotterWord][] = [
    ['depths', 'depths'],
    ['seamarks', 'seamarks'],
    ['ais', 'aisTargets'],
    ['seen', 'boatsWithoutAis'],
    ['route', 'route'],
    ['track', 'track'],
    ['wind', 'wind'],
    ['rings', 'rangeRings'],
];

interface Waypoint extends Point {
    id: number;
    name: string;
}

type Selection =
    | { kind: 'ship'; mmsi: string }
    /** A boat without AIS that marine-vision sees */
    | { kind: 'seen'; key: string }
    /** The depth of the chart: undefined while it is asked for; `passed`: the boat was here */
    | ({ kind: 'point'; depth?: number | null; passed?: TrackPoint } & Point);

/** The values of the boat that can be substitutes */
type BoatValue = 'pos' | 'heading' | 'cog' | 'sog' | 'stw' | 'depth' | 'tws' | 'aws' | 'twd';

/** The values of the boat at the moment of drawing; null: unknown or too old */
interface Boat {
    /** The values whose sensor failed: they come from elsewhere */
    substitutes: Set<BoatValue>;
    pos: Point | null;
    heading: number | null;
    cog: number | null;
    sog: number | null;
    stw: number | null;
    depth: number | null;
    awa: number | null;
    aws: number | null;
    twa: number | null;
    tws: number | null;
    twd: number | null;
    /** Degrees, positive to starboard */
    rudder: number | null;
}

/** What the boat is, as far as the adapter knows */
interface Hull {
    /** undefined: unknown */
    kind?: ShipKind;
    /** m */
    length?: number;
    beam?: number;
    draft?: number;
}

/** Another ship, seen from the boat */
interface Ship {
    target: AisTarget;
    approach: Approach | null;
    /** It comes too close */
    risk: boolean;
}

/** The values that may be substitutes, and the states they are read from */
const SUBSTITUTE_IDS: [BoatValue, string[]][] = [
    ['heading', ['vesselHeading.headingTrue']],
    ['cog', ['cogSogRapidUpdate.cogTrue']],
    ['sog', ['cogSogRapidUpdate.sog']],
    ['stw', ['speed.speedWaterReferenced']],
    ['depth', ['waterDepth.waterDepthTrue', 'waterDepth.depth']],
    ['tws', ['windData.windSpeedTrue']],
    ['aws', ['windData.windSpeedApparent']],
    ['twd', ['windData.windDirectionTrue']],
];

/** A ship on the visible part of the chart */
interface DrawnShip extends Ship {
    at: Pixel;
}

/** The way to the active waypoint */
interface Navigation {
    waypoints: Waypoint[];
    /** The index of the active waypoint in `waypoints`, -1 if it is not in the list */
    active: number;
    destination: Waypoint;
    routeName: string;
    /** NM */
    distance: number | null;
    bearing: number | null;
    /** Meters, positive to the right of the leg; the side is only known if `xteSide` */
    xte: number | null;
    xteSide: boolean;
    /** Minutes at the speed towards the waypoint */
    minutes: number | null;
}

/** How far a place is from a line, px */
function getLineDistance(at: Pixel, line: Pixel[]): number {
    let nearest = Infinity;
    for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const length = dx * dx + dy * dy;
        const t = length ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / length)) : 0;
        nearest = Math.min(nearest, Math.hypot(a.x + t * dx - at.x, a.y + t * dy - at.y));
    }
    return nearest;
}

function Icon({ path }: { path: string }): JSX.Element {
    return (
        <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path d={path} />
        </svg>
    );
}

function Cell(props: {
    name: ReactNode;
    value: string;
    unit?: string;
    className?: string;
    /** The sensor failed, the value comes from elsewhere */
    substitute?: boolean;
}): JSX.Element {
    return (
        <div className={`cell ${props.className || ''}`}>
            <div className="name">{props.name}</div>
            <div className="num">
                {props.substitute ? <SubstituteSign /> : null}
                {props.value}
                {props.unit ? <small>{props.unit}</small> : null}
            </div>
        </div>
    );
}

/** A distance in NM; meters below 0.1 NM */
function DistanceCell(props: { name: string; nm: number | null; comma: boolean; prefix?: string }): JSX.Element {
    const [value, unit] = formatDistance(props.nm, props.comma).split(' ');
    return (
        <Cell
            name={props.name}
            value={`${props.prefix || ''}${value}`}
            unit={unit}
        />
    );
}

/** The time of day; with the date if it is not today */
function formatTime(time: number): string {
    const date = new Date(time);
    const clock = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    return date.toDateString() === new Date().toDateString()
        ? clock
        : `${date.toLocaleDateString([], { day: '2-digit', month: '2-digit' })} ${clock}`;
}

let uidCounter = 0;

class NmeaChartPlotterElement extends NmeaElement<ChartPlotterSettings> {
    /** The IDs of the gradients of the dials */
    readonly #uid = `nmea-chart-${++uidCounter}`;

    readonly #unwrapper = new AngleUnwrapper();

    readonly #ais = new AisTargets();

    #aisIds: string[] = [];

    #aisInstance = '';

    /** The boats marine-vision sees with its camera, and their pictures */
    readonly #vision = new VisionBoats();

    /** The states of all instances of marine-vision */
    #foundVision: string[] = [];

    /** The picture in the card is large */
    #isPhotoLarge = false;

    /** For which socket and instance the AIS states were looked for */
    #discoveredSocket: unknown = null;

    #discoveredInstance = '';

    #discoveryTimer: ReturnType<typeof setInterval> | null = null;

    /** The size of the chart in px, 0 until it is measured */
    #box = { w: 0, h: 0 };

    #chart: SVGSVGElement | null = null;

    #observer: ResizeObserver | null = null;

    /** The middle of the chart; null: it follows the boat */
    #center: Point | null = null;

    /** How the chart was drawn last, for the fingers on it */
    #view: ChartView | null = null;

    /** Chosen on the chart; null or undefined: as in the settings */
    #range: number | null = null;

    #courseUp: boolean | null = null;

    #night: boolean | null = null;

    #compact: boolean | null = null;

    #dial: DialName | null = null;

    /** The mode the autopilot reported last. A command in the state, which it did not confirm yet, is no mode */
    #mode: number | null = null;

    /** The mode it was asked for, until it reports it; `isLate`: it did not */
    #modeRequest: { mode: number; isLate: boolean } | null = null;

    #modeTimer: ReturnType<typeof setTimeout> | undefined;

    #map: MapName | null = null;

    /** Which satellite pictures, chosen in the menu */
    #satellite: SatelliteName | null = null;

    /** The satellite pictures come from the adapter, which keeps them */
    readonly #satellites = new SatelliteLoader(
        () =>
            this.socket && this.settings.instance ? { socket: this.socket, instance: this.settings.instance } : null,
        () => this.#draw(),
    );

    readonly #layers: Partial<Record<LayerName, boolean>> = {};

    #menuOpen = false;

    #selection: Selection | null = null;

    /** The position that was just copied, and whether it worked */
    #copied: { of: CopySource; ok: boolean } | null = null;

    #copiedTimer: ReturnType<typeof setTimeout> | undefined;

    /** The ships as they were drawn last */
    #drawnShips: { mmsi: string; at: Pixel }[] = [];
    /** And the boats without AIS */
    #drawnSeen: { key: string; at: Pixel }[] = [];
    /** Where the names of the ships stand (index of LABEL_PLACES), so that they do not jump from drawing to drawing */
    #labelPlaces = new Map<string, number>();

    #track: TrackPoint[] = [];

    #trackOf = '';

    #trackLoaded = '';

    /** Chosen in the menu, hours; null: as in the settings */
    #trackHours: number | null = null;

    /** The route the user plans */
    readonly #plan = new RoutePlan(json => {
        this.setState(`${this.settings.instance}.route.waypoints`, json).catch(() => {
            // the user may not write states: the waypoints of the adapter come back
        });
    });

    /** A tap on the chart sets a waypoint */
    #isPlanning = false;

    /** The waypoint that was tapped */
    #planned: number | null = null;

    /** What the finger holds: a waypoint, or the line in front of this one, where a new one comes */
    #grabbed: { index: number; isNew: boolean } | null = null;

    /** The next of the problems of the route to show */
    #shownProblem = 0;

    /** The routes of a GPX file, one of which the user chooses */
    #gpxChoice: GpxRoute[] | null = null;

    /** Why a route did not go into the planner */
    #planNote: string | null = null;

    #depths: { ts: number; depth: number }[] = [];

    /** The apparent wind of the last minute */
    #windHistory: Sample[] = [];

    readonly #waypoints = new Map<number, Waypoint & { ts: number }>();

    #waypointsOf = '';

    /** How far the clock of this device is ahead of the clock of ioBroker, ms */
    #clockOffset = 0;

    /** The time stamp of the newest value */
    #newest = 0;

    /** The time on the clock of ioBroker */
    #now = Date.now();

    readonly #pointers = new Map<number, Pixel>();

    #gesture: { start: Pixel; moved: boolean } | null = null;

    #frame = 0;

    constructor() {
        super(`${CSS}${WIND_DIAL_CSS}${PILOT_DIAL_CSS}`);
        // many targets: draw at most 4 times a second. The fingers on the chart draw on their own
        this.throttleMs = 250;
        this.tickMs = 5_000;
    }

    override connectedCallback(): void {
        super.connectedCallback();
        this.#discoveryTimer ||= setInterval(() => void this.#discover(), DISCOVERY_MS);
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback();
        if (this.#discoveryTimer) {
            clearInterval(this.#discoveryTimer);
            this.#discoveryTimer = null;
        }
        clearTimeout(this.#copiedTimer);
        this.#copied = null;
        clearTimeout(this.#modeTimer);
        this.#satellites.clear();
        this.#modeRequest = null;
        cancelAnimationFrame(this.#frame);
        this.#frame = 0;
        this.#pointers.clear();
        this.#discoveredSocket = null;
    }

    protected override word(key: PlotterWord): string {
        return getChartWord(this.systemLang, key) ?? super.word(key as WordKey);
    }

    protected override getObjectIds(settings: ChartPlotterSettings): (string | undefined)[] {
        // the instance: how often the adapter repeats a value that does not change
        return [SYSTEM_CONFIG, settings.instance ? `system.adapter.${settings.instance}` : undefined];
    }

    protected override getStateIds(settings: ChartPlotterSettings): string[] {
        const instance = settings.instance;
        if (!instance) {
            return [];
        }
        return [
            // the instance: written every 15 seconds, so it also tells the time on the clock of ioBroker
            `system.adapter.${instance}.alive`,
            ...[
                'info.connection',
                'info.boatName',
                'info.boatType',
                'info.catamaran',
                'info.length',
                'info.beam',
                'info.draft',
                'gnssPositionData.latitude',
                'gnssPositionData.longitude',
                'positionRapidUpdate.latitude',
                'positionRapidUpdate.longitude',
                'vesselHeading.headingTrue',
                'seatalkPilotHeading.headingMagneticTrue',
                'cogSogRapidUpdate.cogTrue',
                'cogSogRapidUpdate.cog',
                'cogSogRapidUpdate.sog',
                'speed.speedWaterReferenced',
                'waterDepth.waterDepthTrue',
                'waterDepth.depth',
                'windData.windAngleApparent',
                'windData.windSpeedApparent',
                'windData.windAngleTrue',
                'windData.windSpeedTrue',
                'windData.windDirectionTrue',
                'rudder.position',
                'autoPilot.available',
                'autoPilot.state',
                'autoPilot.heading',
                'autoPilot.windAngle',
                'navigationData.destinationLatitude',
                'navigationData.destinationLongitude',
                'navigationData.destinationWaypointNumber',
                'crossTrackError.xte',
                'navigationRouteWpInformation.routeName',
                'navigationRouteWpInformation.list',
                'route.waypoints',
                'route.path',
                'route.status',
                'track.recording',
            ].map(name => `${instance}.${name}`),
            ...(this.#aisInstance === instance ? this.#aisIds : []),
            ...this.#visionIds,
        ];
    }

    /** The settings of the instance; empty if they are not there or may not be read */
    get #native(): { updateAtLeastEveryMs?: unknown; visionInstance?: unknown } {
        return this.objects[`system.adapter.${this.settings.instance}`]?.native || {};
    }

    /** The states of the instances of marine-vision that are chosen in the settings of nmea */
    get #visionIds(): string[] {
        return selectVisionStates(this.#foundVision, this.#native.visionInstance);
    }

    /**
     * Looks for the AIS states below the channels of the adapter, and for marine-vision. Each on its own: the AIS
     * targets do not wait for marine-vision, which may not be there at all.
     */
    async #discover(): Promise<void> {
        const socket = this.socket;
        const instance = this.settings.instance;
        if (!socket || !instance) {
            return;
        }
        const isCurrent = (): boolean => socket === this.socket && instance === this.settings.instance;
        // the base class asks `getStateIds()` again when the settings are set
        const subscribe = (): void => {
            const settings = this.settings;
            this.settings = settings;
        };
        await Promise.all([
            findAisStates(socket, instance, [...AIS_GROUPS, ...AIS_DETAIL_GROUPS]).then(ids => {
                if (isCurrent() && (instance !== this.#aisInstance || ids.join() !== this.#aisIds.join())) {
                    this.#aisIds = ids;
                    this.#aisInstance = instance;
                    subscribe();
                }
            }),
            findVisionStates(socket).then(ids => {
                if (isCurrent() && ids.join() !== this.#foundVision.join()) {
                    this.#foundVision = ids;
                    subscribe();
                }
            }),
        ]);
    }

    /** Draws with the next frame, not in the rhythm of the bus: a finger moves the chart */
    #draw(): void {
        this.#frame ||= requestAnimationFrame(() => {
            this.#frame = 0;
            if (this.isConnected) {
                const throttle = this.throttleMs;
                this.throttleMs = 0;
                this.render();
                this.throttleMs = throttle;
            }
        });
    }

    readonly #setChart = (chart: SVGSVGElement | null): void => {
        this.#observer?.disconnect();
        this.#observer = null;
        this.#chart?.removeEventListener('wheel', this.#onWheel);
        this.#chart = chart;
        if (chart) {
            this.#observer = new ResizeObserver(entries => {
                const { width, height } = entries[0].contentRect;
                if (width !== this.#box.w || height !== this.#box.h) {
                    this.#box = { w: width, h: height };
                    this.#draw();
                }
            });
            this.#observer.observe(chart);
            // React listens passively: the page would scroll as well
            chart.addEventListener('wheel', this.#onWheel, { passive: false });
        }
    };

    // ---- the values -------------------------------------------------------------------------------------------

    get #safetyDepth(): number {
        const { draft } = this.#hull;
        return this.settings.safetyDepth || (draft ? draft + UNDER_KEEL : DEFAULTS.safetyDepth);
    }

    /** The type and the size of the boat: they do not get old */
    get #hull(): Hull {
        const { instance } = this.settings;
        const size = (name: string): number | undefined => this.num(`${instance}.info.${name}`) || undefined;
        const type = this.states[`${instance}.info.boatType`]?.val;
        const isCatamaran = !!this.states[`${instance}.info.catamaran`]?.val;
        let kind: ShipKind | undefined;
        if (type === 'motor') {
            kind = isCatamaran ? 'motorCat' : 'motor';
        } else if (type === 'sail' || isCatamaran) {
            kind = isCatamaran ? 'sailCat' : 'sail';
        }
        return { kind, length: size('length'), beam: size('beam'), draft: size('draft') };
    }

    get #vectorHours(): number {
        return (this.settings.vectorMinutes || DEFAULTS.vectorMinutes) / 60;
    }

    /** The clock of ioBroker: a tablet on board may be minutes off, and every value would look too old */
    #updateClock(): void {
        const local = Date.now();
        for (const [id, state] of Object.entries(this.states)) {
            // marine-vision may run on another host, with another clock
            if (state && state.ts > this.#newest && !this.#foundVision.includes(id)) {
                // it was written just now, or not long before the element was opened
                this.#newest = state.ts;
                this.#clockOffset = local - state.ts;
            }
        }
        this.#now = local - this.#clockOffset;
    }

    get #staleMs(): number {
        const every = Number(this.#native.updateAtLeastEveryMs);
        return Math.max(MIN_STALE_MS, Number.isFinite(every) ? every * 1.5 : 0);
    }

    #isOff(id: string): boolean {
        const state = this.states[id];
        return !!state && !state.val;
    }

    /** The instance does not run */
    get #isStopped(): boolean {
        return this.#isOff(`system.adapter.${this.settings.instance}.alive`);
    }

    /** The instance does not run or the bus is silent: what it measured is not true any more */
    get #isSilent(): boolean {
        return this.#isStopped || this.#isOff(`${this.settings.instance}.info.connection`);
    }

    /** The state of the instance, null if it is too old. Without the bus only the substitute values are current */
    #fresh(id: string): ioBroker.State | null {
        const fullId = `${this.settings.instance}.${id}`;
        const state = this.#isSilent && (this.#isStopped || !this.isSubstitute(fullId)) ? null : this.states[fullId];
        return state && this.#now - state.ts <= this.#staleMs ? state : null;
    }

    /** The first of these values that is known and not too old */
    #value(...ids: string[]): number | null {
        for (const id of ids) {
            const val = this.#fresh(id) ? this.num(`${this.settings.instance}.${id}`) : null;
            if (val !== null) {
                return val;
            }
        }
        return null;
    }

    #getPosition(channel: string): (Point & { ts: number }) | null {
        const lat = this.#value(`${channel}.latitude`);
        const lon = this.#value(`${channel}.longitude`);
        return lat !== null && lon !== null && (lat || lon)
            ? { lat, lon, ts: this.#fresh(`${channel}.latitude`)?.ts || 0 }
            : null;
    }

    #getBoat(): Boat {
        const gnss = this.#getPosition('gnssPositionData');
        const rapid = this.#getPosition('positionRapidUpdate');
        const heading = this.#value('vesselHeading.headingTrue', 'seatalkPilotHeading.headingMagneticTrue');
        const pos = rapid && (!gnss || rapid.ts >= gnss.ts) ? rapid : gnss;
        const twa = this.#value('windData.windAngleTrue');
        const substitutes = new Set<BoatValue>();
        if (pos && pos === gnss && this.isSubstitute(`${this.settings.instance}.gnssPositionData.latitude`)) {
            substitutes.add('pos');
        }
        for (const [name, ids] of SUBSTITUTE_IDS) {
            // the one of them that is shown
            const id = ids.find(id => this.#value(id) !== null);
            if (id && this.isSubstitute(`${this.settings.instance}.${id}`)) {
                substitutes.add(name);
            }
        }
        return {
            substitutes,
            pos,
            heading,
            cog: this.#value('cogSogRapidUpdate.cogTrue', 'cogSogRapidUpdate.cog'),
            sog: this.#value('cogSogRapidUpdate.sog'),
            stw: this.#value('speed.speedWaterReferenced'),
            depth: this.#value('waterDepth.waterDepthTrue', 'waterDepth.depth'),
            awa: this.#value('windData.windAngleApparent'),
            aws: this.#value('windData.windSpeedApparent'),
            twa,
            tws: this.#value('windData.windSpeedTrue'),
            twd:
                this.#value('windData.windDirectionTrue') ??
                (twa !== null && heading !== null ? normDeg(heading + twa) : null),
            rudder: this.#value('rudder.position'),
        };
    }

    /** What the autopilot does. The adapter writes it only when it changes: it does not get old while the bus delivers */
    #getPilot(boat: Boat): PilotValues {
        const get = (name: string): number | null =>
            this.#isSilent ? null : this.num(`${this.settings.instance}.autoPilot.${name}`);
        const state = this.states[`${this.settings.instance}.autoPilot.state`];
        if (!state || state.ack) {
            this.#mode = get('state');
        } else if (this.#isSilent) {
            this.#mode = null;
        }
        if (this.#modeRequest?.mode === this.#mode) {
            clearTimeout(this.#modeTimer);
            this.#modeRequest = null;
        }
        return {
            mode: this.#mode,
            locked: get('heading'),
            windAngle: get('windAngle'),
            heading: boat.heading,
            awa: boat.awa,
            rudder: boat.rudder,
            stw: boat.stw,
            sog: boat.sog,
        };
    }

    /**
     * There is an autopilot and it is switched on. While the bus is silent nobody can steer with it; only one that was
     * steering before stays: it goes on, and the crew looks for it.
     */
    get #hasPilot(): boolean {
        const { instance } = this.settings;
        const mode = this.num(`${instance}.autoPilot.state`);
        if (mode === null || this.states[`${instance}.autoPilot.available`]?.val === false) {
            return false;
        }
        return !this.#isSilent || mode > 0;
    }

    #updateWind(boat: Boat): void {
        this.#windHistory = addSample(
            this.#windHistory,
            boat.awa,
            this.#fresh('windData.windAngleApparent')?.ts || 0,
            this.#now,
            DEFAULT_HISTORY_SECONDS,
        );
    }

    #updateDepths(boat: Boat): void {
        const last = this.#depths[this.#depths.length - 1];
        if (boat.depth !== null && (!last || this.#now - last.ts >= 2000)) {
            this.#depths.push({ ts: this.#now, depth: boat.depth });
        }
        const start = this.#now - DEPTH_WINDOW_MS;
        if (this.#depths.length && this.#depths[0].ts < start) {
            this.#depths = this.#depths.filter(d => d.ts >= start);
        }
    }

    get #trackMs(): number {
        return (this.#trackHours ?? this.settings.trackHours ?? DEFAULTS.trackHours) * 3_600_000;
    }

    /** The adapter records the track, or could: an older one does not know the state */
    get #recording(): boolean | null {
        const state = this.states[`${this.settings.instance}.track.recording`];
        return state && state.val !== null ? !!state.val : null;
    }

    /**
     * The track: what the adapter recorded, before that the default history instance, if it logs the position, and
     * the way since the element is shown
     */
    #updateTrack(boat: Boat): void {
        const instance = this.settings.instance || '';
        if (this.#trackOf !== instance) {
            this.#trackOf = instance;
            this.#track = [];
        }
        if (boat.pos) {
            const last = this.#track[this.#track.length - 1];
            // a boat in the harbor makes no track
            if (!last || haversine(last.lat, last.lon, boat.pos.lat, boat.pos.lon) >= 5) {
                this.#track.push({ lat: boat.pos.lat, lon: boat.pos.lon, ts: this.#now, sog: boat.sog });
                if (this.#track.length > 2 * MAX_TRACK) {
                    this.#track = thinTrack(this.#track, MAX_TRACK);
                }
            }
        }
        const windowMs = this.#trackMs;
        const start = this.#now - windowMs;
        if (this.#track.length && this.#track[0].ts < start) {
            this.#track = this.#track.filter(p => p.ts >= start);
        }
        const history = this.defaultHistory;
        const hasHistory =
            !!history &&
            !!this.objects[`${instance}.gnssPositionData.latitude`] &&
            !!this.objects[`${instance}.gnssPositionData.longitude`];
        const isRecorded = this.#recording !== null;
        const key = [instance, isRecorded, hasHistory ? history : '', windowMs].join('|');
        if (windowMs && (isRecorded || hasHistory) && this.#trackLoaded !== key) {
            this.#trackLoaded = key;
            void this.#loadTrack(isRecorded, hasHistory ? history : '', windowMs).then(points => {
                if (points.length && this.#trackLoaded === key) {
                    const first = this.#track.find(p => p.ts > points[points.length - 1].ts)?.ts ?? Infinity;
                    this.#track = [...points, ...this.#track.filter(p => p.ts >= first)];
                    this.#draw();
                }
            });
        }
    }

    async #loadTrack(isRecorded: boolean, history: string, windowMs: number): Promise<TrackPoint[]> {
        const { instance } = this.settings;
        // on the clock of ioBroker
        const end = this.#now;
        const recorded =
            (isRecorded &&
                (await loadRecordedTrack(this.socket, instance || '', end - windowMs, end + 60_000, MAX_TRACK))) ||
            [];
        const latId = `${instance}.gnssPositionData.latitude`;
        const lonId = `${instance}.gnssPositionData.longitude`;
        const older = history
            ? await loadTrack(this.socket, history, this.objects, latId, lonId, windowMs, MAX_HISTORY)
            : null;
        const first = recorded[0]?.ts ?? Infinity;
        return [...thinTrack(older?.filter(p => p.ts < first && (p.lat || p.lon)) || [], MAX_TRACK), ...recorded];
    }

    #updatePlan(): void {
        const value = (name: string): unknown => this.states[`${this.settings.instance}.route.${name}`]?.val;
        this.#plan.update(value('waypoints'), value('path'), value('status'));
        if (this.#planned !== null && this.#planned >= this.#plan.waypoints.length) {
            this.#planned = null;
        }
    }

    /** The adapter plans routes: an older one does not know the state */
    get #canPlan(): boolean {
        return typeof this.states[`${this.settings.instance}.route.waypoints`]?.val === 'string';
    }

    get #routeName(): string {
        const state = this.#fresh('navigationRouteWpInformation.routeName');
        return typeof state?.val === 'string' ? state.val.trim() : '';
    }

    /** The waypoints of the route; a telegram may carry only some of them */
    #updateWaypoints(): void {
        const state = this.#fresh('navigationRouteWpInformation.list');
        const of = `${this.settings.instance}|${this.#routeName}`;
        if (of !== this.#waypointsOf) {
            this.#waypointsOf = of;
            this.#waypoints.clear();
        }
        let list: unknown = state?.val;
        if (typeof list === 'string') {
            try {
                list = JSON.parse(list);
            } catch {
                list = null;
            }
        }
        if (state && Array.isArray(list)) {
            for (const item of list as Record<string, unknown>[]) {
                if (
                    typeof item?.wpId === 'number' &&
                    typeof item.wpLatitude === 'number' &&
                    typeof item.wpLongitude === 'number'
                ) {
                    this.#waypoints.set(item.wpId, {
                        id: item.wpId,
                        name: typeof item.wpName === 'string' ? item.wpName.trim() : '',
                        lat: item.wpLatitude,
                        lon: item.wpLongitude,
                        ts: state.ts,
                    });
                }
            }
        }
        for (const [id, waypoint] of this.#waypoints) {
            if (this.#now - waypoint.ts > this.#staleMs) {
                this.#waypoints.delete(id);
            }
        }
    }

    #getNavigation(boat: Boat): Navigation | null {
        this.#updateWaypoints();
        const lat = this.#value('navigationData.destinationLatitude');
        const lon = this.#value('navigationData.destinationLongitude');
        if (lat === null || lon === null) {
            return null;
        }
        const waypoints: Waypoint[] = [...this.#waypoints.values()].sort((a, b) => a.id - b.id);
        const number = this.#value('navigationData.destinationWaypointNumber');
        // the number may count differently than the list: the position decides
        const isHere = (w: Waypoint): boolean => haversine(w.lat, w.lon, lat, lon) <= 50;
        let active = waypoints.findIndex(w => w.id === number && isHere(w));
        if (active < 0) {
            active = waypoints.findIndex(isHere);
        }
        const destination = active < 0 ? { id: number ?? 0, name: '', lat, lon } : waypoints[active];
        const from = active > 0 ? waypoints[active - 1] : null;
        const { pos, sog, cog } = boat;
        const distance = pos ? haversine(pos.lat, pos.lon, lat, lon) / M_PER_NM : null;
        const bearing = pos ? bearingTo(pos.lat, pos.lon, lat, lon) : null;
        const speed =
            sog !== null && cog !== null && bearing !== null ? sog * Math.cos((cog - bearing) * DEG_TO_RAD) : 0;
        return {
            waypoints,
            active,
            destination,
            routeName: waypoints.length ? this.#routeName : '',
            distance,
            bearing,
            xte: from && pos ? crossTrack(from, destination, pos) : this.#value('crossTrackError.xte'),
            xteSide: !!from && !!pos,
            minutes: distance !== null && speed > 0.3 ? (distance / speed) * 60 : null,
        };
    }

    /** The other ships with their closest approach, the most urgent first */
    #getShips(boat: Boat): Ship[] {
        const settings = this.settings;
        const staleMinutes = settings.staleMinutes || DEFAULTS.staleMinutes;
        this.#ais.update(
            this.#aisIds,
            this.states,
            id => {
                const name = this.objects[id]?.common?.name;
                return name ? this.text(name) : '';
            },
            staleMinutes,
            this.#now,
        );
        const cpaLimit = settings.cpaNm ?? DEFAULTS.cpaNm;
        const tcpaLimit = settings.tcpaMinutes ?? DEFAULTS.tcpaMinutes;
        const ships: Ship[] = [];
        for (const target of this.#ais.targets.values()) {
            const age = Math.max(0, this.#now - target.lastSeen);
            if (target.own || age > staleMinutes * 60_000) {
                continue;
            }
            let approach: Approach | null = null;
            if (boat.pos) {
                // the last report may be minutes old: where the ship is by now
                const moved = Number.isFinite(target.cog) ? (target.sog * M_PER_NM * age) / 3_600_000 : 0;
                approach = closestApproach(
                    { ...boat.pos, cog: boat.cog, sog: boat.sog },
                    { ...movePoint(target.lat, target.lon, target.cog || 0, moved), cog: target.cog, sog: target.sog },
                );
            }
            const risk =
                target.cls !== 'AtoN' &&
                target.sog >= MIN_SPEED &&
                approach !== null &&
                approach.cpa !== null &&
                approach.tcpa !== null &&
                approach.cpa <= cpaLimit &&
                approach.tcpa <= tcpaLimit;
            ships.push({ target, approach, risk });
        }
        return ships.sort((a, b) =>
            a.risk && b.risk ? (a.approach?.tcpa ?? 0) - (b.approach?.tcpa ?? 0) : Number(b.risk) - Number(a.risk),
        );
    }

    /** The boats without AIS, the ones the camera sees at the moment first */
    #getSeen(ships: Ship[]): VisionBoat[] {
        const staleMs = (this.settings.staleMinutes || DEFAULTS.staleMinutes) * 60_000;
        this.#vision.update(this.#visionIds, this.states, this.#now, staleMs);
        const shown = new Set(ships.map(({ target }) => target.mmsi));
        return this.#vision.getEstimated(mmsi => shown.has(mmsi)).sort((a, b) => b.seen - a.seen);
    }

    #getShipName(target: AisTarget): string {
        return this.#ais.details.get(target.mmsi)?.name || target.name || target.mmsi;
    }

    // ---- fingers, wheel and keys ------------------------------------------------------------------------------

    get #rangeNm(): number {
        return this.#range ?? (this.settings.rangeNm || DEFAULTS.rangeNm);
    }

    #isLayerOn(name: LayerName): boolean {
        const settings = this.settings;
        const configured: Record<LayerName, boolean> = {
            depths: settings.showDepths ?? true,
            seamarks: settings.showSeamarks ?? true,
            ais: settings.showAis ?? true,
            seen: true,
            route: true,
            track: true,
            wind: settings.showWind ?? true,
            rings: settings.showRings ?? false,
        };
        return this.#layers[name] ?? configured[name];
    }

    #toPixel(e: { clientX: number; clientY: number }): Pixel {
        const rect = this.#chart?.getBoundingClientRect();
        if (!rect?.width || !rect.height) {
            return { x: 0, y: 0 };
        }
        // a host may show its page scaled
        return {
            x: ((e.clientX - rect.left) * this.#box.w) / rect.width,
            y: ((e.clientY - rect.top) * this.#box.h) / rect.height,
        };
    }

    /** The next move counts from this place, even before the chart is drawn */
    #setCenter(view: ChartView, center: Point, rangeNm: number): void {
        this.#center = { lat: Math.max(-84, Math.min(84, center.lat)), lon: center.lon };
        this.#view = makeView(view.w, view.h, this.#center, rangeNm, view.rotation, view.courseUp);
    }

    /**
     * Another range
     *
     * @param factor below 1: closer
     * @param at the point that stays where it is; while the chart follows the boat, the boat stays
     */
    #zoom(factor: number, at?: Pixel): void {
        const view = this.#view;
        const range = Math.max(MIN_RANGE_NM, Math.min(MAX_RANGE_NM, this.#rangeNm * factor));
        if (view && at && this.#center) {
            const next = makeView(view.w, view.h, view.toEarth(at), range, view.rotation, view.courseUp);
            // the point is in the middle now: move the chart until it is below the finger again
            this.#setCenter(view, next.toEarth({ x: 2 * view.cx - at.x, y: 2 * view.cy - at.y }), range);
        }
        this.#range = range;
        this.#draw();
    }

    /** Moves the chart; it does not follow the boat any more */
    #pan(dx: number, dy: number): void {
        const view = this.#view;
        if (view) {
            this.#setCenter(view, view.toEarth({ x: view.cx - dx, y: view.cy - dy }), this.#rangeNm);
            this.#draw();
        }
    }

    /** The chart was moved and the boat is in the middle again: from now on the chart follows it */
    #followIfCentered(): void {
        const view = this.#view;
        const pos = view && this.#center ? this.#getBoat().pos : null;
        if (view && pos) {
            const at = view.toScreen(pos);
            if (Math.hypot(at.x - view.cx, at.y - view.cy) < FOLLOW_RADIUS) {
                this.#center = null;
                this.#draw();
            }
        }
    }

    readonly #onWheel = (e: WheelEvent): void => {
        if (!this.editMode) {
            e.preventDefault();
            this.#zoom(2 ** (Math.max(-100, Math.min(100, e.deltaY)) / 250), this.#toPixel(e));
            this.#followIfCentered();
        }
    };

    readonly #onPointerDown = (e: PointerEvent<SVGSVGElement>): void => {
        if (e.pointerType === 'mouse' && e.button) {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        const at = this.#toPixel(e);
        this.#pointers.set(e.pointerId, at);
        this.#gesture = { start: at, moved: this.#pointers.size > 1 };
        // two fingers move the chart, not a waypoint
        this.#plan.cancelDrag();
        this.#grabbed = this.#isPlanning && this.#pointers.size === 1 ? this.#findPlanned(at) : null;
        if (this.#menuOpen) {
            // this tap only closes the menu
            this.#menuOpen = false;
            this.#gesture.moved = true;
            this.#draw();
        }
    };

    readonly #onPointerMove = (e: PointerEvent<SVGSVGElement>): void => {
        const last = this.#pointers.get(e.pointerId);
        const gesture = this.#gesture;
        if (!last || !gesture) {
            return;
        }
        const at = this.#toPixel(e);
        if (!gesture.moved && Math.hypot(at.x - gesture.start.x, at.y - gesture.start.y) < TAP_TOLERANCE) {
            return;
        }
        gesture.moved = true;
        this.#pointers.set(e.pointerId, at);
        const other = [...this.#pointers].find(([id]) => id !== e.pointerId)?.[1];
        if (other) {
            const before = Math.hypot(last.x - other.x, last.y - other.y);
            const after = Math.hypot(at.x - other.x, at.y - other.y);
            if (before > 10 && after > 10) {
                this.#zoom(before / after, { x: (at.x + other.x) / 2, y: (at.y + other.y) / 2 });
            }
        } else if (this.#grabbed && this.#view) {
            const { index, isNew } = this.#grabbed;
            const point = this.#view.toEarth(at);
            const waypoints = isNew
                ? this.#plan.insert(index, point)
                : this.#plan.waypoints.map((waypoint, i) => (i === index ? { ...waypoint, ...point } : waypoint));
            this.#grabbed.isNew = false;
            this.#planned = index;
            this.#plan.drag(waypoints);
            this.#draw();
        } else {
            this.#pan(at.x - last.x, at.y - last.y);
        }
    };

    readonly #onPointerUp = (e: PointerEvent<SVGSVGElement>): void => {
        const known = this.#pointers.delete(e.pointerId);
        if (this.#pointers.size) {
            return;
        }
        const gesture = this.#gesture;
        const grabbed = this.#grabbed;
        this.#gesture = null;
        this.#grabbed = null;
        if (e.type !== 'pointerup') {
            this.#plan.cancelDrag();
            this.#draw();
        } else if (known && gesture?.moved) {
            this.#plan.drop();
            if (!grabbed) {
                this.#followIfCentered();
            }
        } else if (known && gesture) {
            this.#tap(gesture.start);
        }
    };

    /** What of the planned route is below the finger */
    #findPlanned(at: Pixel): { index: number; isNew: boolean } | null {
        const view = this.#view;
        if (!view) {
            return null;
        }
        const { waypoints, legs } = this.#plan;
        let distance = HIT_RADIUS;
        let index = -1;
        waypoints.forEach((waypoint, i) => {
            const p = view.toScreen(waypoint);
            const d = Math.hypot(p.x - at.x, p.y - at.y);
            if (d < distance) {
                distance = d;
                index = i;
            }
        });
        if (index >= 0) {
            return { index, isNew: false };
        }
        index = legs.findIndex(leg => getLineDistance(at, leg.points.map(view.toScreen)) < ROUTE_RADIUS);
        return index < 0 ? null : { index: index + 1, isNew: true };
    }

    /** A tap while a route is planned: selects a waypoint, or sets another one */
    #tapPlan(at: Pixel): void {
        const view = this.#view;
        if (!view) {
            return;
        }
        const hit = this.#findPlanned(at);
        if (hit && !hit.isNew) {
            this.#planned = this.#planned === hit.index ? null : hit.index;
        } else {
            const point: PlanPoint = view.toEarth(at);
            let waypoints: PlanPoint[];
            if (hit) {
                waypoints = this.#plan.insert(hit.index, point);
            } else {
                // the route begins at the boat
                const pos = this.#plan.waypoints.length ? null : this.#getBoat().pos;
                const start = pos ? [{ lat: pos.lat, lon: pos.lon }] : this.#plan.waypoints;
                waypoints = [...start, point];
            }
            this.#planned = null;
            this.#plan.change(waypoints);
        }
        this.#draw();
    }

    #setPlanning(isPlanning: boolean): void {
        this.#isPlanning = isPlanning;
        this.#planned = null;
        this.#gpxChoice = null;
        this.#planNote = null;
        this.#menuOpen = false;
        this.#selection = null;
        if (isPlanning) {
            this.#layers.route = true;
        }
        this.#draw();
    }

    /** Shows the parts of the route that are not good, one after the other */
    readonly #onShowProblem = (problems: PlanProblem[]): void => {
        const { points } = problems[this.#shownProblem++ % problems.length];
        const [first, last] = [points[0], points[points.length - 1]];
        this.#center = { lat: (first.lat + last.lat) / 2, lon: (first.lon + last.lon) / 2 };
        this.#range = Math.max(0.3, haversine(first.lat, first.lon, last.lat, last.lon) / M_PER_NM);
        this.#draw();
    };

    /** The whole route on the chart */
    #showPoints(points: Point[]): void {
        const lats = points.map(p => p.lat);
        const lons = points.map(p => p.lon);
        const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
        this.#center = { lat: (south + north) / 2, lon: (west + east) / 2 };
        // the card covers a part of the chart
        this.#range = Math.max(0.3, (haversine(south, west, north, east) / M_PER_NM / 2) * 1.25);
    }

    /** A route of the plotter or of a file goes into the planner, with straight legs as it was planned there */
    #usePoints(points: PlanPoint[]): void {
        this.#gpxChoice = null;
        this.#planNote = null;
        if (points.length > MAX_WAYPOINTS) {
            this.#planNote = this.word('tooManyPoints').replace('{n}', String(MAX_WAYPOINTS));
        } else {
            this.#planned = null;
            this.#plan.change(
                points.map(({ lat, lon, name }, i) => ({
                    lat,
                    lon,
                    ...(name ? { name } : undefined),
                    ...(i ? { direct: true } : undefined),
                })),
            );
            this.#showPoints(points);
        }
        this.#draw();
    }

    readonly #onOpenGpx = (text: string): void => {
        const routes = readGpx(text);
        if (routes.length === 1) {
            this.#usePoints(routes[0].points);
            return;
        }
        this.#gpxChoice = routes.length ? routes : null;
        this.#planNote = routes.length ? null : this.word('gpxNoRoute');
        this.#draw();
    };

    /** The planned route as a file for the memory card of a chart plotter */
    readonly #onSaveGpx = (): void => {
        const now = new Date();
        const pad = (n: number): string => String(n).padStart(2, '0');
        const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        // short: a chart plotter takes only some letters
        const name = `Route ${pad(now.getDate())}.${pad(now.getMonth() + 1)} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const gpx = writeGpx(name, getRoutePoints(this.#plan.waypoints, this.#plan.legs), now);
        const url = URL.createObjectURL(new Blob([gpx], { type: 'application/gpx+xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `route-${day}-${pad(now.getHours())}${pad(now.getMinutes())}.gpx`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
    };

    #tap(at: Pixel): void {
        if (this.#isPlanning) {
            this.#tapPlan(at);
            return;
        }
        let nearest = '';
        let distance = HIT_RADIUS;
        for (const ship of this.#drawnShips) {
            const d = Math.hypot(ship.at.x - at.x, ship.at.y - at.y);
            if (d < distance) {
                nearest = ship.mmsi;
                distance = d;
            }
        }
        let seen = '';
        for (const boat of this.#drawnSeen) {
            const d = Math.hypot(boat.at.x - at.x, boat.at.y - at.y);
            if (d < distance) {
                seen = boat.key;
                distance = d;
            }
        }
        this.#isPhotoLarge = false;
        if (seen) {
            this.#selection = { kind: 'seen', key: seen };
        } else if (nearest) {
            this.#selection = { kind: 'ship', mmsi: nearest };
        } else if (this.#selection) {
            this.#selection = null;
        } else if (this.#view) {
            const passed = this.#isLayerOn('track')
                ? findOnTrack(this.#track, this.#view.toScreen, at, TRACK_RADIUS)
                : null;
            const { lat, lon } = passed || this.#view.toEarth(at);
            const point = { lat, lon, ...(passed ? { passed } : undefined) };
            const selection: Selection = { kind: 'point', ...point };
            this.#selection = selection;
            const show = (depth: number | null): void => {
                if (this.#selection === selection) {
                    this.#selection = { kind: 'point', ...point, depth };
                    this.#draw();
                }
            };
            if (this.#isLayerOn('depths')) {
                getChartDepth(point.lat, point.lon).then(show, () => show(null));
            }
        }
        this.#draw();
    }

    readonly #onKeyDown = (e: KeyboardEvent): void => {
        switch (e.key) {
            case 'ArrowLeft':
                this.#pan(KEY_STEP, 0);
                break;
            case 'ArrowRight':
                this.#pan(-KEY_STEP, 0);
                break;
            case 'ArrowUp':
                this.#pan(0, KEY_STEP);
                break;
            case 'ArrowDown':
                this.#pan(0, -KEY_STEP);
                break;
            case '+':
                this.#zoom(0.5);
                break;
            case '-':
                this.#zoom(2);
                break;
            case 'Delete':
                if (!this.#isPlanning || this.#planned === null) {
                    return;
                }
                this.#onDeletePlanned();
                break;
            case 'Escape':
                if (this.#planned === null) {
                    this.#isPlanning = false;
                }
                this.#planned = null;
                this.#selection = null;
                this.#menuOpen = false;
                this.#draw();
                break;
            default:
                return;
        }
        if (e.key.startsWith('Arrow')) {
            this.#followIfCentered();
        }
        e.preventDefault();
    };

    /** The selected waypoint or all of them */
    readonly #onDeletePlanned = (): void => {
        const planned = this.#planned;
        this.#planned = null;
        this.#plan.change(planned === null ? [] : this.#plan.waypoints.filter((_waypoint, i) => i !== planned));
        this.#draw();
    };

    readonly #onFullscreen = (): void => {
        const change = document.fullscreenElement ? document.exitFullscreen() : this.requestFullscreen();
        change.catch(() => {
            // the host forbids it: the chart stays as it is
        });
    };

    // ---- the chart --------------------------------------------------------------------------------------------

    /** The chosen map: a chart of the own comes first, if there is one */
    #getMapName(): MapName {
        const hasChart = !!getCustomSource(this.settings.customChart);
        const name = this.#map ?? (hasChart ? 'chart' : this.settings.map || 'street');
        return name === 'chart' && !hasChart ? 'street' : name;
    }

    #getSatelliteName(): SatelliteName {
        const configured = this.settings.satellite;
        return this.#satellite ?? (isSatelliteName(configured) ? configured : 'esri');
    }

    #getBase(night: boolean): TileSource {
        const name = this.#getMapName();
        const custom = name === 'chart' ? getCustomSource(this.settings.customChart) : null;
        if (custom) {
            return custom;
        }
        if (name === 'satellite') {
            return this.#satellites.source(this.#getSatelliteName());
        }
        return night ? TILE_SOURCES.dark : TILE_SOURCES.street;
    }

    #renderTiles(view: ChartView, night: boolean): JSX.Element {
        const base = this.#getBase(night);
        const isPhoto = this.#getMapName() === 'satellite';
        const { w, h, cx, cy, center, metersPerPx, rotation } = view;
        const radius = rotation ? Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) : undefined;
        const area = {
            lat: center.lat,
            lon: center.lon,
            cx,
            cy,
            metersPerUnit: metersPerPx,
            x0: radius ? cx - radius : 0,
            y0: radius ? cy - radius : 0,
            x1: radius ? cx + radius : w,
            y1: radius ? cy + radius : h,
            radius,
        };
        // the grid of the depths is coarse: close by, the coast and the harbors of the map count more
        const opacity = Math.max(0.45, Math.min(0.92, 0.45 + (metersPerPx - 4) / 30)) * (isPhoto ? 0.5 : 1);
        return (
            <g transform={`rotate(${rotation} ${cx} ${cy})`}>
                {/* a coarse picture below, so that nothing flashes while the tiles of a new range load */}
                <MapTiles
                    {...area}
                    source={base}
                    tileUnits={1400}
                />
                <MapTiles
                    {...area}
                    source={base}
                    tileUnits={210}
                />
                {this.#isLayerOn('depths') ? (
                    <g opacity={opacity}>
                        <MapTiles
                            {...area}
                            source={getDepthSource(this.#safetyDepth, night)}
                            tileUnits={380}
                        />
                    </g>
                ) : null}
                {this.#isLayerOn('seamarks') ? (
                    <MapTiles
                        {...area}
                        source={SEAMARKS}
                        tileUnits={210}
                    />
                ) : null}
            </g>
        );
    }

    #renderRings(view: ChartView, boat: Boat, colors: ChartColors): JSX.Element | null {
        if (!boat.pos || !this.#isLayerOn('rings')) {
            return null;
        }
        const step = niceBelow(this.#rangeNm / 2);
        const at = view.toScreen(boat.pos);
        const px = (step * M_PER_NM) / view.metersPerPx;
        return (
            <g>
                {[1, 2, 3, 4].map(i => (
                    <g key={i}>
                        <circle
                            cx={at.x}
                            cy={at.y}
                            r={px * i}
                            fill="none"
                            stroke={colors.rings}
                            strokeOpacity={0.55}
                            strokeDasharray="5 5"
                        />
                        <text
                            x={at.x}
                            y={at.y - px * i + 4}
                            fill={colors.ink}
                            stroke={colors.halo}
                            fontSize={11}
                            textAnchor="middle"
                        >
                            {formatDistance(step * i, this.isFloatComma)}
                        </text>
                    </g>
                ))}
            </g>
        );
    }

    #makeTrack(view: ChartView, boat: Boat): SpeedTrack | null {
        if (!this.#trackMs || !this.#isLayerOn('track')) {
            return null;
        }
        const last = this.#track[this.#track.length - 1];
        const track = makeTrack(
            view,
            boat.pos && last && this.#now > last.ts
                ? [...this.#track, { ...boat.pos, ts: this.#now, sog: boat.sog ?? last.sog }]
                : this.#track,
        );
        return track.lines.length || track.gaps.length ? track : null;
    }

    #renderRoute(view: ChartView, boat: Boat, nav: Navigation | null, colors: ChartColors): JSX.Element | null {
        if (!nav || !this.#isLayerOn('route')) {
            return null;
        }
        const renderLeg = (key: string, from: Point, to: Point, active: boolean): JSX.Element => {
            const p = view.toScreen(from);
            const q = view.toScreen(to);
            return (
                <line
                    key={key}
                    x1={p.x}
                    y1={p.y}
                    x2={q.x}
                    y2={q.y}
                    stroke={colors.route}
                    strokeWidth={active ? 4 : 2}
                    strokeOpacity={active ? 0.9 : 0.65}
                    strokeLinecap="round"
                />
            );
        };
        const destination = view.toScreen(nav.destination);
        const waypoints = nav.active < 0 ? [...nav.waypoints, nav.destination] : nav.waypoints;
        return (
            <g>
                {nav.waypoints
                    .slice(1)
                    .map((w, i) => renderLeg(`leg${w.id}`, nav.waypoints[i], w, i + 1 === nav.active))}
                {nav.active <= 0 && boat.pos ? renderLeg('direct', boat.pos, nav.destination, true) : null}
                {waypoints.map((w, i) => {
                    const at = view.toScreen(w);
                    return (
                        <g key={`${w.id}-${i}`}>
                            <circle
                                cx={at.x}
                                cy={at.y}
                                r={6}
                                fill={colors.halo}
                                stroke={colors.route}
                                strokeWidth={2.5}
                            />
                            <text
                                x={at.x + 14}
                                y={at.y - 8}
                                fill={colors.route}
                                stroke={colors.halo}
                                fontSize={13}
                                fontWeight={600}
                            >
                                {w.name || `WP ${w.id}`}
                            </text>
                        </g>
                    );
                })}
                <circle
                    cx={destination.x}
                    cy={destination.y}
                    r={12}
                    fill="none"
                    stroke={colors.route}
                    strokeWidth={2}
                />
            </g>
        );
    }

    /**
     * Finds a place for the names of the ships, the most important ones first. In a full harbor not all of them fit.
     *
     * @param view the chart
     * @param ships the ships on it
     * @param selected MMSI of the selected ship
     * @param covered what the names must not cover besides the ships: the boat and the drop of the wind
     */
    #placeNames(view: ChartView, ships: DrawnShip[], selected: string, covered: Box[]): Map<string, number> {
        const before = this.#labelPlaces;
        const rank = ({ target, risk }: DrawnShip): number =>
            (risk ? 8 : 0) +
            (target.mmsi === selected ? 4 : 0) +
            (target.cls !== 'AtoN' && target.sog >= MIN_SPEED ? 2 : 0) +
            (before.has(target.mmsi) ? 1 : 0);
        const range = (ship: DrawnShip): number => ship.approach?.distance ?? 0;
        // the sorting keeps the order of ships of the same rank and distance
        const sorted = [...ships].sort((a, b) => rank(b) - rank(a) || range(a) - range(b));
        const places = placeLabels(
            sorted.map(({ target, risk, at }) => ({
                ...at,
                width: textWidth(this.#getShipName(target), NAME_SIZE) * (risk ? 1.08 : 1),
                always: risk || target.mmsi === selected,
                place: before.get(target.mmsi),
            })),
            [...covered, ...ships.map(({ at }) => ({ x: at.x - 11, y: at.y - 11, w: 22, h: 22 }))],
            view,
            MAX_LABELS,
        );
        this.#labelPlaces = new Map();
        places.forEach((place, i) => {
            if (place !== null) {
                this.#labelPlaces.set(sorted[i].target.mmsi, place);
            }
        });
        return this.#labelPlaces;
    }

    /**
     * The boats without AIS where the camera of marine-vision sees them: rings, their type and heading are unknown.
     * An open ring: the distance is uncertain. The selected one shows between which distances it lies.
     */
    #renderSeen(view: ChartView, boats: VisionBoat[], colors: ChartColors): JSX.Element | null {
        this.#drawnSeen = [];
        if (!this.#isLayerOn('seen')) {
            return null;
        }
        const selected = this.#selection?.kind === 'seen' ? this.#selection.key : '';
        const drawn: JSX.Element[] = [];
        for (const boat of [...boats].sort((a, b) => Number(b.key === selected) - Number(a.key === selected))) {
            const at = view.toScreen(boat);
            if (
                at.x < -10 ||
                at.y < -10 ||
                at.x > view.w + 10 ||
                at.y > view.h + 10 ||
                this.#drawnSeen.some(other => Math.hypot(other.at.x - at.x, other.at.y - at.y) < SEEN_GAP)
            ) {
                continue;
            }
            this.#drawnSeen.push({ key: boat.key, at });
            let limits: JSX.Element | null = null;
            if (boat.key === selected && boat.bearing !== null && boat.distance !== null && boat.min !== null) {
                const from = view.toScreen(movePoint(boat.lat, boat.lon, boat.bearing, boat.min - boat.distance));
                const max = boat.max ?? boat.distance;
                const to = view.toScreen(movePoint(boat.lat, boat.lon, boat.bearing, max - boat.distance));
                limits = (
                    <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={colors.seen}
                        strokeWidth={3}
                        strokeLinecap="round"
                    />
                );
            }
            drawn.push(
                <g key={boat.key}>
                    {limits}
                    <circle
                        cx={at.x}
                        cy={at.y}
                        r={6}
                        fill={boat.certain ? colors.seen : colors.halo}
                        stroke={boat.certain ? colors.halo : colors.seen}
                        strokeWidth={boat.certain ? 1.5 : 2.5}
                    />
                    {boat.key === selected ? (
                        <circle
                            cx={at.x}
                            cy={at.y}
                            r={16}
                            fill="none"
                            stroke={colors.ink}
                            strokeWidth={2.5}
                        />
                    ) : null}
                </g>,
            );
        }
        // the selected one on top
        return <g>{drawn.reverse()}</g>;
    }

    /** The ships, and between them the drop of the wind: it never covers one that comes too close */
    #renderShips(
        view: ChartView,
        ships: Ship[],
        colors: ChartColors,
        boat: Pixel | null,
        wind: { drop: JSX.Element; covers: Box[] } | null,
        approaches: Box[],
    ): JSX.Element | null {
        this.#drawnShips = [];
        if (!this.#isLayerOn('ais')) {
            return wind && wind.drop;
        }
        const selected = this.#selection?.kind === 'ship' ? this.#selection.mmsi : '';
        const visible = ships
            .map(ship => ({ ...ship, at: view.toScreen(ship.target) }))
            .filter(({ at }) => at.x > -60 && at.y > -60 && at.x < view.w + 60 && at.y < view.h + 60);
        // a ship that comes too close: when and how close, below its ring
        const comma = this.isFloatComma;
        const closest = new Map<string, { text: string; box: Box }>();
        for (const { target, risk, approach, at } of visible) {
            if (risk && approach?.tcpa) {
                const text = `CPA ${formatDistance(approach.cpa, comma)} · ${formatMinutes(approach.tcpa)}`;
                const width = textWidth(text, NAME_SIZE) * 1.08;
                closest.set(target.mmsi, {
                    text,
                    box: { x: at.x - width / 2, y: at.y + RISK_RING + 3, w: width, h: LABEL_HEIGHT },
                });
            }
        }
        const names = this.#placeNames(view, visible, selected, [
            ...(boat ? [{ x: boat.x - 16, y: boat.y - 16, w: 32, h: 32 }] : []),
            ...(wind?.covers ?? []),
            ...approaches,
            ...[...closest.values()].map(({ box }) => box),
        ]);
        // boats side by side: only the first one gets its picture, the others are dots
        const pictures: Pixel[] = [];
        const dots = new Set<string>();
        for (const { target, at } of visible) {
            if (pictures.some(p => Math.abs(p.x - at.x) < 19 && Math.abs(p.y - at.y) < 19)) {
                dots.add(target.mmsi);
            } else {
                pictures.push(at);
            }
        }
        const drawn: JSX.Element[] = [];
        const dangerous: JSX.Element[] = [];
        // the most urgent one last, on top of the others
        for (const { target, risk, approach, at } of visible.reverse()) {
            this.#drawnShips.push({ mmsi: target.mmsi, at });
            const name = LABEL_PLACES[names.get(target.mmsi) ?? -1];
            const below = closest.get(target.mmsi);
            const isShip = target.cls !== 'AtoN' && target.cls !== 'SAR';
            const color = risk ? DANGER : target.cls === 'AtoN' ? colors.aton : colors.ais;
            const moving = target.sog >= MIN_SPEED && Number.isFinite(target.cog);
            const direction = Number.isFinite(target.heading) ? target.heading : moving ? target.cog : null;
            // the line of a ship that comes close reaches past the place where it comes closest
            const tcpa = (risk || target.mmsi === selected) && approach?.tcpa;
            const hours = tcpa
                ? Math.max(this.#vectorHours, (tcpa / 60 + this.#ageHours(target)) * 1.25)
                : this.#vectorHours;
            const to = moving
                ? view.toScreen(movePoint(target.lat, target.lon, target.cog, target.sog * hours * M_PER_NM))
                : null;
            (risk ? dangerous : drawn).push(
                <g key={target.mmsi}>
                    {to ? (
                        <line
                            x1={at.x}
                            y1={at.y}
                            x2={to.x}
                            y2={to.y}
                            stroke={color}
                            strokeWidth={2}
                        />
                    ) : null}
                    <g transform={`translate(${at.x} ${at.y})`}>
                        {risk || target.mmsi === selected ? (
                            <circle
                                className={risk ? 'risk' : undefined}
                                r={RISK_RING}
                                fill="none"
                                stroke={risk ? DANGER : colors.ink}
                                strokeWidth={2.5}
                            />
                        ) : null}
                        <g
                            fill={isShip ? color : colors.halo}
                            fillOpacity={moving || risk || !isShip ? 1 : 0.72}
                            stroke={isShip ? colors.halo : color}
                            strokeWidth={isShip ? 1.5 : 2}
                            strokeLinejoin="round"
                        >
                            <ShipSymbol
                                target={target}
                                details={this.#ais.details.get(target.mmsi)}
                                direction={direction === null ? null : direction + view.rotation}
                                metersPerPx={view.metersPerPx}
                                ink={colors.halo}
                                isDot={dots.has(target.mmsi)}
                            />
                        </g>
                        {name ? (
                            <text
                                x={name.x}
                                y={name.y + 11}
                                textAnchor={name.anchor}
                                fill={risk ? DANGER : colors.ink}
                                stroke={colors.halo}
                                fontSize={NAME_SIZE}
                                fontWeight={risk ? 700 : 400}
                            >
                                {this.#getShipName(target)}
                            </text>
                        ) : null}
                        {below ? (
                            <text
                                y={RISK_RING + 14}
                                textAnchor="middle"
                                fill={DANGER}
                                stroke={colors.halo}
                                fontSize={NAME_SIZE}
                                fontWeight={700}
                            >
                                {below.text}
                            </text>
                        ) : null}
                    </g>
                </g>,
            );
        }
        return (
            <g>
                {drawn}
                {wind?.drop}
                {dangerous}
            </g>
        );
    }

    /**
     * The true wind at the boat: a drop on the side the wind comes from, its tip points at the boat, in it the TWS.
     * It turns smoothly to a new direction of the wind (`.wind-turn`), but at once with the chart.
     */
    #renderWindDrop(view: ChartView, boat: Boat, colors: ChartColors): { drop: JSX.Element; covers: Box[] } | null {
        if (!boat.pos || boat.twd === null || !this.#isLayerOn('wind')) {
            return null;
        }
        const at = view.toScreen(boat.pos);
        const from = boat.twd + view.rotation;
        // smaller on a small chart
        const scale = Math.min(1, Math.max(0.75, Math.min(view.w, view.h) / 400));
        // beside the symbol of the boat, or beside its hull where that is larger
        const gap = Math.max(28, ((this.#hull.length ?? 0) / 2 / view.metersPerPx + 6) / scale);
        const { path, radius, center } = windDrop(boat.tws, gap);
        const middle = polar(at.x, at.y, center * scale, from);
        const neck = polar(at.x, at.y, (center - radius * 1.4) * scale, from);
        const isSubstitute = boat.substitutes.has('tws');
        const turn = this.#unwrapper.get('wind', boat.twd);
        const drop = (
            <g
                className="wind-drop"
                pointerEvents="none"
            >
                <defs>
                    {/* more yellow than the other marks of the wind: the water shines through */}
                    <linearGradient
                        id="wind-drop"
                        x1="0"
                        y1="1"
                        x2="0"
                        y2="0"
                    >
                        <stop
                            offset="0"
                            stopColor="#FFDD55"
                        />
                        <stop
                            offset="0.55"
                            stopColor="#FFC60A"
                        />
                        <stop
                            offset="1"
                            stopColor="#FFB300"
                        />
                    </linearGradient>
                </defs>
                <g transform={`translate(${at.x} ${at.y}) rotate(${view.rotation}) scale(${scale})`}>
                    <g
                        className="wind-turn"
                        style={{ transform: `rotate(${turn}deg)` }}
                    >
                        <g
                            opacity={0.7}
                            strokeLinejoin="round"
                        >
                            <path
                                d={path}
                                fill="none"
                                stroke={colors.halo}
                                strokeWidth={4}
                            />
                            <path
                                d={path}
                                fill={`url(#wind-drop) ${WIND}`}
                                stroke={WIND_INK}
                                strokeWidth={1.4}
                            />
                        </g>
                        {boat.tws === null ? null : (
                            <g transform={`translate(0 ${-center})`}>
                                {/* turns back at the same pace: the number stays upright */}
                                <g
                                    className="wind-turn"
                                    style={{ transform: `rotate(${-turn}deg)` }}
                                >
                                    <text
                                        className="wind-speed"
                                        transform={`rotate(${-view.rotation})`}
                                        y={isSubstitute ? 11 : 6}
                                        fill={WIND_INK}
                                        fontSize={17}
                                        fontWeight={700}
                                        textAnchor="middle"
                                    >
                                        {formatNum(boat.tws, 1, this.isFloatComma)}
                                        {isSubstitute ? (
                                            <tspan
                                                x={0}
                                                y={-3}
                                                fontSize={16}
                                            >
                                                ≈
                                            </tspan>
                                        ) : null}
                                    </text>
                                </g>
                            </g>
                        )}
                    </g>
                </g>
            </g>
        );
        // nothing else is written on it
        const covers = [
            { ...middle, r: radius + 2 },
            { ...neck, r: radius * 0.55 },
        ].map(({ x, y, r }) => ({ x: x - r * scale, y: y - r * scale, w: 2 * r * scale, h: 2 * r * scale }));
        return { drop, covers };
    }

    #renderBoat(view: ChartView, boat: Boat, colors: ChartColors): JSX.Element | null {
        if (!boat.pos) {
            return null;
        }
        const at = view.toScreen(boat.pos);
        const direction = boat.heading ?? boat.cog;
        const { kind, length, beam } = this.#hull;
        let symbol = <circle r={9} />;
        if (direction !== null && kind) {
            symbol = (
                <ShipHull
                    kind={kind}
                    details={{ length, beam }}
                    direction={direction + view.rotation}
                    metersPerPx={view.metersPerPx}
                    ink={colors.halo}
                    size={BOAT_SIZE}
                />
            );
        } else if (direction !== null) {
            symbol = (
                <path
                    d={BOAT_PATH}
                    transform={`rotate(${direction + view.rotation})`}
                />
            );
        }
        const bow =
            boat.heading === null ? null : polar(at.x, at.y, Math.max(view.w, view.h), boat.heading + view.rotation);
        let vector: JSX.Element | null = null;
        if (boat.cog !== null && boat.sog !== null && boat.sog >= MIN_SPEED) {
            const to = view.toScreen(
                movePoint(boat.pos.lat, boat.pos.lon, boat.cog, boat.sog * this.#vectorHours * M_PER_NM),
            );
            vector = (
                <g
                    stroke={colors.cog}
                    strokeWidth={3}
                    fill="none"
                >
                    <line
                        x1={at.x}
                        y1={at.y}
                        x2={to.x}
                        y2={to.y}
                    />
                    <path
                        d="M -6 9 L 0 0 L 6 9"
                        transform={`translate(${to.x} ${to.y}) rotate(${boat.cog + view.rotation})`}
                    />
                </g>
            );
        }
        return (
            <g>
                {bow ? (
                    <line
                        x1={at.x}
                        y1={at.y}
                        x2={bow.x}
                        y2={bow.y}
                        stroke={colors.boat}
                        strokeOpacity={0.7}
                    />
                ) : null}
                {vector}
                <g
                    transform={`translate(${at.x} ${at.y})`}
                    fill={colors.boat}
                    stroke={colors.halo}
                    strokeWidth={2.5}
                >
                    {symbol}
                </g>
            </g>
        );
    }

    /** The point that was tapped: a cross, a dashed line from the boat to it */
    #renderSelection(view: ChartView, boat: Boat, colors: ChartColors): JSX.Element | null {
        const selection = this.#selection;
        if (selection?.kind === 'point') {
            const at = view.toScreen(selection);
            const from = boat.pos ? view.toScreen(boat.pos) : null;
            return (
                <g
                    stroke={colors.ink}
                    fill="none"
                >
                    {from ? (
                        <line
                            x1={from.x}
                            y1={from.y}
                            x2={at.x}
                            y2={at.y}
                            strokeWidth={1.5}
                            strokeDasharray="7 5"
                        />
                    ) : null}
                    <path
                        d={`M ${at.x - 14} ${at.y} h 10 m 8 0 h 10 M ${at.x} ${at.y - 14} v 10 m 0 8 v 10`}
                        strokeWidth={2.5}
                    />
                </g>
            );
        }
        return null;
    }

    /** How old the last report of a ship is, hours */
    #ageHours(target: AisTarget): number {
        return Math.max(0, this.#now - target.lastSeen) / 3_600_000;
    }

    /**
     * Where the ships that come too close, and the selected one, come closest to the boat, if both keep course and
     * speed: a dashed line between the two places with the distance on it, and a thin line from the boat to its place.
     * `covers`: where the distances stand, for the names of the ships.
     */
    #renderApproaches(
        view: ChartView,
        boat: Boat,
        ships: Ship[],
        colors: ChartColors,
    ): { lines: JSX.Element | null; covers: Box[] } {
        const covers: Box[] = [];
        if (!this.#isLayerOn('ais') || !boat.pos) {
            return { lines: null, covers };
        }
        const selected = this.#selection?.kind === 'ship' ? this.#selection.mmsi : '';
        const from = view.toScreen(boat.pos);
        const comma = this.isFloatComma;
        const lines: JSX.Element[] = [];
        // the most urgent one last, on top of the others
        for (const { target, approach, risk } of [...ships].reverse()) {
            const tcpa = approach?.tcpa;
            if (!tcpa || (!risk && target.mmsi !== selected)) {
                continue;
            }
            const points = approachPoints(
                { ...boat.pos, cog: boat.cog, sog: boat.sog },
                target,
                tcpa,
                this.#ageHours(target),
            );
            const own = view.toScreen(points.own);
            const other = view.toScreen(points.other);
            const color = risk ? DANGER : colors.ink;
            const text = formatDistance(approach.cpa, comma);
            const width = textWidth(text, NAME_SIZE) * 1.08;
            const mid = { x: (own.x + other.x) / 2, y: (own.y + other.y) / 2 };
            // on a short line the distance would cover the two places: it stands below the ship anyway
            const isLabeled = risk && Math.hypot(other.x - own.x, other.y - own.y) > width + 24;
            if (isLabeled) {
                covers.push({ x: mid.x - width / 2, y: mid.y - LABEL_HEIGHT / 2, w: width, h: LABEL_HEIGHT });
            }
            lines.push(
                <g key={target.mmsi}>
                    {Math.hypot(own.x - from.x, own.y - from.y) > 6 ? (
                        <line
                            x1={from.x}
                            y1={from.y}
                            x2={own.x}
                            y2={own.y}
                            stroke={colors.cog}
                            strokeWidth={1.5}
                            strokeDasharray="2 4"
                        />
                    ) : null}
                    <g
                        stroke={color}
                        fill={colors.halo}
                        strokeWidth={2}
                    >
                        <line
                            x1={own.x}
                            y1={own.y}
                            x2={other.x}
                            y2={other.y}
                            strokeDasharray="6 4"
                        />
                        <circle
                            cx={own.x}
                            cy={own.y}
                            r={5}
                        />
                        <circle
                            cx={other.x}
                            cy={other.y}
                            r={5}
                        />
                    </g>
                    {isLabeled ? (
                        <text
                            x={mid.x}
                            y={mid.y + 4}
                            textAnchor="middle"
                            fill={color}
                            stroke={colors.halo}
                            fontSize={NAME_SIZE}
                            fontWeight={700}
                        >
                            {text}
                        </text>
                    ) : null}
                </g>,
            );
        }
        return { lines: lines.length ? <g>{lines}</g> : null, covers };
    }

    /** North and the direction the wind blows to; a tap turns the chart */
    #renderRose(view: ChartView, boat: Boat): JSX.Element {
        const label = view.courseUp ? this.word('courseUp') : this.word('northUp');
        return (
            <button
                type="button"
                className="rose"
                title={label}
                aria-label={label}
                onClick={() => {
                    this.#courseUp = !view.courseUp;
                    this.#draw();
                }}
            >
                <svg viewBox="-50 -50 100 100">
                    <circle
                        r={48}
                        fill="#0B1218"
                        fillOpacity={0.86}
                    />
                    <g transform={`rotate(${view.rotation})`}>
                        {[45, 90, 135, 180, 225, 270, 315].map(a => (
                            <line
                                key={a}
                                y1={-44}
                                y2={a % 90 ? -40 : -36}
                                stroke="#93A7B8"
                                strokeWidth={2}
                                transform={`rotate(${a})`}
                            />
                        ))}
                        <path
                            d="M 0 -47 L 8 -30 L -8 -30 Z"
                            fill="#FF5A52"
                        />
                        <text
                            y={-16}
                            fill="#E9EFF4"
                            fontSize={14}
                            fontWeight={700}
                            textAnchor="middle"
                        >
                            N
                        </text>
                    </g>
                    {boat.twd === null ? null : (
                        <g transform={`rotate(${view.rotation})`}>
                            <path
                                className="wind-turn"
                                style={{ transform: `rotate(${this.#unwrapper.get('wind', boat.twd)}deg)` }}
                                d="M 0 24 L -9 4 L -3 6 L -3 -24 L 3 -24 L 3 6 L 9 4 Z"
                                fill={WIND}
                                stroke="#0B1218"
                                strokeWidth={1.5}
                            />
                        </g>
                    )}
                </svg>
            </button>
        );
    }

    #getShipRows(boat: Boat, { target, approach, risk }: Ship): [string, string, boolean?][] {
        const comma = this.isFloatComma;
        const details = this.#ais.details.get(target.mmsi);
        const rows: [string, string, boolean?][] = [['MMSI', target.mmsi]];
        if (details?.type) {
            rows.push([this.word('shipType'), details.type]);
        }
        if (details?.length) {
            const beam = details.beam ? ` × ${formatNum(details.beam, 0, comma)}` : '';
            rows.push([this.word('shipSize'), `${formatNum(details.length, 0, comma)}${beam} m`]);
        }
        if (details?.destination) {
            rows.push([this.word('destination'), details.destination]);
        }
        const isShip = target.cls !== 'AtoN';
        if (isShip) {
            rows.push(['SOG', `${formatNum(target.sog, 1, comma)} kn`]);
            rows.push(['COG', Number.isFinite(target.cog) ? `${pad3(target.cog)}°` : '—']);
        }
        if (boat.pos && approach) {
            const bearing = bearingTo(boat.pos.lat, boat.pos.lon, target.lat, target.lon);
            rows.push([this.word('bearing'), `${pad3(bearing)}°`]);
            rows.push([this.word('distance'), formatDistance(approach.distance, comma)]);
            if (isShip) {
                const closer = approach.tcpa !== null;
                rows.push(['CPA', closer ? formatDistance(approach.cpa, comma) : '—', risk]);
                rows.push(['TCPA', closer ? formatMinutes(approach.tcpa) : '—', risk]);
            }
        }
        return rows;
    }

    #getSeenRows(boat: Boat, seen: VisionBoat): [string, string, boolean?][] {
        const comma = this.isFloatComma;
        const rows: [string, string, boolean?][] = [];
        if (boat.pos) {
            const distance = haversine(boat.pos.lat, boat.pos.lon, seen.lat, seen.lon) / M_PER_NM;
            const bearing = bearingTo(boat.pos.lat, boat.pos.lon, seen.lat, seen.lon);
            rows.push([this.word('bearing'), `${pad3(bearing)}°`]);
            rows.push([this.word('distance'), `≈ ${formatDistance(distance, comma)}`]);
        }
        if (seen.min !== null) {
            const min = formatDistance(seen.min / M_PER_NM, comma);
            rows.push([
                this.word('possible'),
                seen.max === null ? `> ${min}` : `${min} … ${formatDistance(seen.max / M_PER_NM, comma)}`,
            ]);
        }
        if (seen.seen) {
            rows.push([this.word('lastSeen'), formatTime(seen.seen)]);
        }
        return rows;
    }

    #getPointRows(
        boat: Boat,
        point: Point & { depth?: number | null; passed?: TrackPoint },
    ): [string, string, boolean?][] {
        const comma = this.isFloatComma;
        const rows: [string, string, boolean?][] = [];
        const { passed } = point;
        if (passed) {
            rows.push([this.word('passed'), formatTime(passed.ts + this.#clockOffset)]);
            rows.push([this.word('speed'), `${formatNum(passed.sog ?? null, 1, comma)} kn`]);
        }
        if (this.#isLayerOn('depths')) {
            const { depth } = point;
            if (depth === undefined) {
                rows.push([this.word('chartDepth'), '…']);
            } else if (depth === null) {
                rows.push([this.word('chartDepth'), '—']);
            } else if (depth <= 0) {
                rows.push([this.word('chartDepth'), this.word('land')]);
            } else {
                rows.push([
                    this.word('chartDepth'),
                    `${formatNum(depth, depth < 20 ? 1 : 0, comma)} m`,
                    depth < this.#safetyDepth,
                ]);
            }
        }
        if (boat.pos) {
            const distance = haversine(boat.pos.lat, boat.pos.lon, point.lat, point.lon) / M_PER_NM;
            const bearing = bearingTo(boat.pos.lat, boat.pos.lon, point.lat, point.lon);
            rows.push([this.word('bearing'), `${pad3(bearing)}°`]);
            rows.push([this.word('distance'), formatDistance(distance, comma)]);
            if (boat.sog !== null && boat.sog >= MIN_SPEED) {
                rows.push([this.word('timeAtSog'), formatMinutes((distance / boat.sog) * 60)]);
            }
        }
        return rows;
    }

    /** With a decimal point in every language: other programs understand only that */
    async #copy(of: CopySource, { lat, lon }: Point): Promise<void> {
        const text = `${formatCoordinate(lat, 'lat', false)} ${formatCoordinate(lon, 'lon', false)}`;
        const ok = !!this.shadowRoot && (await copyText(text, this.shadowRoot));
        clearTimeout(this.#copiedTimer);
        this.#copied = { of, ok };
        this.#draw();
        this.#copiedTimer = setTimeout(() => {
            this.#copied = null;
            this.#draw();
        }, COPIED_MS);
    }

    /** A position; a touch copies it, and it says so */
    #renderPosition(
        of: CopySource,
        point: Point | null,
        className = '',
        icon: JSX.Element | null = null,
        isSubstitute = false,
    ): JSX.Element {
        const comma = this.isFloatComma;
        const copied = this.#copied?.of === of ? this.#copied : null;
        let state = <Icon path={ICONS.copy} />;
        if (copied) {
            state = (
                <>
                    {copied.ok ? <Icon path={ICONS.check} /> : null}
                    {this.word(copied.ok ? 'copied' : 'notCopied')}
                </>
            );
        }
        return (
            <button
                type="button"
                className={`copy ${className}`}
                title={this.word('copyPosition')}
                disabled={!point}
                onClick={() => point && void this.#copy(of, point)}
            >
                {icon}
                <div>
                    {isSubstitute ? <SubstituteSign /> : null}
                    {point ? formatCoordinate(point.lat, 'lat', comma) : '—'}
                    <br />
                    {point ? formatCoordinate(point.lon, 'lon', comma) : '—'}
                </div>
                <span
                    className={`state${copied ? (copied.ok ? ' copied' : ' failed') : ''}`}
                    role="status"
                >
                    {state}
                </span>
            </button>
        );
    }

    /**
     * The picture marine-vision took of a boat; a touch makes it larger or smaller
     *
     * @param photo the picture
     * @param rows beside so many rows of the data; 0: over the whole width of the card
     * @param first the first of these rows, from 1
     */
    #renderPhoto(photo: Photo, rows: number, first: number): JSX.Element {
        const note = photo.approx ? this.word('placeOfAis') : '';
        return (
            <button
                type="button"
                className={rows ? 'photo beside' : 'photo'}
                style={rows ? { gridRow: `${first} / span ${rows}` } : undefined}
                title={note || this.word('enlarge')}
                aria-label={this.word('enlarge')}
                aria-expanded={this.#isPhotoLarge}
                onClick={() => {
                    this.#isPhotoLarge = !this.#isPhotoLarge;
                    this.#draw();
                }}
            >
                {photo.src ? (
                    <img
                        src={photo.src}
                        alt=""
                    />
                ) : (
                    '…'
                )}
                {rows ? (
                    note && <span>≈</span>
                ) : (
                    <span>{[formatTime(photo.time), note].filter(Boolean).join(' · ')}</span>
                )}
            </button>
        );
    }

    #renderCard(boat: Boat, ships: Ship[], seen: VisionBoat[], nav: Navigation | null): JSX.Element | null {
        if (this.#isPlanning) {
            const active = nav && nav.waypoints.length > 1 ? nav.waypoints : null;
            return (
                <PlanCard
                    plan={this.#plan}
                    selected={this.#planned}
                    comma={this.isFloatComma}
                    word={key => this.word(key)}
                    onUndo={() => {
                        this.#planned = null;
                        this.#plan.undo();
                        this.#draw();
                    }}
                    onReverse={() => {
                        this.#planned = null;
                        this.#plan.reverse();
                        this.#draw();
                    }}
                    onDirect={index => {
                        this.#plan.toggleDirect(index);
                        this.#draw();
                    }}
                    onSelect={index => {
                        this.#planned = index;
                        const [from, to] = this.#plan.waypoints.slice(index - 1, index + 1);
                        this.#onShowProblem([{ type: 'land', points: [from, to] }]);
                    }}
                    onDelete={this.#onDeletePlanned}
                    onShow={this.#onShowProblem}
                    active={active && { name: nav!.routeName, count: active.length }}
                    onTakeActive={() => active && this.#usePoints(active)}
                    onOpenGpx={this.#onOpenGpx}
                    onSaveGpx={this.#onSaveGpx}
                    choice={this.#gpxChoice}
                    onChoose={route => {
                        if (route) {
                            this.#usePoints(route.points);
                        } else {
                            this.#gpxChoice = null;
                            this.#draw();
                        }
                    }}
                    note={this.#planNote}
                    onClose={() => this.#setPlanning(false)}
                />
            );
        }
        const selection = this.#selection;
        if (!selection) {
            return null;
        }
        let title: ReactNode;
        let rows: [string, string, boolean?][];
        let photo: Photo | null = null;
        const getPhoto = (of: VisionBoat | undefined): Photo | null =>
            of ? this.#vision.getPhoto(this.socket, of, () => this.#draw()) : null;
        if (selection.kind === 'seen') {
            const seenBoat = seen.find(({ key }) => key === selection.key);
            if (!seenBoat) {
                return null;
            }
            title = seenBoat.name || this.word('boatWithoutAis');
            rows = this.#getSeenRows(boat, seenBoat);
            photo = getPhoto(seenBoat);
        } else if (selection.kind === 'ship') {
            const ship = ships.find(s => s.target.mmsi === selection.mmsi);
            if (!ship) {
                return null;
            }
            title = this.#getShipName(ship.target);
            rows = this.#getShipRows(boat, ship);
            photo = getPhoto(this.#vision.getShip(selection.mmsi));
        } else {
            title = this.#renderPosition('point', selection);
            rows = this.#getPointRows(boat, selection);
        }
        // the picture of a ship with AIS is beside the short values, that of a boat without AIS is what is known of it
        const beside =
            photo && selection.kind === 'ship' && !this.#isPhotoLarge ? Math.min(PHOTO_ROWS, rows.length) : 0;
        const first = rows.length - beside;
        return (
            <div className={`card${photo ? ' pictured' : ''}${photo && this.#isPhotoLarge ? ' large' : ''}`}>
                <header>
                    <h3>{title}</h3>
                    <button
                        type="button"
                        aria-label={this.word('close')}
                        onClick={() => {
                            this.#selection = null;
                            this.#draw();
                        }}
                    >
                        ×
                    </button>
                </header>
                {photo && !beside ? this.#renderPhoto(photo, 0, 0) : null}
                <dl className={beside ? 'shot' : undefined}>
                    {rows.map(([name, value, bad], i) => [
                        <dt key={`${name}-name`}>{name}</dt>,
                        <dd
                            key={`${name}-value`}
                            className={`${bad ? 'bad' : ''}${beside && i >= first ? ' short' : ''}`}
                        >
                            {value}
                        </dd>,
                    ])}
                    {photo && beside ? this.#renderPhoto(photo, beside, first + 1) : null}
                </dl>
                {selection.kind === 'seen' ? <small>{this.word('estimated')}</small> : null}
            </div>
        );
    }

    /** The copyright of the maps that are shown */
    #getCopyright(night: boolean): string {
        return [
            this.#getBase(night).attribution,
            this.#isLayerOn('depths') ? getDepthSource(this.#safetyDepth, night).attribution : '',
            this.#isLayerOn('seamarks') ? SEAMARKS.attribution : '',
        ]
            .filter(Boolean)
            .join(' · ');
    }

    /** How much of the track is shown */
    #renderTrackHours(): JSX.Element {
        const current = this.#trackMs / 3_600_000;
        const hours = [...new Set([...TRACK_HOURS, this.settings.trackHours || DEFAULTS.trackHours])];
        return (
            <div
                key="hours"
                className="hours"
            >
                {hours
                    .sort((a, b) => a - b)
                    .map(value => (
                        <button
                            key={value}
                            type="button"
                            className={value === current ? 'on' : undefined}
                            aria-pressed={value === current}
                            onClick={() => {
                                this.#trackHours = value;
                                this.#draw();
                            }}
                        >
                            {value < 48 ? `${value} h` : `${Math.round(value / 24)} d`}
                        </button>
                    ))}
            </div>
        );
    }

    /** Whose satellite pictures */
    #renderSatellites(): JSX.Element {
        const current = this.#getSatelliteName();
        return (
            <div className="hours sources">
                {SATELLITE_NAMES.map(name => (
                    <button
                        key={name}
                        type="button"
                        className={name === current ? 'on' : undefined}
                        aria-pressed={name === current}
                        onClick={() => {
                            this.#satellite = name;
                            this.#draw();
                        }}
                    >
                        {getSatelliteLabel(name)}
                    </button>
                ))}
            </div>
        );
    }

    #renderMenu(copyright: string): JSX.Element {
        const current = this.#getMapName();
        const recording = this.#recording;
        const maps: [MapName, PlotterWord][] = [
            ['street', 'map'],
            ['satellite', 'satellite'],
        ];
        if (getCustomSource(this.settings.customChart)) {
            maps.unshift(['chart', 'ownChart']);
        }
        return (
            <div className="menu">
                <div className="maps">
                    {maps.map(([name, word]) => (
                        <button
                            key={name}
                            type="button"
                            className={name === current ? 'on' : undefined}
                            aria-pressed={name === current}
                            onClick={() => {
                                this.#map = name;
                                this.#draw();
                            }}
                        >
                            {this.word(word)}
                        </button>
                    ))}
                </div>
                {current === 'satellite' ? this.#renderSatellites() : null}
                {LAYER_WORDS.filter(([name]) => name !== 'seen' || this.#visionIds.length).map(([name, word]) => [
                    <label key={name}>
                        <input
                            type="checkbox"
                            checked={this.#isLayerOn(name)}
                            onChange={() => {
                                this.#layers[name] = !this.#isLayerOn(name);
                                this.#draw();
                            }}
                        />
                        {this.word(word)}
                    </label>,
                    name === 'track' && this.#isLayerOn(name) ? this.#renderTrackHours() : null,
                ])}
                {recording === null ? null : (
                    <>
                        <hr />
                        <label>
                            <input
                                type="checkbox"
                                checked={recording}
                                disabled={this.editMode}
                                onChange={() => {
                                    this.setState(`${this.settings.instance}.track.recording`, !recording).catch(() => {
                                        // the user may not write states
                                    });
                                }}
                            />
                            {this.word('recordTrack')}
                        </label>
                    </>
                )}
                {copyright ? <small>{copyright}</small> : null}
            </div>
        );
    }

    #renderTool(icon: IconName, word: PlotterWord, onClick: () => void, on = false): JSX.Element {
        return (
            <button
                type="button"
                className={`tool ${icon}${on ? ' on' : ''}`}
                title={this.word(word)}
                aria-label={this.word(word)}
                onClick={onClick}
            >
                <Icon path={ICONS[icon]} />
            </button>
        );
    }

    #getValueName(name: BoatValue): string {
        return name === 'pos'
            ? this.word('position')
            : name === 'depth'
              ? this.word('waterDepth')
              : name === 'heading'
                ? 'HDG'
                : name.toUpperCase();
    }

    #renderAlarms(boat: Boat, ships: Ship[]): JSX.Element {
        const comma = this.isFloatComma;
        const isSilent = this.#isSilent;
        const risks = ships.filter(s => s.risk);
        return (
            <div
                className="alarms"
                role="status"
            >
                {isSilent ? <div className="quiet">{this.word('noData')}</div> : null}
                {!isSilent && !boat.pos ? <div className="quiet">{this.word('noPosition')}</div> : null}
                {boat.substitutes.size ? (
                    <div className="quiet substitute">
                        {`≈ ${this.word('substitutes')}: ${[...boat.substitutes].map(name => this.#getValueName(name)).join(', ')}`}
                    </div>
                ) : null}
                {this.#modeRequest?.isLate ? (
                    <div>{`${this.word('notConfirmed')}: ${this.word(MODES[this.#modeRequest.mode].word)}`}</div>
                ) : null}
                {boat.depth !== null && boat.depth < this.#safetyDepth ? (
                    <div>{`${this.word('shallow')}: ${formatNum(boat.depth, 1, comma)} m`}</div>
                ) : null}
                {risks.slice(0, MAX_WARNINGS).map(({ target, approach }) => (
                    <div key={target.mmsi}>
                        {`${this.word('collision')}: ${this.#getShipName(target)}, CPA ${formatDistance(
                            approach?.cpa ?? null,
                            comma,
                        )}, ${formatMinutes(approach?.tcpa ?? null)}`}
                    </div>
                ))}
                {risks.length > MAX_WARNINGS ? <div>{`+${risks.length - MAX_WARNINGS}`}</div> : null}
            </div>
        );
    }

    #renderChart(boat: Boat, nav: Navigation | null, ships: Ship[]): JSX.Element {
        const seen = this.#getSeen(ships);
        const night = this.#night ?? !!this.settings.night;
        const courseUp = this.#courseUp ?? !!this.settings.courseUp;
        const colors = night ? NIGHT : DAY;
        const { w, h } = this.#box;
        const up = courseUp ? (boat.heading ?? boat.cog) : null;
        // without a position: the last known place, else the destination, else the seas of Europe
        const known = this.#center ?? boat.pos ?? this.#track[this.#track.length - 1] ?? nav?.destination;
        const view =
            w && h
                ? makeView(
                      w,
                      h,
                      known ?? { lat: 52, lon: 5 },
                      known ? this.#rangeNm : MAX_RANGE_NM,
                      up === null ? 0 : -up,
                      courseUp,
                  )
                : null;
        this.#view = view;
        const copyright = this.#getCopyright(night);
        const scale = view ? niceBelow((110 * view.metersPerPx) / M_PER_NM) : 0;
        const track = view && this.#makeTrack(view, boat);
        const card = this.#renderCard(boat, ships, seen, nav);
        const approaches = view && this.#renderApproaches(view, boat, ships, colors);

        return (
            <div className={`chart${night ? ' night' : ''}${this.#isPlanning ? ' planning' : ''}`}>
                <svg
                    ref={this.#setChart}
                    viewBox={`0 0 ${w || 1} ${h || 1}`}
                    tabIndex={this.editMode ? undefined : 0}
                    role="application"
                    aria-label={this.word('map')}
                    onPointerDown={this.#onPointerDown}
                    onPointerMove={this.#onPointerMove}
                    onPointerUp={this.#onPointerUp}
                    onPointerCancel={this.#onPointerUp}
                    onKeyDown={this.#onKeyDown}
                >
                    <rect
                        width={w}
                        height={h}
                        fill={colors.water}
                    />
                    {view ? (
                        <>
                            {this.#renderTiles(view, night)}
                            {this.#renderRings(view, boat, colors)}
                            {track ? (
                                <TrackLine
                                    track={track}
                                    colors={colors}
                                />
                            ) : null}
                            {this.#renderRoute(view, boat, nav, colors)}
                            {this.#isLayerOn('route') && this.#plan.waypoints.length ? (
                                <PlannedRoute
                                    view={view}
                                    plan={this.#plan}
                                    colors={colors}
                                    isEditing={this.#isPlanning}
                                    selected={this.#planned}
                                />
                            ) : null}
                            {this.#renderSelection(view, boat, colors)}
                            {approaches?.lines}
                            {this.#renderSeen(view, seen, colors)}
                            {this.#renderShips(
                                view,
                                ships,
                                colors,
                                boat.pos && view.toScreen(boat.pos),
                                this.#renderWindDrop(view, boat, colors),
                                approaches?.covers ?? [],
                            )}
                            {this.#renderBoat(view, boat, colors)}
                        </>
                    ) : null}
                </svg>
                {view ? this.#renderRose(view, boat) : null}
                {this.#renderAlarms(boat, ships)}
                <div className="tools top">
                    {this.#canPlan
                        ? this.#renderTool(
                              'route',
                              'planRoute',
                              () => this.#setPlanning(!this.#isPlanning),
                              this.#isPlanning,
                          )
                        : null}
                    {this.#renderTool(
                        'layers',
                        'layers',
                        () => {
                            this.#menuOpen = !this.#menuOpen;
                            this.#draw();
                        },
                        this.#menuOpen,
                    )}
                    {this.#renderTool(
                        'night',
                        'night',
                        () => {
                            this.#night = !night;
                            this.#draw();
                        },
                        night,
                    )}
                    {document.fullscreenEnabled
                        ? this.#renderTool('fullscreen', 'fullscreen', this.#onFullscreen)
                        : null}
                </div>
                {this.#menuOpen ? this.#renderMenu(copyright) : null}
                <div className="tools bottom">
                    {this.#center || boat.pos
                        ? this.#renderTool(
                              'center',
                              'centerBoat',
                              () => {
                                  this.#center = null;
                                  this.#draw();
                              },
                              // lit while the chart follows the boat
                              !this.#center,
                          )
                        : null}
                    {this.#renderTool('plus', 'zoomIn', () => this.#zoom(0.5))}
                    {this.#renderTool('minus', 'zoomOut', () => this.#zoom(2))}
                </div>
                {card}
                {track && !card ? (
                    <TrackLegend
                        track={track}
                        colors={colors}
                        comma={this.isFloatComma}
                    />
                ) : null}
                {view ? (
                    <div
                        className="scale"
                        style={{ color: colors.ink }}
                    >
                        <i style={{ width: (scale * M_PER_NM) / view.metersPerPx }} />
                        {formatDistance(scale, this.isFloatComma)}
                    </div>
                ) : null}
                <div className="copyright">
                    {this.word('notForNavigation')}
                    {copyright ? <span className="long">{` · ${copyright}`}</span> : null}
                </div>
            </div>
        );
    }

    // ---- the instruments --------------------------------------------------------------------------------------

    /** The bottom of the sea below the boat in the last minutes, with the safety depth */
    #renderDepthChart(): JSX.Element | null {
        if (this.#depths.length < 2) {
            return null;
        }
        const max = Math.max(...this.#depths.map(d => d.depth), this.#safetyDepth) * 1.1;
        const points = this.#depths.map(d => ({
            x: 100 - ((this.#now - d.ts) / DEPTH_WINDOW_MS) * 100,
            y: (d.depth / max) * 30,
        }));
        const limit = (this.#safetyDepth / max) * 30;
        return (
            <svg
                className="spark"
                viewBox="0 0 100 30"
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                <polygon
                    points={`${points[0].x.toFixed(1)},30 ${polyline(points)} 100,${points[points.length - 1].y.toFixed(1)} 100,30`}
                    fill="#B9925A"
                    fillOpacity={0.6}
                />
                <line
                    x2={100}
                    y1={limit}
                    y2={limit}
                    stroke="#FF7A73"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        );
    }

    #renderWindDial(boat: Boat): JSX.Element {
        return (
            <WindDial
                values={boat}
                angles={getDialAngles(boat, this.#unwrapper)}
                history={this.#windHistory}
                historySeconds={DEFAULT_HISTORY_SECONDS}
                closeHauled={DEFAULT_CLOSE_HAULED}
                showSail={!this.#hull.kind?.startsWith('motor')}
                unit="kn"
                speed={kn => formatNum(kn, 1, this.isFloatComma)}
                uid={this.#uid}
                mark={value => (boat.substitutes.has(value) ? '≈' : '')}
                now={this.#now}
                bare
            />
        );
    }

    #setMode(mode: number): void {
        const isOn = mode === this.#mode;
        // standby is always sent: it must not depend on what the autopilot reported last
        if (isOn && mode !== 0) {
            return;
        }
        clearTimeout(this.#modeTimer);
        this.#modeRequest = isOn ? null : { mode, isLate: false };
        const onLate = (): void => {
            clearTimeout(this.#modeTimer);
            this.#modeRequest = { mode, isLate: true };
            this.#draw();
            this.#modeTimer = setTimeout(() => {
                this.#modeRequest = null;
                this.#draw();
            }, MODE_FAILED_MS);
        };
        if (!isOn) {
            this.#modeTimer = setTimeout(onLate, MODE_TIMEOUT_MS);
        }
        this.setState(`${this.settings.instance}.autoPilot.state`, mode).catch(onLate);
        this.#draw();
    }

    /**
     * The buttons of the autopilot: standby, auto and wind, below them the course by some degrees. Off while the bus is
     * silent, the course also while the autopilot does not steer
     */
    #renderSteering(mode: number | null): JSX.Element {
        const request = this.#modeRequest;
        return (
            <div
                className="steer"
                role="group"
                aria-label={this.word('autopilot')}
            >
                <div className="modes">
                    {MODES.slice(0, 3).map(m => (
                        <button
                            key={m.val}
                            type="button"
                            className={request?.mode === m.val && !request.isLate ? 'pending' : undefined}
                            style={{ '--mode': m.color } as CSSProperties}
                            aria-pressed={mode === m.val}
                            aria-label={`${this.word('autopilot')}: ${this.word(m.word)}`}
                            disabled={this.editMode || this.#isSilent}
                            onClick={() => this.#setMode(m.val)}
                        >
                            {this.word(m.word)}
                        </button>
                    ))}
                </div>
                {PILOT_STEPS.map(step => {
                    const command = this.editMode ? null : getPilotCommand(mode, step);
                    return (
                        <button
                            key={step}
                            type="button"
                            disabled={!command}
                            onClick={() =>
                                command &&
                                void this.setState(`${this.settings.instance}.autoPilot.${command.id}`, command.val)
                            }
                        >
                            {getStepLabel(step)}
                        </button>
                    );
                })}
            </div>
        );
    }

    /**
     * The wind or the autopilot; a touch on the dial or on the names above it switches. Without an autopilot there is
     * nothing to switch, and without a rudder angle no rudder.
     */
    #renderDial(boat: Boat, isCompact: boolean): JSX.Element {
        const comma = this.isFloatComma;
        const pilot = this.#getPilot(boat);
        const force = beaufort(boat.tws);
        const mode = MODES.find(m => m.val === pilot.mode);
        // compact there is no dial, only the wind
        const hasPilot = this.#hasPilot;
        const isPilot = hasPilot && !isCompact && (this.#dial ?? this.settings.dial) === 'autopilot';
        const show = (dial: DialName): void => {
            this.#dial = dial;
            this.#draw();
        };
        const has = (value: BoatValue): boolean => boat.substitutes.has(value);
        const tws = (className: string): JSX.Element => (
            <Reading
                className={`${className} yellow`}
                name="TWS"
                value={formatNum(boat.tws, 1, comma)}
                unit="kn"
                substitute={has('tws')}
            />
        );
        const stw = (className: string): JSX.Element => (
            <Reading
                className={`${className} blue extra`}
                name="STW"
                value={formatNum(boat.stw, 1, comma)}
                unit="kn"
                substitute={has('stw')}
            />
        );
        const twd = (className: string): JSX.Element => (
            <Reading
                className={`${className} yellow extra`}
                name="TWD"
                value={`${pad3(boat.twd)}°`}
                substitute={has('twd')}
            />
        );
        const bft = force === null ? null : <small>{`${force} Bft`}</small>;
        const dial = isPilot ? (
            <PilotDial
                values={pilot}
                showAwa={false}
                showRudder={false}
                word={key => this.word(key)}
                lang={this.systemLang}
                uid={this.#uid}
                unwrapper={this.#unwrapper}
                bare
            />
        ) : (
            this.#renderWindDial(boat)
        );
        return (
            <section className={isPilot ? 'gauge pilot' : 'gauge'}>
                {hasPilot ? (
                    <>
                        <div className="tabs">
                            <button
                                type="button"
                                aria-pressed={!isPilot}
                                onClick={() => show('wind')}
                            >
                                {this.word('wind')}
                                {bft}
                            </button>
                            <button
                                type="button"
                                aria-pressed={isPilot}
                                onClick={() => show('autopilot')}
                            >
                                {mode?.val ? (
                                    <i
                                        title={this.word(mode.word)}
                                        style={{ background: mode.color }}
                                    />
                                ) : null}
                                {this.word('autopilot')}
                            </button>
                        </div>
                        <button
                            type="button"
                            className="face"
                            aria-label={this.word(isPilot ? 'wind' : 'autopilot')}
                            onClick={() => show(isPilot ? 'wind' : 'autopilot')}
                        >
                            {dial}
                        </button>
                    </>
                ) : (
                    <>
                        <div className="tabs title">
                            {this.word('wind')}
                            {bft}
                        </div>
                        <div className="face">{dial}</div>
                    </>
                )}
                {isPilot ? (
                    <>
                        <Reading
                            className="tl"
                            name="HDG"
                            value={`${pad3(boat.heading)}°`}
                            substitute={has('heading')}
                        />
                        <Reading
                            className="tr orange"
                            name="AWA"
                            value={boat.awa === null ? '—' : `${Math.abs(Math.round(boat.awa))}°`}
                        />
                        {tws('bl')}
                        {twd('bm')}
                        {stw('br')}
                    </>
                ) : (
                    <>
                        <Reading
                            className="tl orange"
                            name="AWS"
                            value={formatNum(boat.aws, 1, comma)}
                            unit="kn"
                            substitute={has('aws')}
                        />
                        {tws('tr')}
                        {stw('bl')}
                        {twd('br')}
                    </>
                )}
                {boat.rudder === null ? null : (
                    <RudderBar
                        name={this.word('rudder')}
                        angle={boat.rudder}
                        lang={this.systemLang}
                    />
                )}
                {isPilot ? this.#renderSteering(pilot.mode) : null}
            </section>
        );
    }

    #renderNavigation(nav: Navigation): JSX.Element {
        const comma = this.isFloatComma;
        const { minutes, xte } = nav;
        // more than some days ahead a time of day says nothing
        const eta =
            minutes === null || minutes > 100 * 60
                ? '—'
                : new Date(Date.now() + minutes * 60_000).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      hourCycle: 'h23',
                  });
        // where to steer: right of the leg the boat has to go to port
        const steer = xte === null || !nav.xteSide || Math.abs(xte) < 5 ? '' : xte > 0 ? '◀ ' : '▶ ';
        return (
            <section className="route">
                <Cell
                    className="target"
                    name={nav.routeName || this.word('waypoint')}
                    value={nav.destination.name || `WP ${nav.destination.id}`}
                />
                <div className="pair">
                    <DistanceCell
                        name="DTW"
                        nm={nav.distance}
                        comma={comma}
                    />
                    <Cell
                        name="BTW"
                        value={`${pad3(nav.bearing)}°`}
                    />
                </div>
                <div className="pair extra">
                    <DistanceCell
                        name="XTE"
                        nm={xte === null ? null : Math.abs(xte) / M_PER_NM}
                        comma={comma}
                        prefix={steer}
                    />
                    <Cell
                        name="ETA"
                        value={eta}
                    />
                </div>
            </section>
        );
    }

    #renderPanel(boat: Boat, nav: Navigation | null, isCompact: boolean): JSX.Element {
        const comma = this.isFloatComma;
        const isShallow = boat.depth !== null && boat.depth < this.#safetyDepth;
        const name = String(this.states[`${this.settings.instance}.info.boatName`]?.val || '');
        return (
            <div className="panel">
                <div className={nav ? 'values routed' : 'values'}>
                    <header>
                        <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path d={ICONS.boat} />
                        </svg>
                        <h2 title={name}>{name}</h2>
                        <button
                            type="button"
                            onClick={() => {
                                this.#compact = !isCompact;
                                this.#draw();
                            }}
                        >
                            {this.word(isCompact ? 'details' : 'compact')}
                        </button>
                    </header>
                    <div className={isShallow ? 'depth bad' : 'depth'}>
                        <Cell
                            className={boat.depth === null ? 'none' : ''}
                            name={this.word('waterDepth')}
                            value={formatNum(boat.depth, boat.depth !== null && boat.depth >= 100 ? 0 : 1, comma)}
                            unit="m"
                            substitute={boat.substitutes.has('depth')}
                        />
                        {boat.depth === null ? <span>{this.word('noReading')}</span> : this.#renderDepthChart()}
                    </div>
                    <div className="pair">
                        <Cell
                            name="SOG"
                            value={formatNum(boat.sog, 1, comma)}
                            unit="kn"
                            substitute={boat.substitutes.has('sog')}
                        />
                        <Cell
                            name="COG"
                            value={`${pad3(boat.cog)}°`}
                            substitute={boat.substitutes.has('cog')}
                        />
                    </div>
                    {this.#renderDial(boat, isCompact)}
                    {nav ? this.#renderNavigation(nav) : null}
                    {this.#renderPosition(
                        'boat',
                        boat.pos,
                        'position extra',
                        <svg
                            viewBox="-13 -13 26 26"
                            aria-hidden="true"
                        >
                            <path d="M 0 -13 V -6 M 0 13 V 6 M -13 0 H -6 M 13 0 H 6" />
                            <circle r={9} />
                            <circle r={2.2} />
                        </svg>,
                        boat.substitutes.has('pos'),
                    )}
                </div>
            </div>
        );
    }

    protected override renderContent(): JSX.Element {
        const instance = this.settings.instance;
        if (!instance) {
            return (
                <Hint
                    text={this.word('chooseInstance')}
                    editMode={this.editMode}
                />
            );
        }
        if (this.socket && (this.#discoveredSocket !== this.socket || this.#discoveredInstance !== instance)) {
            if (this.#discoveredInstance !== instance) {
                // another boat
                this.#ais.clear();
                this.#depths = [];
                this.#windHistory = [];
                this.#selection = null;
                this.#center = null;
                this.#isPlanning = false;
                this.#planned = null;
            }
            this.#discoveredSocket = this.socket;
            this.#discoveredInstance = instance;
            this.#newest = 0;
            void this.#discover();
        }
        this.#updateClock();
        const boat = this.#getBoat();
        this.#updateDepths(boat);
        this.#updateWind(boat);
        this.#updateTrack(boat);
        this.#updatePlan();
        const nav = this.#getNavigation(boat);
        const ships = this.#getShips(boat);
        const isCompact = this.#compact ?? !!this.settings.compact;
        return (
            <div className={`plotter${this.editMode ? ' edit' : ''}${isCompact ? ' compact' : ''}`}>
                {this.#renderChart(boat, nav, ships)}
                {(this.settings.showInstruments ?? true) ? this.#renderPanel(boat, nav, isCompact) : null}
            </div>
        );
    }
}

defineWebComponent(getTag('chart-plotter'), NmeaChartPlotterElement);
