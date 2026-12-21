/**
 * The chart plotter as a web component: `<iob-nmea-chart-plotter>` - a sea chart with the boat, and beside it the
 * instruments one needs while steering. It has no native widget.
 *
 * The chart: a street map (or satellite, or a chart of the own) with the depths as colored areas and the sea marks
 * (`charts.ts`), the boat with its heading and its COG vector, the track, the active route, the AIS targets with
 * their vectors and names, range rings and a scale. It follows the boat until it is moved; north up or course up,
 * for the day or for the night. A tap on a ship shows its data with CPA and TCPA, a tap on the water the position,
 * bearing, distance and the depth on the chart.
 *
 * The instruments: depth with its last minutes, SOG, COG, heading, speed through the water, the wind and the way
 * to the waypoint. Water below the safety depth and ships that come too close turn red.
 *
 * The element measures its chart (`ResizeObserver`), against the custom of the other components: the symbols and
 * texts of a chart keep their size when it gets bigger, only the visible part of the world changes.
 */
import type { JSX, KeyboardEvent, PointerEvent, ReactNode } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import { AIS_DETAIL_GROUPS, AIS_GROUPS, AisTargets, DISCOVERY_MS, findAisStates, type AisTarget } from './ais';
import { getChartDepth, getCustomSource, getDepthSource, SEAMARKS } from './charts';
import {
    APPARENT_WIND,
    type ChartColors,
    CSS,
    DANGER,
    DAY,
    type IconName,
    ICONS,
    NIGHT,
    TRUE_WIND,
} from './chartStyles';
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
import { Hint } from './Hint';
import type { WordKey } from './i18n';
import { MapTiles, TILE_SOURCES, type TileSource } from './MapTiles';
import {
    type Approach,
    beaufort,
    bearingTo,
    closestApproach,
    crossTrack,
    DEG_TO_RAD,
    formatCoordinate,
    formatNum,
    haversine,
    labelDistance,
    M_PER_NM,
    movePoint,
    normDeg,
    pad3,
    polar,
    sectorPath,
    windArrow,
} from './nautic';
import { NmeaElement, SYSTEM_CONFIG } from './NmeaElement';
import { loadTrack, thinTrack, type TrackPoint } from './track';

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
/** Ships slower than this (kn) lie in a harbor or at anchor: no vector, no collision warning */
const MIN_SPEED = 0.5;
/** Farther than this from the finger (px) nothing is hit */
const HIT_RADIUS = 24;
/** A finger that moves less than this (px) taps */
const TAP_TOLERANCE = 8;
/** The names of the ships are shown for up to so many of them */
const MAX_LABELS = 40;
/** Values of the history, the newest: at one position per second almost three hours */
const MAX_HISTORY = 10_000;
/** Points of the track that are drawn */
const MAX_TRACK = 2000;
/** The most urgent warnings are written out, the others counted */
const MAX_WARNINGS = 2;
/** What an arrow key moves the chart by, px */
const KEY_STEP = 60;

/** The hull of the boat, the bow up */
const BOAT_PATH = 'M 0 -22 C 8 -12 10 0 9 15 Q 0 19 -9 15 C -10 0 -8 -12 0 -22 Z';

type PlotterWord = WordKey | ChartWordKey;
type LayerName = 'depths' | 'seamarks' | 'ais' | 'route' | 'track' | 'wind' | 'rings';
type MapName = 'chart' | 'street' | 'satellite';

const LAYER_WORDS: [LayerName, PlotterWord][] = [
    ['depths', 'depths'],
    ['seamarks', 'seamarks'],
    ['ais', 'aisTargets'],
    ['route', 'route'],
    ['track', 'track'],
    ['wind', 'windArrow'],
    ['rings', 'rangeRings'],
];

interface Waypoint extends Point {
    id: number;
    name: string;
}

type Selection =
    | { kind: 'ship'; mmsi: string }
    /** The depth of the chart: undefined while it is asked for */
    | ({ kind: 'point'; depth?: number | null } & Point);

