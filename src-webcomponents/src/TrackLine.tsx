/** The way of the boat on the chart, in the colors of its speed, and what the colors mean */
import type { JSX } from 'react';

import type { ChartColors } from './chartStyles';
import { type ChartView, type Pixel, polyline } from './chartView';
import { formatNum } from './nautic';
import { type DrawnTrack, drawTrack, getSpeedStep, SPEED_CLASSES, type TrackPoint } from './track';

export type SpeedTrack = DrawnTrack & {
    /** From color to color, kn */
    step: number;
};

/**
 * The track for the chart
 *
 * @param view the chart
 * @param points the track
 */
export function makeTrack(view: ChartView, points: TrackPoint[]): SpeedTrack {
    const step = getSpeedStep(points);
    return { ...drawTrack(points, view.toScreen, step, view), step };
}

export function TrackLine(props: { track: DrawnTrack; colors: ChartColors }): JSX.Element {
    const { track, colors } = props;
    const toPath = ([a, b]: [Pixel, Pixel]): string =>
        `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`;
    const marks = track.marks.map(toPath).join('');
    return (
        <g
            className="track"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
        >
            {track.gaps.length ? (
                <path
                    d={track.gaps.map(toPath).join('')}
                    stroke={colors.ink}
                    strokeOpacity={0.6}
                    strokeWidth={2}
                    strokeDasharray="0.1 6"
                />
            ) : null}
            {marks ? (
                <>
                    <path
                        d={marks}
                        stroke={colors.halo}
                        strokeWidth={4.5}
                    />
                    <path
                        d={marks}
                        stroke={colors.ink}
                        strokeWidth={1.8}
                    />
                </>
            ) : null}
            {track.lines.map((line, i) => (
                <polyline
                    key={`line${i}`}
                    points={polyline(line)}
                    stroke={colors.halo}
                    strokeWidth={6.5}
                />
            ))}
            {track.parts.map((part, i) => (
                <polyline
                    key={`part${i}`}
                    points={polyline(part.points)}
                    stroke={colors.speeds[part.speed]}
                    strokeWidth={3.8}
                />
            ))}
        </g>
    );
}

/** `10 min`, `2 h` */
function formatMark(minutes: number): string {
    return minutes < 60 ? `${minutes} min` : `${minutes / 60} h`;
}

/** Which color is which speed, and the time between the marks across the track */
export function TrackLegend(props: { track: SpeedTrack; colors: ChartColors; comma: boolean }): JSX.Element {
    const { step, markMinutes } = props.track;
    return (
        <div
            className="speeds"
            style={{ color: props.colors.ink }}
        >
            {props.colors.speeds.map((color, i) => (
                <span key={color}>
                    <i style={{ background: color }} />
                    {formatNum(i * step, step % 1 ? 1 : 0, props.comma)}
                    {i === SPEED_CLASSES - 1 ? '+ kn' : ''}
                </span>
            ))}
            {markMinutes ? (
                <span className="mark">
                    <b />
                    {formatMark(markMinutes)}
                </span>
            ) : null}
        </div>
    );
}
