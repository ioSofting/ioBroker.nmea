/**
 * Small parts of the instruments beside the chart: a value at the edge of the dial, and the rudder
 */
import type { JSX } from 'react';

import { getWindSide } from './i18n';

/** Full deflection of the bar of the rudder, degrees */
const RUDDER_MAX = 35;

/** Before a value that is a substitute */
export function SubstituteSign(): JSX.Element {
    return <span className="substitute">≈</span>;
}

/**
 * A value at the edge of the dial
 *
 * @param props the properties
 * @param props.name e.g. TWS
 * @param props.value as it is shown
 * @param props.unit beside the name; not where there is no room
 * @param props.className where it stands and its color
 * @param props.substitute the sensor failed, the value comes from elsewhere
 */
export function Reading(props: {
    name: string;
    value: string;
    unit?: string;
    className: string;
    substitute?: boolean;
}): JSX.Element {
    return (
        <div className={`reading ${props.className}`}>
            <div className="name">
                {props.name}
                {props.unit ? <small>{props.unit}</small> : null}
            </div>
            <div className="num">
                {props.substitute ? <SubstituteSign /> : null}
                {props.value}
            </div>
        </div>
    );
}

/**
 * The rudder: a bar from the middle, red to port and green to starboard, and the angle with its side
 *
 * @param props the properties
 * @param props.name the word for the rudder
 * @param props.angle degrees, positive to starboard; null: unknown
 * @param props.lang the language: the letters of the sides
 */
export function RudderBar(props: { name: string; angle: number | null; lang: string }): JSX.Element {
    const { angle } = props;
    const degrees = angle === null ? null : Math.round(Math.abs(angle));
    const isPort = (angle ?? 0) < 0;
    const sides = getWindSide(props.lang);
    const width = (Math.min(RUDDER_MAX, Math.abs(angle ?? 0)) / RUDDER_MAX) * 50;
    return (
        <div className="rudder">
            <span className="name">{props.name}</span>
            <div
                className="track"
                aria-hidden="true"
            >
                {angle === null ? null : (
                    <i
                        className={isPort ? 'port' : 'starboard'}
                        style={{ width: `${width}%`, left: `${isPort ? 50 - width : 50}%` }}
                    />
                )}
            </div>
            <b>{degrees === null ? '—' : `${degrees}°${degrees ? ` ${isPort ? sides.port : sides.starboard}` : ''}`}</b>
        </div>
    );
}
