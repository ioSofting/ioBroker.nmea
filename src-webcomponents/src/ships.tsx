/**
 * The symbols of the AIS targets on the chart. Every kind of ship has its own one: from above where the heading is
 * known, as a picture in a circle where it is not (most boats in a harbor send none).
 */
import type { JSX } from 'react';

import { type AisDetails, type AisTarget, getShipKind, type ShipKind } from './ais';

interface ShipShape {
    /** From above, the bow at the top, 28 units long */
    hull: string;
    /** What is on the deck, as lines */
    deck: string;
    /** The width of the hull, units */
    width: number;
    /** From the side or from the front, in a circle; empty: only a dot */
    badge: string;
}

const CATAMARAN =
    'M -6 -14 C -4.2 -10 -3.6 -7 -3.5 -4 H 3.5 C 3.6 -7 4.2 -10 6 -14 C 7.8 -10 8.5 -5 8.5 1 V 14 H 3.8 V 9.5 H -3.8 V 14 H -8.5 V 1 C -8.5 -5 -7.8 -10 -6 -14 Z';
const TANKER = 'M 0 -14 C 3.4 -11.5 5 -9.5 5 -7 V 12 Q 5 14 3 14 H -3 Q -5 14 -5 12 V -7 C -5 -9.5 -3.4 -11.5 0 -14 Z';

const SHAPES: Record<ShipKind, ShipShape> = {
    sail: {
        hull: 'M 0 -14 C 3.6 -8.5 5 -3 5 3 C 5 7.5 4.4 11 3.6 14 H -3.6 C -4.4 11 -5 7.5 -5 3 C -5 -3 -3.6 -8.5 0 -14 Z',
        deck: 'M 0 -11 Q 3.4 -6 0 -3 Q 3.6 3.5 0.6 11',
        width: 10,
        badge: 'M 0.7 -6.6 V 2.6 H 5.4 Z M -0.7 -4.4 V 2.6 H -4.4 Z M -5.6 3.8 H 5.8 L 4.4 6 H -4 Z',
    },
    sailCat: {
        hull: CATAMARAN,
        deck: 'M 0 -4 Q 3.6 2 0.6 9 M -6 -7 V 11 M 6 -7 V 11',
        width: 17,
        badge: 'M 0 -7.4 L 4.4 0.6 H -4.4 Z M -6 1.8 H 6 V 5.8 H 3.6 V 3.6 H -3.6 V 5.8 H -6 Z',
    },
    motor: {
        hull: 'M 0 -14 C 4 -10 6 -5 6 1 V 12 Q 6 14 4 14 H -4 Q -6 14 -6 12 V 1 C -6 -5 -4 -10 0 -14 Z',
        deck: 'M -3.6 -1.5 Q 0 -5 3.6 -1.5 V 7 H -3.6 Z M -3.6 2 H 3.6',
        width: 12,
        badge: 'M -6.4 0.8 H 7 L 4.6 5 H -5.2 Z M -4 -0.4 L -2.4 -4.2 H 1.2 L 3.6 -0.4 Z',
    },
    motorCat: {
        hull: CATAMARAN,
        deck: 'M -3.6 -1 Q 0 -3.4 3.6 -1 V 6 H -3.6 Z M -6 -7 V 11 M 6 -7 V 11',
        width: 17,
        badge: 'M -3.2 -5 H 3.2 L 4.4 -0.6 H -4.4 Z M -6 0.8 H 6 V 5.4 H 3.6 V 3.2 H -3.6 V 5.4 H -6 Z',
    },
    ferry: {
        hull: 'M 0 -14 C 4 -12.4 6 -10 6 -7 V 9 C 6 12 4 14 0 14 C -4 14 -6 12 -6 9 V -7 C -6 -10 -4 -12.4 0 -14 Z',
        deck: 'M -3.4 -7 H 3.4 V 8 H -3.4 Z M -3.4 -2 H 3.4 M -3.4 3 H 3.4',
        width: 12,
        badge: 'M -6.6 1.6 H 6.6 L 5 5.2 H -5 Z M -5 -1.5 H 5 V 0.5 H -5 Z M -3 -4.6 H 3 V -2.6 H -3 Z',
    },
    fast: {
        hull: 'M 0 -14 L 5.5 0 V 14 H 2.6 V 11 H -2.6 V 14 H -5.5 V 0 Z',
        deck: 'M -3 1 L 0 -4 L 3 1 V 7 H -3 Z',
        width: 11,
        badge: 'M -6 0.8 H 7.4 L 3.4 4.6 H -6 Z M -4.6 -0.4 V -3.4 H 0 L 3.6 -0.4 Z',
    },
    cargo: {
        hull: TANKER,
        deck: 'M -2.6 -7 H 2.6 V -3 H -2.6 Z M -2.6 -1 H 2.6 V 3 H -2.6 Z M -2.6 5 H 2.6 M -3 9 H 3 V 11 H -3 Z',
        width: 10,
        badge: 'M -6.8 1.6 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.5 H -5.8 Z M -2.4 -2.4 H 0.8 V 0.5 H -2.4 Z M 1.8 -2.4 H 5 V 0.5 H 1.8 Z',
    },
    tanker: {
        hull: TANKER,
        deck: 'M 0 -9 V 6 M -2.6 -4 H 2.6 M -2.6 1 H 2.6 M -3 9 H 3 V 11 H -3 Z',
        width: 10,
        badge: 'M -6.8 1.2 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.2 H -5.8 Z M -2.4 -1 H 5.4 V 0.2 H -2.4 Z',
    },
    fishing: {
        hull: 'M 0 -14 C 4 -11 5.5 -7 5.5 -2 V 12 Q 5.5 14 3.5 14 H -3.5 Q -5.5 14 -5.5 12 V -2 C -5.5 -7 -4 -11 0 -14 Z',
        deck: 'M -3 -6 H 3 V -1 H -3 Z M -3 11 L 0 3 L 3 11',
        width: 11,
        badge: 'M -6 0 Q -1 -5.4 3.6 0 L 6.4 -3 V 3 L 3.6 0 Q -1 5.4 -6 0 Z',
    },
    work: {
        hull: 'M 0 -14 C 4.6 -12 6.5 -8 6.5 -3 V 10 Q 6.5 14 2.5 14 H -2.5 Q -6.5 14 -6.5 10 V -3 C -6.5 -8 -4.6 -12 0 -14 Z',
        deck: 'M -3.4 -6 H 3.4 V 1 H -3.4 Z M 0 5 V 11 M -2.6 8 H 2.6',
        width: 13,
        badge: 'M -6 0.8 H 6.4 L 5 5 H -5 Z M -1.4 -4.8 H 3.6 V -0.4 H -1.4 Z M -3.6 -2.4 H -2.4 V -0.4 H -3.6 Z',
    },
    other: { hull: 'M 0 -14 L 7.5 10 L -7.5 10 Z', deck: '', width: 15, badge: '' },
};

