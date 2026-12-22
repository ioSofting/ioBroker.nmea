/** The route the user plans, on the chart and in a card beside it. What it consists of is in `routePlan.ts` */
import type { JSX, MouseEvent } from 'react';

import { type ChartColors, DANGER, type IconName, ICONS } from './chartStyles';
import { type ChartView, formatDistance, formatMinutes, type Point, polyline } from './chartView';
import type { ChartWordKey } from './chartWords';
import type { GpxRoute } from './gpx';
import type { WordKey } from './i18n';
import { formatNum } from './nautic';
import type { PlanProblem, PlanProblemType, RoutePlan } from './routePlan';

/** What the card says about the parts of the route that are not good */
const PROBLEM_WORDS: [PlanProblemType | 'noWay', ChartWordKey][] = [
    ['noWay', 'noDeepWay'],
    ['land', 'overLand'],
    ['shallow', 'tooShallow'],
    ['unknown', 'depthUnknown'],
];

export function PlannedRoute(props: {
    view: ChartView;
    plan: RoutePlan;
    colors: ChartColors;
    isEditing: boolean;
    /** The index of the selected waypoint */
    selected: number | null;
}): JSX.Element {
    const { view, plan, colors, isEditing } = props;
    const toLine = (points: Point[]): string => polyline(points.map(view.toScreen));
    const problems = plan.legs.flatMap(leg => leg.problems);
    const r = isEditing ? 13 : 10;
    return (
        <g
            className="plan"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
        >
            {plan.legs.map((leg, i) => (
                <polyline
                    key={`halo${i}`}
                    points={toLine(leg.points)}
                    stroke={colors.halo}
                    strokeOpacity={leg.isReady ? 0.85 : 0.4}
                    strokeWidth={7}
                />
            ))}
            {plan.legs.map((leg, i) => (
                <polyline
                    key={`leg${i}`}
                    className={leg.isReady ? undefined : 'searching'}
                    points={toLine(leg.points)}
                    stroke={colors.route}
                    strokeWidth={3.5}
                    strokeDasharray={leg.isReady ? undefined : '1 9'}
                />
            ))}
            {problems.map((problem, i) => (
                <g key={`problem${i}`}>
                    <polyline
                        points={toLine(problem.points)}
                        stroke={colors.halo}
                        strokeWidth={7}
                    />
                    <polyline
                        points={toLine(problem.points)}
                        stroke={problem.type === 'harbor' ? colors.route : DANGER}
                        strokeWidth={problem.type === 'harbor' ? 2.5 : 4.5}
                        strokeDasharray={problem.type === 'harbor' ? '3 6' : '7 8'}
                    />
                </g>
            ))}
            {plan.waypoints.map((waypoint, i) => {
                const at = view.toScreen(waypoint);
                return (
                    <g
                        key={i}
                        transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`}
                    >
                        {i === props.selected ? (
                            <circle
                                r={r + 6}
                                stroke={colors.route}
                                strokeWidth={3}
                                fill={colors.halo}
                                fillOpacity={0.6}
                            />
                        ) : null}
                        <circle
                            r={r}
                            fill={colors.route}
                            stroke={colors.halo}
                            strokeWidth={2}
                        />
                        <text
                            fill={colors.halo}
                            stroke="none"
                            fontSize={isEditing ? 14 : 12}
                            fontWeight={700}
                            textAnchor="middle"
                            dy="0.36em"
                        >
                            {i + 1}
                        </text>
                        {waypoint.name ? (
                            <text
                                x={r + 6}
                                y={-6}
                                fill={colors.route}
                                stroke={colors.halo}
                                fontSize={13}
                                fontWeight={600}
                            >
                                {waypoint.name}
                            </text>
                        ) : null}
                    </g>
                );
            })}
        </g>
    );
}

export function PlanCard(props: {
    plan: RoutePlan;
    /** The index of the selected waypoint */
    selected: number | null;
    comma: boolean;
    word: (key: WordKey | ChartWordKey) => string;
    onUndo: () => void;
    onReverse: () => void;
    /** Straight to this waypoint, or where the water is deep enough */
    onDirect: (index: number) => void;
    /** Selects a waypoint and shows the way to it */
    onSelect: (index: number) => void;
    /** The selected waypoint or all of them */
    onDelete: () => void;
    /** Show the parts of the route with these problems, one after the other */
    onShow: (problems: PlanProblem[]) => void;
    /** The route a chart plotter on the bus follows */
    active: { name: string; count: number } | null;
    onTakeActive: () => void;
    /** The text of a GPX file the user chose; empty if it could not be read */
    onOpenGpx: (text: string) => void;
    onSaveGpx: () => void;
    /** The file has several routes: which one? */
    choice: GpxRoute[] | null;
    onChoose: (route: GpxRoute | null) => void;
    /** What went wrong */
    note: string | null;
    onClose: () => void;
}): JSX.Element {
    const { plan, selected, comma, word } = props;
    const { isReady, distance, minDepth, safeDepth, speed } = plan;
    const hasRoute = plan.waypoints.length > 1;
    const problems = plan.legs.flatMap(leg => leg.problems);
    /** The waypoint behind it, 0: there is none */
    const detour = plan.legs.findIndex(leg => leg.isDetour) + 1;
    const meters = (depth: number | null): string => (depth === null ? '—' : `${formatNum(depth, 1, comma)} m`);

    const rows: [string, string, boolean?][] = [
        [word('routeLength'), formatDistance(distance, comma)],
        [
            `${word('duration')}${speed ? ` (${formatNum(speed, speed % 1 ? 1 : 0, comma)} kn)` : ''}`,
            formatMinutes(speed ? (distance / speed) * 60 : null),
        ],
    ];
    if (!plan.hasNoDepths) {
        rows.push(
            [word('shallowest'), meters(minDepth), minDepth !== null && safeDepth !== null && minDepth < safeDepth],
            [word('neededDepth'), meters(safeDepth)],
        );
    }

    const renderProblem = (type: PlanProblemType | 'noWay', text: ChartWordKey): JSX.Element | null => {
        const found: PlanProblem[] =
            type === 'noWay'
                ? plan.legs.filter(leg => leg.noWay).map(({ points }) => ({ type: 'land', points }))
                : problems.filter(problem => problem.type === type);
        return found.length ? (
            <button
                key={type}
                type="button"
                className="bad"
                onClick={() => props.onShow(found)}
            >
                {word(text)}
                {found.length > 1 ? ` (${found.length})` : ''}
            </button>
        ) : null;
    };

    const buttons: [IconName, string, () => void, boolean][] = [
        ['undo', word('undo'), props.onUndo, plan.canUndo],
        selected
            ? [
                  plan.waypoints[selected].direct ? 'route' : 'straight',
                  word(plan.waypoints[selected].direct ? 'findWay' : 'straightLine'),
                  () => props.onDirect(selected),
                  true,
              ]
            : ['reverse', word('reverse'), props.onReverse, hasRoute],
        [
            'trash',
            selected === null ? word('deleteAll') : word('deletePoint').replace('{n}', String(selected + 1)),
            props.onDelete,
            plan.waypoints.length > 0,
        ],
    ];
    const renderButton = (
        icon: IconName,
        text: string,
        onClick: (event: MouseEvent<HTMLButtonElement>) => void,
        isActive = true,
    ): JSX.Element => (
        <button
            key={icon}
            type="button"
            disabled={!isActive}
            aria-label={text}
            title={text}
            onClick={onClick}
        >
            <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path d={ICONS[icon]} />
            </svg>
            <span>{text}</span>
        </button>
    );
    const { active, choice } = props;
    return (
        <div className={hasRoute ? 'card planner routed' : 'card planner'}>
            <header>
                <h3>{word('planRoute')}</h3>
                <button
                    type="button"
                    aria-label={word('close')}
                    onClick={props.onClose}
                >
                    ×
                </button>
            </header>
            {hasRoute ? (
                <dl>
                    {rows.map(([name, value, bad]) => [
                        <dt key={`${name}-name`}>{name}</dt>,
                        <dd
                            key={`${name}-value`}
                            className={isReady && bad ? 'bad' : undefined}
                        >
                            {isReady ? value : '…'}
                        </dd>,
                    ])}
                </dl>
            ) : (
                <p>{word('planHint')}</p>
            )}
            {hasRoute && !isReady ? <p role="status">{word('searching')}</p> : null}
            {isReady && plan.hasNoDepths ? <p className="bad">{word('noDepths')}</p> : null}
            {isReady && !plan.hasNoDepths ? PROBLEM_WORDS.map(([type, text]) => renderProblem(type, text)) : null}
            {isReady && detour > 0 && detour !== selected ? (
                <button
                    type="button"
                    className="bad"
                    onClick={() => props.onSelect(detour)}
                >
                    {word('detour')}
                </button>
            ) : null}
            {isReady && problems.some(problem => problem.type === 'harbor') ? <p>{word('harborPart')}</p> : null}
            {choice ? (
                <div className="choice">
                    <p>{word('whichRoute')}</p>
                    {choice.map((route, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => props.onChoose(route)}
                        >
                            {route.name || `${word('route')} ${i + 1}`}
                            <span>{word('points').replace('{n}', String(route.points.length))}</span>
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => props.onChoose(null)}
                    >
                        {word('cancel')}
                    </button>
                </div>
            ) : null}
            {props.note ? <p className="bad">{props.note}</p> : null}
            {active ? (
                <div className="offer">
                    <button
                        type="button"
                        onClick={props.onTakeActive}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path d={ICONS.take} />
                        </svg>
                        <b>{active.name ? `${word('takeRoute')}: ${active.name}` : word('takeRoute')}</b>
                        <span>{word('points').replace('{n}', String(active.count))}</span>
                    </button>
                </div>
            ) : null}
            <footer>
                {buttons.map(([icon, text, onClick, isActive]) => renderButton(icon, text, onClick, isActive))}
            </footer>
            <footer>
                {renderButton('open', word('openGpx'), event =>
                    // the input beside it
                    (event.currentTarget.nextElementSibling as HTMLInputElement | null)?.click(),
                )}
                <input
                    type="file"
                    accept=".gpx,application/gpx+xml,application/xml,text/xml"
                    hidden
                    onChange={event => {
                        const input = event.currentTarget;
                        const file = input.files?.[0];
                        // the same file can be chosen again
                        input.value = '';
                        file?.text().then(props.onOpenGpx, () => props.onOpenGpx(''));
                    }}
                />
                {renderButton('save', word('saveGpx'), props.onSaveGpx, isReady)}
            </footer>
            <small>{word('planNote')}</small>
        </div>
    );
}