/** The values of the boat at the moment of drawing; null: unknown or too old */
interface Boat {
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
}

/** Another ship, seen from the boat */
interface Ship {
    target: AisTarget;
    approach: Approach | null;
    /** It comes too close */
    risk: boolean;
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
    name: string;
    value: string;
    unit?: string;
    className?: string;
    children?: ReactNode;
}): JSX.Element {
    return (
        <div className={`cell ${props.className || ''}`}>
            <div className="name">{props.name}</div>
            <div className="num">
                {props.value}
                {props.unit ? <small>{props.unit}</small> : null}
            </div>
            {props.children}
        </div>
    );
}

/** A ship points where it heads, a sea mark is a diamond, search and rescue a circle with a cross */
function ShipSymbol({ target, direction }: { target: AisTarget; direction: number | null }): JSX.Element {
    if (target.cls === 'AtoN') {
        return <path d="M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -3 V 3 M -3 0 H 3" />;
    }
    if (target.cls === 'SAR') {
        return <path d="M 0 -9 A 9 9 0 1 0 0.01 -9 M -5 0 H 5 M 0 -5 V 5" />;
    }
    if (direction === null) {
        return <circle r={6} />;
    }
    return (
        <path
            d="M 0 -13 L 7.5 9 L -7.5 9 Z"
            transform={`rotate(${direction})`}
        />
    );
}

/** A distance in NM; meters below 0.1 NM */
function DistanceCell(props: {
    name: string;
    nm: number | null;
    comma: boolean;
    prefix?: string;
    className?: string;
}): JSX.Element {
    const [value, unit] = formatDistance(props.nm, props.comma).split(' ');
    return (
        <Cell
            className={`long ${props.className || ''}`}
            name={props.name}
            value={`${props.prefix || ''}${value}`}
            unit={unit}
        />
    );
}

class NmeaChartPlotterElement extends NmeaElement<ChartPlotterSettings> {
    readonly #ais = new AisTargets();

    #aisIds: string[] = [];

    #aisInstance = '';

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

    #map: MapName | null = null;

    readonly #layers: Partial<Record<LayerName, boolean>> = {};

    #menuOpen = false;

    #selection: Selection | null = null;

    /** The ships as they were drawn last */
    #drawnShips: { mmsi: string; at: Pixel }[] = [];

    #track: TrackPoint[] = [];

    #trackOf = '';

    #trackLoaded = '';

