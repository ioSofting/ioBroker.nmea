import { join } from 'node:path';

import { parseLatLon } from './anchorAlarm';
import { EmodnetGrid } from './depthGrid';
import { Canceled, type FinderOptions, type LatLon, type Leg, type ProblemType, RouteFinder } from './routeFinder';

const NM = 1852;
const MAX_WAYPOINTS = 100;
/** Water under the keel, m */
const UNDER_KEEL = 1;
/** The depth the boat needs if its draft is unknown, m */
const DEFAULT_DEPTH = 3;
const DEFAULT_SPEED = 6;
/** So many legs are kept: a new waypoint at the end does not calculate all the others again */
const MAX_LEGS = 200;

export enum RouteStatus {
    /** Less than two waypoints */
    None = 0,
    Calculating = 1,
    Ready = 2,
    /** Some parts lead over shallow water or land, or nothing is known about them */
    Check = 3,
    /** The depths could not be loaded: the route is a straight line */
    NoDepths = 4,
}

export interface Waypoint extends LatLon {
    name?: string;
    /** The boat goes straight to this waypoint, whatever the depths say: e.g. a canal that is too narrow for the grid */
    direct?: boolean;
}

type Coordinates = [lat: number, lon: number];

/** The value of `route.path` */
export interface RoutePath {
    /** What it was calculated for */
    waypoints: Waypoint[];
    /** The water is at least so deep, m */
    safeDepth: number;
    /** kn */
    speed: number;
    /** NM */
    distance: number;
    /** The shallowest place outside of the harbors, m */
    minDepth: number | null;
    /** From one waypoint to the next */
    legs: {
        /** NM */
        distance: number;
        points: Coordinates[];
        noWay?: boolean;
        problems: { type: ProblemType; from: Coordinates; to: Coordinates; /** m */ length: number }[];
    }[];
}

export type RoutePlannerAdapter = Pick<
    ioBroker.Adapter,
    'namespace' | 'log' | 'setObjectNotExistsAsync' | 'getStateAsync' | 'setState' | 'subscribeStatesAsync'
>;

export interface RoutePlannerOptions {
    /** Where the depths are kept */
    folder: string;
    /** The depth of the settings, m; 0: from the draft */
    depth?: number;
    /** The speed the time is calculated with, kn */
    speed?: number;
    /** For the tests */
    grids?: Pick<FinderOptions, 'fine' | 'coarse'>;
}

/**
 * The waypoints of a value: a list of `{lat, lon, name, direct}`, `[lat, lon]` or `"lat;lon"`, also as JSON
 *
 * @param val the value
 * @returns null if it is no such list
 */
export function parseWaypoints(val: unknown): Waypoint[] | null {
    if (val === null || val === undefined || val === '') {
        return [];
    }
    if (typeof val === 'string') {
        try {
            val = JSON.parse(val);
        } catch {
            return null;
        }
    }
    if (!Array.isArray(val) || val.length > MAX_WAYPOINTS) {
        return null;
    }
    const waypoints: Waypoint[] = [];
    for (const item of val as unknown[]) {
        const point = parseLatLon(item);
        if (!point || Math.abs(point.lat) > 85 || Math.abs(point.lon) > 180) {
            return null;
        }
        const { name, direct } = (typeof item === 'object' ? item : {}) as Record<string, unknown>;
        // about 1 cm
        const round = (v: number): number => Math.round(v * 1e7) / 1e7;
        waypoints.push({
            lat: round(point.lat),
            lon: round(point.lon),
            ...(typeof name === 'string' && name.trim() ? { name: name.trim().substring(0, 40) } : undefined),
            ...(direct === true && waypoints.length ? { direct } : undefined),
        });
    }
    return waypoints;
}

function toCoordinates({ lat, lon }: LatLon): Coordinates {
    // about 0.1 m
    return [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6];
}

