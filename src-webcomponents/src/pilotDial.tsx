/**
 * The half dial of the autopilot, as the native widget "NMEA Autopilot" draws it: for the element `<iob-nmea-autopilot>`.
 * The chart plotter of marine-nav has a copy of this file.
 *
 * The compass rose turns with the heading. In it the mode and the locked heading, in Wind mode the wind angle with its
 * side, as a pilot head shows it; below it the rudder.
 */
import type { JSX, SVGProps } from 'react';

import { getWindSide, type WordKey } from './i18n';
import { type AngleUnwrapper, normDeg, pad3, polar } from './nautic';

// the half dial: 1000 x 500, plus 80 for the rudder bar
const VIEW_W = 1000;
const VIEW_H_DIAL = 500;
const RUDDER_BAND_H = 80;
export const CX = 500;
export const CY = 500;
const R_OUTER = 480;
const R_RING = 465;
const R_INNER = 370;
const POINTER_TIP_Y = CY - R_OUTER + 85;
const RUDDER_W = R_OUTER * 2;
const RUDDER_X = CX - R_OUTER;
const RUDDER_Y = VIEW_H_DIAL + 30;
const RUDDER_H = 32;
const RUDDER_MAX_DEG = 35;

/** `autoPilot.state` */
export const MODES: { val: number; word: WordKey; color: string }[] = [
    { val: 0, word: 'modeStandby', color: '#d32f2f' },
    { val: 1, word: 'modeAuto', color: '#2e7d32' },
    { val: 2, word: 'modeWind', color: '#29b6f6' },
    { val: 3, word: 'modeTrack', color: '#ed6c02' },
    { val: 4, word: 'modeNoDrift', color: '#9c27b0' },
];

/** The buttons that change the course, degrees */
export const PILOT_STEPS = [-10, -1, 1, 10] as const;

/**
 * The command of such a button: the state below `<instance>.autoPilot` and its value
 *
 * @param mode `autoPilot.state`
 * @param step degrees
 * @returns null if the mode has no course that could be changed: standby, along a track or unknown
 */
export function getPilotCommand(
    mode: number | null,
    step: (typeof PILOT_STEPS)[number],
): { id: string; val: number | boolean } | null {
    if (mode === null || mode === 0 || mode === 3) {
        return null;
    }
    // Wind mode: the wind angle by this many degrees
    return mode === 2
        ? { id: 'windAngleChange', val: step }
        : { id: `heading${step > 0 ? 'Plus' : 'Minus'}${Math.abs(step)}`, val: true };
}

/** The label of such a button, with a real minus sign */
export function getStepLabel(step: number): string {
    return step > 0 ? `+${step}` : `−${-step}`;
}

const COLORS = {
    port: '#c62828',
    starboard: '#2e7d32',
    grey: '#888888',
    yellow: '#FFD700',
    yellowDark: '#B38600',
    drag: '#ff7a00',
    north: '#3a8dff',
    south: '#ff3b3b',
} as const;

/** The styles of the dial, for the shadow root it is in; the colors are those of `BASE_STYLES` */
export const PILOT_DIAL_CSS = `
.pilot-dial { --nmea-ring: #1b2733; }
.light .pilot-dial { --nmea-ring: #e8eef3; }
.pilot-dial .fg { fill: currentColor; }
.pilot-dial .fg-stroke { stroke: currentColor; }
.pilot-dial .dim { fill: var(--nmea-dim); }
.pilot-dial .ring { fill: var(--nmea-ring); stroke: currentColor; }
.pilot-dial .rot {
    transform-origin: 500px 500px;
    transition: transform 400ms linear;
}
`;

/** What the autopilot shows */
export interface PilotValues {
    mode: number | null;
    heading: number | null;
    locked: number | null;
    awa: number | null;
    rudder: number | null;
    stw: number | null;
    sog: number | null;
    windAngle: number | null;
}