    #depths: { ts: number; depth: number }[] = [];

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
        super(CSS);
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
                'navigationData.destinationLatitude',
                'navigationData.destinationLongitude',
                'navigationData.destinationWaypointNumber',
                'crossTrackError.xte',
                'navigationRouteWpInformation.routeName',
                'navigationRouteWpInformation.list',
            ].map(name => `${instance}.${name}`),
            ...(this.#aisInstance === instance ? this.#aisIds : []),
        ];
    }

    /** Looks for the AIS states below the channels of the adapter */
    async #discover(): Promise<void> {
        const socket = this.socket;
        const instance = this.settings.instance;
        if (!socket || !instance) {
            return;
        }
        const ids = await findAisStates(socket, instance, [...AIS_GROUPS, ...AIS_DETAIL_GROUPS]);
        if (socket !== this.socket || instance !== this.settings.instance) {
            return;
        }
        if (instance !== this.#aisInstance || ids.join() !== this.#aisIds.join()) {
            this.#aisIds = ids;
            this.#aisInstance = instance;
            // the base class asks `getStateIds()` again when the settings are set
            const settings = this.settings;
            this.settings = settings;
        }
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
        return this.settings.safetyDepth || DEFAULTS.safetyDepth;
    }

    get #vectorHours(): number {
        return (this.settings.vectorMinutes || DEFAULTS.vectorMinutes) / 60;
    }

    /** The clock of ioBroker: a tablet on board may be minutes off, and every value would look too old */
    #updateClock(): void {
        const local = Date.now();
        for (const state of Object.values(this.states)) {
            if (state && state.ts > this.#newest) {
                // it was written just now, or not long before the element was opened
                this.#newest = state.ts;
                this.#clockOffset = local - state.ts;
            }
        }
        this.#now = local - this.#clockOffset;
    }

    get #staleMs(): number {
        const adapter = this.objects[`system.adapter.${this.settings.instance}`];
        const every = Number((adapter?.native as { updateAtLeastEveryMs?: unknown } | undefined)?.updateAtLeastEveryMs);
        return Math.max(MIN_STALE_MS, Number.isFinite(every) ? every * 1.5 : 0);
    }

    /** The instance does not run or the bus is silent: nothing on it is true any more */
    get #isSilent(): boolean {
        const instance = this.settings.instance;
        const isOff = (id: string): boolean => {
            const state = this.states[id];
            return !!state && !state.val;
        };
        return isOff(`system.adapter.${instance}.alive`) || isOff(`${instance}.info.connection`);
    }

    /** The state of the instance, null if it is too old */
    #fresh(id: string): ioBroker.State | null {
        const state = this.#isSilent ? null : this.states[`${this.settings.instance}.${id}`];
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
        const twa = this.#value('windData.windAngleTrue');
        return {
            pos: rapid && (!gnss || rapid.ts >= gnss.ts) ? rapid : gnss,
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
        };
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

    /** The track: from the default history instance, if it logs the position, and since the element is shown */
    #updateTrack(boat: Boat): void {
        const instance = this.settings.instance || '';
        if (this.#trackOf !== instance) {
            this.#trackOf = instance;
            this.#track = [];
        }
        const windowMs = (this.settings.trackHours ?? DEFAULTS.trackHours) * 3_600_000;
        if (boat.pos) {
            const last = this.#track[this.#track.length - 1];
            // a boat in the harbor makes no track
            if (!last || haversine(last.lat, last.lon, boat.pos.lat, boat.pos.lon) >= 5) {
                this.#track.push({ lat: boat.pos.lat, lon: boat.pos.lon, ts: this.#now });
                if (this.#track.length > 2 * MAX_TRACK) {
                    this.#track = thinTrack(this.#track, MAX_TRACK);
                }
            }
        }
        const start = this.#now - windowMs;
        if (this.#track.length && this.#track[0].ts < start) {
            this.#track = this.#track.filter(p => p.ts >= start);
        }
        const history = this.defaultHistory;
        const latId = `${instance}.gnssPositionData.latitude`;
        const lonId = `${instance}.gnssPositionData.longitude`;
        const key = `${instance}|${history}|${windowMs}`;
        if (windowMs && history && this.objects[latId] && this.objects[lonId] && this.#trackLoaded !== key) {
            this.#trackLoaded = key;
            void loadTrack(this.socket, history, this.objects, latId, lonId, windowMs, MAX_HISTORY).then(points => {
                if (points?.length && this.#trackLoaded === key) {
                    const first = this.#track[0]?.ts ?? Infinity;
                    const older = points.filter(p => p.ts < first && (p.lat || p.lon));
                    this.#track = [...thinTrack(older, MAX_TRACK), ...this.#track];
                    this.#draw();
                }
            });
        }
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
        const ownMmsi = (settings.ownMmsi || '').trim();
        const cpaLimit = settings.cpaNm ?? DEFAULTS.cpaNm;
        const tcpaLimit = settings.tcpaMinutes ?? DEFAULTS.tcpaMinutes;
        const ships: Ship[] = [];
        for (const target of this.#ais.targets.values()) {
            const age = Math.max(0, this.#now - target.lastSeen);
            if (target.own || target.mmsi === ownMmsi || age > staleMinutes * 60_000) {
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

    readonly #onWheel = (e: WheelEvent): void => {
        if (!this.editMode) {
            e.preventDefault();
            this.#zoom(2 ** (Math.max(-100, Math.min(100, e.deltaY)) / 250), this.#toPixel(e));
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
        this.#gesture = null;
        if (known && gesture && !gesture.moved && e.type === 'pointerup') {
            this.#tap(gesture.start);
        }
    };

    #tap(at: Pixel): void {
        let nearest = '';
        let distance = HIT_RADIUS;
        for (const ship of this.#drawnShips) {
            const d = Math.hypot(ship.at.x - at.x, ship.at.y - at.y);
            if (d < distance) {
                nearest = ship.mmsi;
                distance = d;
            }
        }
        if (nearest) {
            this.#selection = { kind: 'ship', mmsi: nearest };
        } else if (this.#selection) {
            this.#selection = null;
        } else if (this.#view) {
            const point = this.#view.toEarth(at);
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
            case 'Escape':
                this.#selection = null;
                this.#menuOpen = false;
                this.#draw();
                break;
            default:
                return;
        }
        e.preventDefault();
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

    #getBase(night: boolean): TileSource {
        const name = this.#getMapName();
        const custom = name === 'chart' ? getCustomSource(this.settings.customChart) : null;
        if (custom) {
            return custom;
        }
        if (name === 'satellite') {
            return TILE_SOURCES.satellite;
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

    #renderTrack(view: ChartView, boat: Boat, colors: ChartColors): JSX.Element | null {
        if (!this.#isLayerOn('track')) {
            return null;
        }
        const points: Pixel[] = [];
        for (const p of boat.pos ? [...this.#track, boat.pos] : this.#track) {
            const at = view.toScreen(p);
            const last = points[points.length - 1];
            // hours of positions, but only so many as one can see
            if (!last || Math.hypot(at.x - last.x, at.y - last.y) >= 2) {
                points.push(at);
            }
        }
        return points.length < 2 ? null : (
            <polyline
                points={polyline(points)}
                fill="none"
                stroke={colors.track}
                strokeOpacity={0.8}
                strokeWidth={2.5}
                strokeDasharray="0.1 5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        );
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

    /** The ships, and between them the arrow of the wind: it never covers one that comes too close */
    #renderShips(view: ChartView, ships: Ship[], colors: ChartColors, wind: JSX.Element | null): JSX.Element | null {
        this.#drawnShips = [];
        if (!this.#isLayerOn('ais')) {
            return wind;
        }
        const selected = this.#selection?.kind === 'ship' ? this.#selection.mmsi : '';
        const visible = ships
            .map(ship => ({ ...ship, at: view.toScreen(ship.target) }))
            .filter(({ at }) => at.x > -60 && at.y > -60 && at.x < view.w + 60 && at.y < view.h + 60);
        const drawn: JSX.Element[] = [];
        const dangerous: JSX.Element[] = [];
        // the most urgent one last, on top of the others
        for (const { target, risk, at } of visible.reverse()) {
            this.#drawnShips.push({ mmsi: target.mmsi, at });
            const isShip = target.cls !== 'AtoN' && target.cls !== 'SAR';
            const color = risk ? DANGER : target.cls === 'AtoN' ? colors.aton : colors.ais;
            const moving = target.sog >= MIN_SPEED && Number.isFinite(target.cog);
            const direction = Number.isFinite(target.heading) ? target.heading : moving ? target.cog : null;
            const to = moving
                ? view.toScreen(
                      movePoint(target.lat, target.lon, target.cog, target.sog * this.#vectorHours * M_PER_NM),
                  )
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
                                r={20}
                                fill="none"
                                stroke={risk ? DANGER : colors.ink}
                                strokeWidth={2.5}
                            />
                        ) : null}
                        <g
                            fill={isShip ? color : colors.halo}
                            fillOpacity={moving || risk || !isShip ? 1 : 0.55}
                            stroke={isShip ? colors.halo : color}
                            strokeWidth={isShip ? 1.5 : 2}
                            strokeLinejoin="round"
                        >
                            <ShipSymbol
                                target={target}
                                direction={direction === null ? null : direction + view.rotation}
                            />
                        </g>
                        {risk || target.mmsi === selected || visible.length <= MAX_LABELS ? (
                            <text
                                x={14}
                                y={16}
                                fill={risk ? DANGER : colors.ink}
                                stroke={colors.halo}
                                fontSize={12}
                                fontWeight={risk ? 700 : 400}
                            >
                                {this.#getShipName(target)}
                            </text>
                        ) : null}
                    </g>
                </g>,
            );
        }
        return (
            <g>
                {drawn}
                {wind}
                {dangerous}
            </g>
        );
    }

    /** The true wind at the boat, as chart plotters show it: an arrow that blows at the boat, at its end the TWS */
    #renderWindArrow(view: ChartView, boat: Boat): JSX.Element | null {
        if (!boat.pos || boat.twd === null || !this.#isLayerOn('wind')) {
            return null;
        }
        const at = view.toScreen(boat.pos);
        const from = boat.twd + view.rotation;
        // smaller on a small chart
        const scale = Math.min(1, Math.max(0.6, Math.min(view.w, view.h) / 400));
        const { path, tail } = windArrow(boat.tws, 30);
        const speed = formatNum(boat.tws, 1, this.isFloatComma);
        const width = 58 + speed.length * 9;
        const height = 24;
        const label = polar(at.x, at.y, (tail + 4 + labelDistance(width, height, from)) * scale, from);
        return (
            <g className="wind-arrow">
                <path
                    d={path}
                    transform={`translate(${at.x} ${at.y}) rotate(${from}) scale(${scale})`}
                    fill={TRUE_WIND}
                    stroke="#0B1218"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                />
                {boat.tws === null ? null : (
                    <g transform={`translate(${label.x} ${label.y}) scale(${scale})`}>
                        <rect
                            x={-width / 2}
                            y={-height / 2}
                            width={width}
                            height={height}
                            rx={5}
                            fill="#0B1218"
                            fillOpacity={0.86}
                        />
                        <text
                            y={6}
                            fill={TRUE_WIND}
                            fontSize={11}
                            textAnchor="middle"
                        >
                            {'TWS '}
                            <tspan
                                fontSize={16}
                                fontWeight={700}
                            >
                                {speed}
                            </tspan>
                            {' kn'}
                        </text>
                    </g>
                )}
            </g>
        );
    }

    #renderBoat(view: ChartView, boat: Boat, colors: ChartColors): JSX.Element | null {
        if (!boat.pos) {
            return null;
        }
        const at = view.toScreen(boat.pos);
        const direction = boat.heading ?? boat.cog;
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
                    transform={`translate(${at.x} ${at.y}) rotate(${(direction ?? 0) + view.rotation})`}
                    fill={colors.boat}
                    stroke={colors.halo}
                    strokeWidth={2.5}
                >
                    {direction === null ? <circle r={9} /> : <path d={BOAT_PATH} />}
                </g>
            </g>
        );
    }

    /** The point that was tapped, or where the ship that was tapped comes closest */
    #renderSelection(view: ChartView, boat: Boat, ships: Ship[], colors: ChartColors): JSX.Element | null {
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
        const ship = selection && ships.find(s => s.target.mmsi === selection.mmsi);
        const tcpa = ship?.approach?.tcpa;
        if (!ship || !tcpa || !boat.pos) {
            return null;
        }
        const { target } = ship;
        const age = Math.max(0, this.#now - target.lastSeen) / 3_600_000;
        const own = view.toScreen(
            movePoint(boat.pos.lat, boat.pos.lon, boat.cog ?? 0, (boat.sog ?? 0) * (tcpa / 60) * M_PER_NM),
        );
        const other = view.toScreen(
            movePoint(target.lat, target.lon, target.cog || 0, target.sog * (tcpa / 60 + age) * M_PER_NM),
        );
        return (
            <g
                stroke={ship.risk ? DANGER : colors.ink}
                fill={colors.halo}
                strokeWidth={2}
            >
                <line
                    x1={own.x}
                    y1={own.y}
                    x2={other.x}
                    y2={other.y}
                    strokeDasharray="4 4"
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
        );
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
                        <path
                            d="M 0 24 L -9 4 L -3 6 L -3 -24 L 3 -24 L 3 6 L 9 4 Z"
                            fill={TRUE_WIND}
                            stroke="#0B1218"
                            strokeWidth={1.5}
                            transform={`rotate(${boat.twd + view.rotation})`}
                        />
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

    #getPointRows(boat: Boat, point: Point & { depth?: number | null }): [string, string, boolean?][] {
        const comma = this.isFloatComma;
        const rows: [string, string, boolean?][] = [];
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

    #renderCard(boat: Boat, ships: Ship[]): JSX.Element | null {
        const selection = this.#selection;
        if (!selection) {
            return null;
        }
        const comma = this.isFloatComma;
        let title: ReactNode;
        let rows: [string, string, boolean?][];
        if (selection.kind === 'ship') {
            const ship = ships.find(s => s.target.mmsi === selection.mmsi);
            if (!ship) {
                return null;
            }
            title = this.#getShipName(ship.target);
            rows = this.#getShipRows(boat, ship);
        } else {
            title = (
                <>
                    {formatCoordinate(selection.lat, 'lat', comma)}
                    <br />
                    {formatCoordinate(selection.lon, 'lon', comma)}
                </>
            );
            rows = this.#getPointRows(boat, selection);
        }
        return (
            <div className="card">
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
                <dl>
                    {rows.map(([name, value, bad]) => [
                        <dt key={`${name}-name`}>{name}</dt>,
                        <dd
                            key={`${name}-value`}
                            className={bad ? 'bad' : undefined}
                        >
                            {value}
                        </dd>,
                    ])}
                </dl>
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

    #renderMenu(copyright: string): JSX.Element {
        const current = this.#getMapName();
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
                {LAYER_WORDS.map(([name, word]) => (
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
                    </label>
                ))}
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

        return (
            <div className={night ? 'chart night' : 'chart'}>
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
                            {this.#renderTrack(view, boat, colors)}
                            {this.#renderRoute(view, boat, nav, colors)}
                            {this.#renderSelection(view, boat, ships, colors)}
                            {this.#renderShips(view, ships, colors, this.#renderWindArrow(view, boat))}
                            {this.#renderBoat(view, boat, colors)}
                        </>
                    ) : null}
                </svg>
                {view ? this.#renderRose(view, boat) : null}
                {this.#renderAlarms(boat, ships)}
                <div className="tools top">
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
                    {this.#center
                        ? this.#renderTool('center', 'centerBoat', () => {
                              this.#center = null;
                              this.#draw();
                          })
                        : null}
                    {this.#renderTool('plus', 'zoomIn', () => this.#zoom(0.5))}
                    {this.#renderTool('minus', 'zoomOut', () => this.#zoom(2))}
                </div>
                {this.#renderCard(boat, ships)}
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

    #renderWind(boat: Boat): JSX.Element {
        const comma = this.isFloatComma;
        const force = beaufort(boat.tws);
        const renderHand = (angle: number | null, color: string): JSX.Element | null =>
            angle === null ? null : (
                <path
                    d="M 0 -25 L 7 -46 L -7 -46 Z"
                    fill={color}
                    stroke="#0B1218"
                    transform={`rotate(${angle})`}
                />
            );
        return (
            <div className="cell wide tall">
                <div className="wind">
                    <svg
                        viewBox="-50 -50 100 100"
                        aria-hidden="true"
                    >
                        <circle
                            r={47}
                            fill="none"
                            stroke="#2A3A47"
                            strokeWidth={5}
                        />
                        <path
                            d={sectorPath(0, 0, 44.5, 49.5, -60, -20)}
                            fill="#D3372F"
                        />
                        <path
                            d={sectorPath(0, 0, 44.5, 49.5, 20, 60)}
                            fill="#2C9A46"
                        />
                        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => (
                            <line
                                key={a}
                                y1={-43}
                                y2={a % 90 ? -39 : -35}
                                stroke="#93A7B8"
                                strokeWidth={1.5}
                                transform={`rotate(${a})`}
                            />
                        ))}
                        <path
                            d={BOAT_PATH}
                            fill="none"
                            stroke="#93A7B8"
                            strokeWidth={2}
                        />
                        {renderHand(boat.twa, TRUE_WIND)}
                        {renderHand(boat.awa, APPARENT_WIND)}
                    </svg>
                    <div>
                        <div
                            className="name"
                            style={{ color: TRUE_WIND }}
                        >
                            TWS
                        </div>
                        <div className="num">
                            {formatNum(boat.tws, 1, comma)}
                            <small>kn</small>
                        </div>
                        <div
                            className="name"
                            style={{ color: APPARENT_WIND }}
                        >
                            AWS
                        </div>
                        <div className="num">
                            {formatNum(boat.aws, 1, comma)}
                            <small>kn</small>
                        </div>
                    </div>
                </div>
                <div className="sub">
                    {`TWD ${pad3(boat.twd)}°${force === null ? '' : ` · ${this.word('windForce')} ${force}`}`}
                </div>
            </div>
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
            <>
                <Cell
                    className="wide long extra"
                    name={nav.routeName || this.word('waypoint')}
                    value={nav.destination.name || `WP ${nav.destination.id}`}
                />
                <DistanceCell
                    name="DTW"
                    nm={nav.distance}
                    comma={comma}
                />
                <Cell
                    className="long"
                    name="BTW"
                    value={`${pad3(nav.bearing)}°`}
                />
                <DistanceCell
                    className="extra"
                    name="XTE"
                    nm={xte === null ? null : Math.abs(xte) / M_PER_NM}
                    comma={comma}
                    prefix={steer}
                />
                <Cell
                    className="long extra"
                    name="ETA"
                    value={eta}
                />
            </>
        );
    }

    #renderPanel(boat: Boat, nav: Navigation | null): JSX.Element {
        const comma = this.isFloatComma;
        const isShallow = boat.depth !== null && boat.depth < this.#safetyDepth;
        return (
            <div className="panel">
                <div className="values">
                    <Cell
                        className={isShallow ? 'wide tall depth bad' : 'wide tall depth'}
                        name={this.word('waterDepth')}
                        value={formatNum(boat.depth, boat.depth !== null && boat.depth >= 100 ? 0 : 1, comma)}
                        unit="m"
                    >
                        {this.#renderDepthChart()}
                    </Cell>
                    <Cell
                        name="SOG"
                        value={formatNum(boat.sog, 1, comma)}
                        unit="kn"
                    />
                    <Cell
                        name="COG"
                        value={`${pad3(boat.cog)}°`}
                    />
                    <Cell
                        className="extra"
                        name="STW"
                        value={formatNum(boat.stw, 1, comma)}
                        unit="kn"
                    />
                    <Cell
                        className="extra"
                        name="HDG"
                        value={`${pad3(boat.heading)}°`}
                    />
                    {this.#renderWind(boat)}
                    {nav ? this.#renderNavigation(nav) : null}
                    <div className="cell wide extra">
                        <div className="name">{this.word('position')}</div>
                        <div className="sub">
                            {boat.pos ? formatCoordinate(boat.pos.lat, 'lat', comma) : '—'}
                            <br />
                            {boat.pos ? formatCoordinate(boat.pos.lon, 'lon', comma) : '—'}
                        </div>
                    </div>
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
                this.#selection = null;
                this.#center = null;
            }
            this.#discoveredSocket = this.socket;
            this.#discoveredInstance = instance;
            this.#newest = 0;
            void this.#discover();
        }
        this.#updateClock();
        const boat = this.#getBoat();
        this.#updateDepths(boat);
        this.#updateTrack(boat);
        const nav = this.#getNavigation(boat);
        const ships = this.#getShips(boat);
        return (
            <div className={this.editMode ? 'plotter edit' : 'plotter'}>
                {this.#renderChart(boat, nav, ships)}
                {(this.settings.showInstruments ?? true) ? this.#renderPanel(boat, nav) : null}
            </div>
        );
    }
}

defineWebComponent(getTag('chart-plotter'), NmeaChartPlotterElement);