const NAMES = {
    route: {
        en: 'Route planner',
        de: 'Routenplaner',
        ru: 'Планировщик маршрута',
        pt: 'Planeador de rotas',
        nl: 'Routeplanner',
        fr: 'Planificateur de route',
        it: 'Pianificatore di rotta',
        es: 'Planificador de rutas',
        pl: 'Planer trasy',
        uk: 'Планувальник маршруту',
        'zh-cn': '航线规划',
    },
    waypoints: {
        en: 'Waypoints of the route',
        de: 'Wegpunkte der Route',
        ru: 'Путевые точки маршрута',
        pt: 'Pontos de passagem da rota',
        nl: 'Waypoints van de route',
        fr: 'Points de route',
        it: 'Waypoint della rotta',
        es: 'Puntos de la ruta',
        pl: 'Punkty trasy',
        uk: 'Шляхові точки маршруту',
        'zh-cn': '航线的航点',
    },
    path: {
        en: 'Calculated route',
        de: 'Berechnete Route',
        ru: 'Рассчитанный маршрут',
        pt: 'Rota calculada',
        nl: 'Berekende route',
        fr: 'Route calculée',
        it: 'Rotta calcolata',
        es: 'Ruta calculada',
        pl: 'Obliczona trasa',
        uk: 'Розрахований маршрут',
        'zh-cn': '计算出的航线',
    },
    status: {
        en: 'Status of the route',
        de: 'Status der Route',
        ru: 'Статус маршрута',
        pt: 'Estado da rota',
        nl: 'Status van de route',
        fr: 'État de la route',
        it: 'Stato della rotta',
        es: 'Estado de la ruta',
        pl: 'Stan trasy',
        uk: 'Стан маршруту',
        'zh-cn': '航线状态',
    },
    distance: {
        en: 'Length of the route',
        de: 'Länge der Route',
        ru: 'Длина маршрута',
        pt: 'Comprimento da rota',
        nl: 'Lengte van de route',
        fr: 'Longueur de la route',
        it: 'Lunghezza della rotta',
        es: 'Longitud de la ruta',
        pl: 'Długość trasy',
        uk: 'Довжина маршруту',
        'zh-cn': '航线长度',
    },
    duration: {
        en: 'Duration at the planned speed',
        de: 'Dauer mit der geplanten Geschwindigkeit',
        ru: 'Длительность при запланированной скорости',
        pt: 'Duração à velocidade planeada',
        nl: 'Duur bij de geplande snelheid',
        fr: 'Durée à la vitesse prévue',
        it: 'Durata alla velocità prevista',
        es: 'Duración a la velocidad prevista',
        pl: 'Czas przy planowanej prędkości',
        uk: 'Тривалість за запланованої швидкості',
        'zh-cn': '按计划航速所需时间',
    },
} as const;

const STATES: Record<string, ioBroker.StateCommon> = {
    waypoints: { name: NAMES.waypoints, type: 'string', role: 'json', read: true, write: true, def: '[]' },
    path: { name: NAMES.path, type: 'string', role: 'json', read: true, write: false },
    status: {
        name: NAMES.status,
        type: 'number',
        role: 'value',
        read: true,
        write: false,
        def: RouteStatus.None,
        states: {
            [RouteStatus.None]: 'no route',
            [RouteStatus.Calculating]: 'calculating',
            [RouteStatus.Ready]: 'ready',
            [RouteStatus.Check]: 'check it',
            [RouteStatus.NoDepths]: 'no depths',
        },
    },
    distance: { name: NAMES.distance, type: 'number', role: 'value.distance', unit: 'NM', read: true, write: false },
    duration: { name: NAMES.duration, type: 'number', role: 'value', unit: 'h', read: true, write: false },
};

/**
 * The route planner: `route.waypoints` is what the user wants, `route.path` the way for the boat along it, where the
 * water is deep enough
 */
export class RoutePlanner {
    private readonly grids: Pick<FinderOptions, 'fine' | 'coarse'>;

    private readonly speed: number;

    private waypoints: Waypoint[] = [];

    private draft: number | null = null;

    /** The depth of the last route, m */
    private usedDepth = 0;

    /** The number of the last calculation: the ones before are not needed any more */
    private run = 0;

    private readonly legs = new Map<string, Leg>();

    /**
     * @param adapter the adapter
     * @param options the settings
     */
    constructor(
        private readonly adapter: RoutePlannerAdapter,
        private readonly options: RoutePlannerOptions,
    ) {
        this.speed = Number(options.speed) > 0 ? Number(options.speed) : DEFAULT_SPEED;
        this.grids = options.grids || {
            fine: new EmodnetGrid('fine', join(options.folder, 'depths')),
            coarse: new EmodnetGrid('coarse', join(options.folder, 'depths')),
        };
    }

    /** The depth the water must have, m */
    get safeDepth(): number {
        const depth = Number(this.options.depth);
        if (depth > 0) {
            return depth;
        }
        return this.draft ? Math.round((this.draft + UNDER_KEEL) * 10) / 10 : DEFAULT_DEPTH;
    }

    async start(): Promise<void> {
        await this.adapter.setObjectNotExistsAsync('route', {
            type: 'channel',
            common: { name: NAMES.route },
            native: {},
        });
        for (const [id, common] of Object.entries(STATES)) {
            await this.adapter.setObjectNotExistsAsync(`route.${id}`, { type: 'state', common, native: {} });
        }
        await this.adapter.subscribeStatesAsync('route.waypoints');
        this.waypoints = parseWaypoints((await this.adapter.getStateAsync('route.waypoints'))?.val) || [];
        let path: RoutePath | null = null;
        try {
            path = JSON.parse(String((await this.adapter.getStateAsync('route.path'))?.val)) as RoutePath;
        } catch {
            // there was no route yet
        }
        const status = (await this.adapter.getStateAsync('route.status'))?.val;
        this.usedDepth = path?.safeDepth || 0;
        const isDone =
            (status === RouteStatus.Ready || status === RouteStatus.Check) &&
            JSON.stringify(path?.waypoints) === JSON.stringify(this.waypoints) &&
            path?.speed === this.speed &&
            this.safeDepth <= this.usedDepth;
        if (!isDone && this.waypoints.length > 1) {
            void this.calculate();
        }
    }