/** The wind angle datum as a pilot head shows it: 0..180 and the side, `130°P` */
function formatWindDatum(deg: number | null, lang: string): { digits: string; side: string } {
    if (deg === null) {
        return { digits: '---', side: '' };
    }
    const d = Math.round(normDeg(deg)) % 360;
    if (d === 0 || d === 180) {
        return { digits: String(d), side: '' };
    }
    const side = getWindSide(lang);
    return d < 180 ? { digits: String(d), side: side.starboard } : { digits: String(360 - d), side: side.port };
}

interface PilotDialProps {
    values: PilotValues;
    showAwa: boolean;
    /** The bar of the rudder below the dial */
    showRudder: boolean;
    /** A small dial: a larger mode, and the heading is shown beside it */
    bare?: boolean;
    word: (key: WordKey) => string;
    lang: string;
    /** Unique per element: the ID of the clip path */
    uid: string;
    unwrapper: AngleUnwrapper;
    /** The bow-relative angle and the heading while the user drags on the dial, else null */
    dragAngle?: number | null;
    dragTarget?: number | null;
    /** What a finger does on the dial; without them it only shows */
    handlers?: SVGProps<SVGSVGElement>;
}

/** The half dial, as the native widget draws it */
export function PilotDial(props: PilotDialProps): JSX.Element {
    const { showAwa, showRudder, word, unwrapper, dragAngle = null, dragTarget = null, handlers } = props;
    const { mode, heading, locked, awa, rudder, windAngle } = props.values;
    const viewH = VIEW_H_DIAL + (showRudder ? RUDDER_BAND_H : 0);
    const clipId = `${props.uid}-clip`;
    const modeInfo = MODES.find(m => m.val === mode);

    const ticks: JSX.Element[] = [];
    for (let a = 0; a < 360; a += 10) {
        const major = a % 30 === 0;
        const len = major ? 22 : 12;
        const p1 = polar(CX, CY, R_RING - len / 2, a);
        const p2 = polar(CX, CY, R_RING + len / 2, a);
        ticks.push(
            <line
                key={`t${a}`}
                className="fg-stroke"
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                strokeWidth={major ? 6 : 3}
            />,
        );
        if (major) {
            const pos = polar(CX, CY, R_RING - 50, a);
            const cardinal = a % 90 === 0;
            const label = a === 0 ? 'N' : a === 90 ? 'E' : a === 180 ? 'S' : a === 270 ? 'W' : String(a);
            ticks.push(
                <text
                    key={`l${a}`}
                    className={a === 0 || a === 180 ? undefined : 'fg'}
                    x={pos.x}
                    y={pos.y}
                    fill={a === 0 ? COLORS.north : a === 180 ? COLORS.south : undefined}
                    fontSize={cardinal ? 38 : 32}
                    fontWeight={cardinal ? 700 : 400}
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${a} ${pos.x} ${pos.y})`}
                >
                    {label}
                </text>,
            );
        }
    }

    const arcR = R_OUTER - 15;
    const arc = (from: number, to: number): string => {
        const p1 = polar(CX, CY, arcR, from);
        const p2 = polar(CX, CY, arcR, to);
        return `M ${p1.x} ${p1.y} A ${arcR} ${arcR} 0 0 1 ${p2.x} ${p2.y}`;
    };

    // the rudder bar: to port red, to starboard green
    let rudderBar: JSX.Element | null = null;
    if (showRudder) {
        const half = RUDDER_W / 2;
        const center = RUDDER_X + half;
        let bar: JSX.Element | null = null;
        if (rudder !== null) {
            const px = (Math.max(-RUDDER_MAX_DEG, Math.min(RUDDER_MAX_DEG, rudder)) / RUDDER_MAX_DEG) * half;
            bar = (
                <rect
                    x={px >= 0 ? center : center + px}
                    y={RUDDER_Y + 2}
                    width={Math.abs(px)}
                    height={RUDDER_H - 4}
                    fill={px >= 0 ? COLORS.starboard : COLORS.port}
                    style={{ transition: 'all 0.3s linear' }}
                />
            );
        }
        rudderBar = (
            <g>
                <rect
                    className="fg-stroke"
                    x={RUDDER_X}
                    y={RUDDER_Y}
                    width={RUDDER_W}
                    height={RUDDER_H}
                    fill="none"
                    strokeWidth={2}
                />
                {[0.25, 0.5, 0.75].map(p => (
                    <line
                        key={p}
                        className="fg-stroke"
                        x1={RUDDER_X + RUDDER_W * p}
                        y1={RUDDER_Y}
                        x2={RUDDER_X + RUDDER_W * p}
                        y2={RUDDER_Y + RUDDER_H}
                        strokeWidth={2}
                    />
                ))}
                {bar}
            </g>
        );
    }

    // the big number: the drag target, the wind angle datum in Wind mode, else the locked heading
    let center: JSX.Element;
    if (dragTarget !== null) {
        center = (
            <>
                <text
                    x={CX}
                    y={CY - 100}
                    fill={COLORS.drag}
                    fontSize={140}
                    fontWeight={700}
                    textAnchor="middle"
                >
                    {pad3(dragTarget)}°
                </text>
                <text
                    className="dim"
                    x={CX}
                    y={CY - 30}
                    fontSize={48}
                    textAnchor="middle"
                >
                    {`${word('now')} ${pad3(locked)}°`}
                </text>
            </>
        );
    } else if (mode === 2) {
        const { digits, side } = formatWindDatum(windAngle, props.lang);
        center = (
            <>
                <g transform={`translate(${CX - 240}, ${CY - 170})`}>
                    <line
                        className="fg-stroke"
                        x1={8}
                        y1={0}
                        x2={8}
                        y2={110}
                        strokeWidth={5}
                        strokeLinecap="round"
                    />
                    <path
                        d="M 8 5 Q 55 55 8 95 Z"
                        fill={COLORS.yellow}
                        stroke={COLORS.yellowDark}
                        strokeWidth={2}
                    />
                    <path
                        className="fg"
                        d="M -10 102 L 48 102 Q 38 118 -5 112 Z"
                    />
                </g>
                <text
                    className="fg"
                    x={CX}
                    y={CY - 60}
                    fontSize={150}
                    fontWeight={700}
                    textAnchor="middle"
                >
                    {`${digits}°${side}`}
                </text>
            </>
        );
    } else {
        // in Standby there is no setpoint: the heading itself
        center = (
            <text
                className="fg"
                x={CX}
                y={CY - 60}
                fontSize={150}
                fontWeight={700}
                textAnchor="middle"
            >
                {`${pad3(mode !== null && mode !== 0 ? locked : heading)}°`}
            </text>
        );
    }

    const drag = !!handlers && mode === 1;
    return (
        <svg
            className={drag ? 'pilot-dial drag' : 'pilot-dial'}
            viewBox={`0 0 ${VIEW_W} ${viewH}`}
            preserveAspectRatio="xMidYMid meet"
            {...handlers}
        >
            <defs>
                <clipPath id={clipId}>
                    <rect
                        x={0}
                        y={0}
                        width={VIEW_W}
                        height={CY}
                    />
                </clipPath>
            </defs>
            {/* pointer events on the empty inside too */}
            <rect
                x={0}
                y={0}
                width={VIEW_W}
                height={viewH}
                fill="transparent"
            />
            <path
                className="ring"
                d={`M ${CX - R_OUTER} ${CY} A ${R_OUTER} ${R_OUTER} 0 0 1 ${CX + R_OUTER} ${CY} L ${CX + R_INNER} ${CY} A ${R_INNER} ${R_INNER} 0 0 0 ${CX - R_INNER} ${CY} Z`}
                strokeWidth={3}
            />
            <path
                d={arc(-90, 90)}
                fill="none"
                stroke={COLORS.grey}
                strokeWidth={30}
            />
            <path
                d={arc(-66, -30)}
                fill="none"
                stroke={COLORS.port}
                strokeWidth={30}
            />
            <path
                d={arc(30, 66)}
                fill="none"
                stroke={COLORS.starboard}
                strokeWidth={30}
            />
            {/* the clip stays fixed, the rose turns inside it */}
            <g clipPath={`url(#${clipId})`}>
                <g
                    className="rot"
                    style={{
                        transform: `rotate(${unwrapper.get('heading', heading !== null ? -heading : null)}deg)`,
                    }}
                >
                    {ticks}
                </g>
            </g>
            {mode === 2 && awa !== null ? (
                <g clipPath={`url(#${clipId})`}>
                    <g
                        className="rot"
                        style={{ transform: `rotate(${unwrapper.get('awa', awa)}deg)` }}
                    >
                        <path
                            d={`M ${CX} ${CY - R_OUTER + 5} L ${CX - 18} ${CY - R_OUTER + 50} L ${CX + 18} ${CY - R_OUTER + 50} Z`}
                            fill={COLORS.yellow}
                            stroke={COLORS.yellowDark}
                            strokeWidth={3}
                        />
                    </g>
                </g>
            ) : null}
            {dragAngle !== null ? (
                <g clipPath={`url(#${clipId})`}>
                    <g transform={`rotate(${dragAngle} ${CX} ${CY})`}>
                        <line
                            x1={CX}
                            y1={CY - R_INNER + 30}
                            x2={CX}
                            y2={CY - R_OUTER + 50}
                            stroke={COLORS.drag}
                            strokeWidth={6}
                            strokeLinecap="round"
                            opacity={0.8}
                        />
                        <path
                            d={`M ${CX} ${CY - R_OUTER + 5} L ${CX - 22} ${CY - R_OUTER + 56} L ${CX + 22} ${CY - R_OUTER + 56} Z`}
                            fill={COLORS.drag}
                            stroke="#a04a00"
                            strokeWidth={3}
                        />
                    </g>
                </g>
            ) : null}
            <path
                className="fg"
                d={`M ${CX} ${POINTER_TIP_Y - 14} L ${CX - 26} ${POINTER_TIP_Y + 26} L ${CX + 26} ${POINTER_TIP_Y + 26} Z`}
                opacity={0.5}
            />
            {props.bare ? null : (
                <>
                    <text
                        className="dim"
                        x={90}
                        y={50}
                        fontSize={28}
                        fontWeight={700}
                        textAnchor="middle"
                    >
                        HDG
                    </text>
                    <text
                        className="fg"
                        x={90}
                        y={108}
                        fontSize={56}
                        fontWeight={700}
                        textAnchor="middle"
                    >
                        {`${pad3(heading)}°`}
                    </text>
                </>
            )}
            {showAwa ? (
                <>
                    <text
                        className={mode === 2 ? undefined : 'dim'}
                        fill={mode === 2 ? COLORS.yellowDark : undefined}
                        x={VIEW_W - 90}
                        y={50}
                        fontSize={28}
                        fontWeight={700}
                        textAnchor="middle"
                    >
                        AWA
                    </text>
                    <text
                        className={mode === 2 ? undefined : 'dim'}
                        fill={mode === 2 ? COLORS.yellow : undefined}
                        x={VIEW_W - 90}
                        y={108}
                        fontSize={56}
                        fontWeight={700}
                        textAnchor="middle"
                    >
                        {`${awa === null ? '--' : Math.abs(Math.round(awa))}°`}
                    </text>
                </>
            ) : null}
            <text
                className={modeInfo ? undefined : 'dim'}
                fill={modeInfo?.color}
                x={CX}
                y={CY - 200}
                fontSize={props.bare ? 60 : 42}
                fontWeight={700}
                textAnchor="middle"
            >
                {modeInfo ? word(modeInfo.word).toUpperCase() : '---'}
            </text>
            {center}
            {rudderBar}
        </svg>
    );
}