/** Freight and passenger ships are drawn larger than yachts */
const LARGE: ShipKind[] = ['ferry', 'cargo', 'tanker'];

const HULL_LENGTH = 28;

/**
 * The size of the symbol and where its middle is, seen from the antenna: the real size as soon as that is larger than
 * the symbol
 */
function getTransform(kind: ShipKind, details: AisDetails, metersPerPx: number, size: number): string {
    const { length = 0, beam = 0, fromBow, fromStarboard } = details;
    const real = length / metersPerPx / HULL_LENGTH;
    if (!(real > size)) {
        return `scale(${size})`;
    }
    const wide = beam > 0 ? beam / metersPerPx / SHAPES[kind].width : real;
    const x = fromStarboard !== undefined && beam > 0 ? (fromStarboard - beam / 2) / metersPerPx : 0;
    const y = fromBow !== undefined ? (length / 2 - fromBow) / metersPerPx : 0;
    return `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${wide.toFixed(2)} ${real.toFixed(2)})`;
}

/**
 * A ship from above
 *
 * @param props the properties
 * @param props.kind what it looks like
 * @param props.details its size
 * @param props.direction where it heads on the screen, degrees
 * @param props.metersPerPx the scale of the chart
 * @param props.ink the color of what is on the deck
 * @param props.size the size of the symbol, until the ship is larger on the chart
 */
export function ShipHull(props: {
    kind: ShipKind;
    details: AisDetails;
    direction: number;
    metersPerPx: number;
    ink: string;
    size?: number;
}): JSX.Element {
    const { kind, details, direction, metersPerPx, ink, size = LARGE.includes(kind) ? 1.5 : 1.25 } = props;
    const { hull, deck } = SHAPES[kind];
    return (
        <g transform={`rotate(${direction.toFixed(1)}) ${getTransform(kind, details, metersPerPx, size)}`}>
            <path
                d={hull}
                vectorEffect="non-scaling-stroke"
            />
            {deck ? (
                <path
                    d={deck}
                    fill="none"
                    stroke={ink}
                    strokeWidth={1.1}
                    vectorEffect="non-scaling-stroke"
                />
            ) : null}
        </g>
    );
}

/**
 * A ship as its kind looks like, a sea mark as a diamond, search and rescue as a circle with a cross
 *
 * @param props the properties
 * @param props.target the ship
 * @param props.details its type and size
 * @param props.direction where it heads on the screen, degrees; null if unknown
 * @param props.metersPerPx the scale of the chart
 * @param props.ink the color of what is on the deck
 * @param props.isDot there is no room for more than a dot
 */
export function ShipSymbol(props: {
    target: AisTarget;
    details: AisDetails | undefined;
    direction: number | null;
    metersPerPx: number;
    ink: string;
    isDot: boolean;
}): JSX.Element {
    const { target, details = {}, direction, metersPerPx, ink, isDot } = props;
    if (target.cls === 'AtoN') {
        return <path d="M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -3 V 3 M -3 0 H 3" />;
    }
    if (target.cls === 'SAR') {
        return <path d="M 0 -9 A 9 9 0 1 0 0.01 -9 M -5 0 H 5 M 0 -5 V 5" />;
    }
    const kind = getShipKind(details);
    const { badge } = SHAPES[kind];
    if (direction === null) {
        return isDot || !badge ? (
            <circle r={isDot ? 5.5 : 7} />
        ) : (
            <>
                <circle r={11} />
                <path
                    d={badge}
                    transform="scale(1.2)"
                    fill={ink}
                    fillOpacity={1}
                    stroke="none"
                />
            </>
        );
    }
    return (
        <ShipHull
            kind={kind}
            details={details}
            direction={direction}
            metersPerPx={metersPerPx}
            ink={ink}
        />
    );
}