    /**
     * How deep the boat goes, as soon as it is known. Water that is too shallow for it needs another route
     *
     * @param draft m
     */
    setDraft(draft: number | null): void {
        this.draft = draft;
        if (this.usedDepth && this.safeDepth > this.usedDepth && this.waypoints.length > 1) {
            void this.calculate();
        }
    }

    async onStateChange(id: string, state: ioBroker.State | null | undefined): Promise<void> {
        if (!state || state.ack || id !== `${this.adapter.namespace}.route.waypoints`) {
            return;
        }
        const waypoints = parseWaypoints(state.val);
        if (!waypoints) {
            this.adapter.log.warn(
                `The waypoints of the route must be a JSON list like [{"lat": 54.1, "lon": 10.8}], at most ${MAX_WAYPOINTS}`,
            );
            await this.adapter.setState('route.waypoints', JSON.stringify(this.waypoints), true);
            return;
        }
        this.waypoints = waypoints;
        await this.adapter.setState('route.waypoints', JSON.stringify(waypoints), true);
        await this.calculate();
    }

    /** Calculates the route and writes it; stops as soon as another calculation starts */
    async calculate(): Promise<void> {
        const run = ++this.run;
        const isCanceled = (): boolean => run !== this.run;
        const { waypoints, safeDepth, speed } = this;
        this.usedDepth = safeDepth;
        try {
            await this.adapter.setState(
                'route.status',
                waypoints.length > 1 ? RouteStatus.Calculating : RouteStatus.None,
                true,
            );
            const legs: Leg[] = [];
            let hasDepths = true;
            const finder = new RouteFinder({ ...this.grids, safeDepth, isCanceled });
            for (let i = 1; i < waypoints.length; i++) {
                const [from, to] = [waypoints[i - 1], waypoints[i]];
                const key = [safeDepth, from.lat, from.lon, to.lat, to.lon, !!to.direct].join();
                let leg = this.legs.get(key);
                if (!leg) {
                    try {
                        leg = await (to.direct ? finder.findDirect(from, to) : finder.findLeg(from, to));
                        this.legs.set(key, leg);
                        if (this.legs.size > MAX_LEGS) {
                            this.legs.delete(this.legs.keys().next().value!);
                        }
                    } catch (e) {
                        if (e instanceof Canceled) {
                            return;
                        }
                        if (hasDepths) {
                            this.adapter.log.warn(`Cannot load the depths for the route: ${(e as Error).message}`);
                        }
                        hasDepths = false;
                        leg = RouteFinder.straight(from, to);
                    }
                }
                if (isCanceled()) {
                    return;
                }
                legs.push(leg);
            }
            await this.publish(legs, waypoints, safeDepth, speed, hasDepths);
        } catch (e) {
            this.adapter.log.error(`Cannot calculate the route: ${(e as Error).message}`);
        }
    }

    private async publish(
        legs: Leg[],
        waypoints: Waypoint[],
        safeDepth: number,
        speed: number,
        hasDepths: boolean,
    ): Promise<void> {
        const toNm = (meters: number): number => Math.round((meters / NM) * 100) / 100;
        const distance = toNm(legs.reduce((sum, leg) => sum + leg.distance, 0));
        const depths = legs.map(leg => leg.minDepth).filter(depth => depth !== null);
        const path: RoutePath = {
            waypoints,
            safeDepth,
            speed,
            distance,
            minDepth: depths.length ? Math.round(Math.min(...depths) * 10) / 10 : null,
            legs: legs.map(leg => ({
                distance: toNm(leg.distance),
                points: leg.points.map(toCoordinates),
                ...(leg.noWay ? { noWay: true } : undefined),
                problems: leg.problems.map(problem => ({
                    type: problem.type,
                    from: toCoordinates(problem.from),
                    to: toCoordinates(problem.to),
                    length: Math.round(problem.length),
                })),
            })),
        };
        let status = RouteStatus.None;
        if (!hasDepths) {
            status = RouteStatus.NoDepths;
        } else if (legs.length) {
            const isBad = legs.some(leg => leg.noWay || leg.problems.some(({ type }) => type !== 'harbor'));
            status = isBad ? RouteStatus.Check : RouteStatus.Ready;
        }
        await this.adapter.setState('route.path', JSON.stringify(path), true);
        await this.adapter.setState('route.distance', distance, true);
        await this.adapter.setState('route.duration', Math.round((distance / speed) * 100) / 100, true);
        await this.adapter.setState('route.status', status, true);
    }

    stop(): void {
        this.run++;
    }
}
