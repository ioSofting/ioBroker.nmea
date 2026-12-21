/**
 * The autopilot as a web component: `<iob-nmea-autopilot>` - the web component of the devices widget
 * "NMEA Autopilot" (`src-devices/src/NmeaAutopilotComponent.tsx`).
 *
 * A half dial with the compass rose turning with the heading, the mode, the locked heading (in Wind mode the wind
 * angle with its side, as a pilot head shows it) and the rudder; below it the mode buttons, -10/-1/+1/+10 and STW
 * and SOG. In Auto mode the locked heading can be dragged on the dial; a change of more than 20° must be confirmed
 * in a dialog that cancels itself after 10 s. A box too small for the buttons shows the dial only and opens all of
 * it in an element dialog of the host; a wide, flat box shows heading, mode and locked heading in a row.
 *
 * Commands go to the states of the adapter (`autoPilot.*`), as in the native widget.
 */
import type { JSX, KeyboardEvent, PointerEvent } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import { type AutopilotSettings, getTag } from './constants';
import { Hint } from './Hint';
import { NAMES } from './names';
import { AngleUnwrapper, angularDiff, formatNum, normDeg, pad3 } from './nautic';
import { NmeaElement } from './NmeaElement';
import { CX, CY, MODES, PILOT_DIAL_CSS, PilotDial, type PilotValues } from './pilotDial';

/** A drag to a new heading further than this must be confirmed */
const LARGE_DELTA_DEG = 20;
/** The confirmation cancels itself after this time */
const CONFIRM_TIMEOUT_MS = 10_000;

const CSS = `${PILOT_DIAL_CSS}
.ap {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: clamp(2px, 2cqmin, 8px);
    box-sizing: border-box;
    gap: 6px;
}
.dial {
    position: relative;
    flex: 1;
    width: 100%;
    min-height: 0;
}
.dial svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
}
.dial svg.drag {
    cursor: pointer;
}
.controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 100%;
}
.group {
    display: flex;
    width: 100%;
    max-width: 440px;
}
.group button.btn {
    flex: 1;
    min-width: 0;
    padding: 4px 2px;
    border-radius: 0;
    margin-left: -1px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.group button.btn:first-child {
    border-radius: var(--iob-border-radius, 4px) 0 0 var(--iob-border-radius, 4px);
    margin-left: 0;
}
.group button.btn:last-child {
    border-radius: 0 var(--iob-border-radius, 4px) var(--iob-border-radius, 4px) 0;
}
.speeds {
    display: flex;
    justify-content: space-around;
    width: 100%;
    text-align: center;
}
.speeds .label { font-size: 12px; font-weight: 700; }
.speeds .value { font-size: 28px; font-weight: 800; line-height: 1; }
.speeds .unit { font-size: 11px; opacity: 0.8; }
.stw { color: var(--nmea-blue); }
.sog { color: var(--nmea-pink); }
.open {
    display: none;
    position: absolute;
    inset: 0;
    background: transparent;
    border: 0;
    padding: 0;
    cursor: pointer;
}
.bar {
    display: none;
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: space-around;
    text-align: center;
}
.bar .label { font-size: clamp(10px, 16cqh, 14px); font-weight: 600; color: var(--iob-text-secondary); }
.bar .value { font-size: clamp(14px, 40cqh, 44px); font-weight: 800; line-height: 1.05; }
/* in the box of the host only: the dialog always shows the buttons */
@container (max-height: 379px) {
    .mount:not(.dialog) .controls { display: none; }
    .mount:not(.dialog) .open { display: block; }
}
@container (max-width: 299px) {
    .mount:not(.dialog) .controls { display: none; }
    .mount:not(.dialog) .open { display: block; }
}
@container (min-aspect-ratio: 5/2) {
    .mount:not(.dialog) .ap { display: none; }
    .mount:not(.dialog) .bar { display: flex; }
}
.confirm {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    min-width: 260px;
}
.confirm .title { font-size: 18px; font-weight: 700; }
.confirm .row {
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 16px;
}
.confirm .small { font-size: 12px; opacity: 0.7; text-align: center; }
.confirm .big { font-size: 36px; font-weight: 700; text-align: center; }
.confirm .countdown {
    height: 4px;
    border-radius: 2px;
    background: var(--iob-divider);
    overflow: hidden;
}
.confirm .countdown div {
    height: 100%;
    background: currentColor;
    animation: nmea-countdown ${CONFIRM_TIMEOUT_MS}ms linear forwards;
}
@keyframes nmea-countdown {
    from { width: 100%; }
    to { width: 0; }
}
.confirm .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
`;

let uidCounter = 0;

class NmeaAutopilotElement extends NmeaElement<AutopilotSettings> {
    readonly #unwrapper = new AngleUnwrapper();

    readonly #uid = `nmea-ap-${++uidCounter}`;

    /** The bow-relative angle while the user drags on the dial */
    #dragAngle: number | null = null;

    /** Closes the open confirmation */
    #closeConfirm: ((detail?: unknown) => void) | null = null;

    #confirmTimer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        super(CSS);
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#dragAngle = null;
        this.#closeConfirm?.(null);
    }

    protected override getStateIds(settings: AutopilotSettings): string[] {
        const instance = settings.instance;
        if (!instance) {
            return [];
        }
        return [
            `${instance}.autoPilot.state`,
            `${instance}.autoPilot.heading`,
            `${instance}.autoPilot.windAngle`,
            `${instance}.vesselHeading.headingTrue`,
            `${instance}.windData.windAngleApparent`,
            `${instance}.rudder.position`,
            `${instance}.speed.speedWaterReferenced`,
            `${instance}.cogSogRapidUpdate.sog`,
        ];
    }

    #getValues(): PilotValues {
        const instance = this.settings.instance || '';
        return {
            mode: this.num(`${instance}.autoPilot.state`),
            heading: this.num(`${instance}.vesselHeading.headingTrue`),
            locked: this.num(`${instance}.autoPilot.heading`),
            awa: this.num(`${instance}.windData.windAngleApparent`),
            rudder: this.num(`${instance}.rudder.position`),
            stw: this.num(`${instance}.speed.speedWaterReferenced`),
            sog: this.num(`${instance}.cogSogRapidUpdate.sog`),
            windAngle: this.num(`${instance}.autoPilot.windAngle`),
        };
    }

    #write(suffix: string, val: ioBroker.StateValue): void {
        const instance = this.settings.instance;
        if (instance) {
            void this.setState(`${instance}.${suffix}`, val);
        }
    }

    #adjust(mode: number | null, delta: -10 | -1 | 1 | 10): void {
        if (mode === 2) {
            // Wind mode: the wind angle by this many degrees
            this.#write('autoPilot.windAngleChange', delta);
        } else {
            this.#write(`autoPilot.heading${delta > 0 ? 'Plus' : 'Minus'}${Math.abs(delta)}`, true);
        }
    }

    /** The bow-relative angle of a pointer on the dial, 0 = bow, clockwise */
    static #pointerAngle(e: PointerEvent<SVGSVGElement>): number | null {
        const svg = e.currentTarget;
        const matrix = svg.getScreenCTM?.();
        if (!matrix) {
            return null;
        }
        const point = svg.createSVGPoint();
        point.x = e.clientX;
        point.y = e.clientY;
        const p = point.matrixTransform(matrix.inverse());
        const dx = p.x - CX;
        const dy = CY - p.y;
        if (!dx && !dy) {
            return null;
        }
        return normDeg((Math.atan2(dx, dy) * 180) / Math.PI);
    }

    // Drag to set works in Auto mode only: a stray swipe in Wind mode could gybe the boat
    #onPointerDown = (e: PointerEvent<SVGSVGElement>): void => {
        if (this.editMode || this.#getValues().mode !== 1) {
            return;
        }
        const angle = NmeaAutopilotElement.#pointerAngle(e);
        if (angle === null) {
            return;
        }
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // not everywhere
        }
        e.preventDefault();
        this.#dragAngle = angle;
        this.render();
    };

    #onPointerMove = (e: PointerEvent<SVGSVGElement>): void => {
        if (this.#dragAngle === null) {
            return;
        }
        const angle = NmeaAutopilotElement.#pointerAngle(e);
        if (angle !== null) {
            this.#dragAngle = angle;
            this.render();
        }
    };

    #onPointerEnd = (e: PointerEvent<SVGSVGElement>): void => {
        if (this.#dragAngle === null) {
            return;
        }
        const target = this.#dragTarget();
        this.#dragAngle = null;
        this.render();
        if (e.type === 'pointercancel' || target === null) {
            return;
        }
        const values = this.#getValues();
        const rounded = Math.round(target) % 360;
        if (values.mode !== 1) {
            return;
        }
        if (values.locked === null || angularDiff(rounded, values.locked) <= LARGE_DELTA_DEG) {
            this.#write('autoPilot.heading', rounded);
        } else {
            void this.#confirm(rounded, values.locked);
        }
    };

    /** The heading the drag would set now */
    #dragTarget(): number | null {
        if (this.#dragAngle === null) {
            return null;
        }
        return normDeg((this.#getValues().heading ?? 0) + this.#dragAngle);
    }

    /** A large change of the locked heading must be confirmed; it cancels itself after 10 s */
    async #confirm(angle: number, current: number): Promise<void> {
        if (this.#closeConfirm) {
            return;
        }
        const color = MODES[1].color;
        const delta = Math.round(angularDiff(angle, current));
        this.#confirmTimer = setTimeout(() => this.#closeConfirm?.(null), CONFIRM_TIMEOUT_MS);
        let result: unknown = null;
        try {
            result = await this.showElementDialog({
                title: this.word('confirmTitle'),
                css: CSS,
                width: 400,
                fit: true,
                draw: close => {
                    this.#closeConfirm = close;
                    return (
                        <div className="confirm">
                            <div>{this.word('lockedHeading')}:</div>
                            <div className="row">
                                <div>
                                    <div className="small">{this.word('now')}</div>
                                    <div className="big">{pad3(current)}°</div>
                                </div>
                                <div className="big">→</div>
                                <div style={{ color }}>
                                    <div className="small">{this.word('new')}</div>
                                    <div className="big">{pad3(angle)}°</div>
                                </div>
                            </div>
                            <div className="small">{`Δ ${delta}°`}</div>
                            <div className="small">{`${this.word('autoCancel')} ${CONFIRM_TIMEOUT_MS / 1000} s`}</div>
                            <div className="countdown">
                                <div />
                            </div>
                            <div className="actions">
                                <button
                                    type="button"
                                    className="btn"
                                    onClick={() => close(null)}
                                >
                                    {this.word('cancel')}
                                </button>
                                <button
                                    type="button"
                                    className="btn primary"
                                    style={{ background: color, borderColor: color, color: '#fff' }}
                                    onClick={() => close('confirm')}
                                >
                                    {this.word('confirm')}
                                </button>
                            </div>
                        </div>
                    );
                },
            });
        } finally {
            if (this.#confirmTimer) {
                clearTimeout(this.#confirmTimer);
                this.#confirmTimer = null;
            }
            this.#closeConfirm = null;
        }
        // the mode may have changed meanwhile: then the heading does not apply any more
        if (result === 'confirm' && this.#getValues().mode === 1) {
            this.#write('autoPilot.heading', angle);
        }
    }

    #onOpen = (): void => {
        if (!this.editMode) {
            void this.showElementDialog({
                title: this.text(NAMES.autopilot),
                css: CSS,
                width: 520,
                height: 640,
                draw: () => this.#renderPilot(false),
            });
        }
    };

    #renderDial(values: PilotValues): JSX.Element {
        const { showAwa, showRudder } = this.settings;
        return (
            <PilotDial
                values={values}
                showAwa={showAwa !== false}
                showRudder={showRudder !== false}
                word={key => this.word(key)}
                lang={this.systemLang}
                uid={this.#uid}
                unwrapper={this.#unwrapper}
                dragAngle={this.#dragAngle}
                dragTarget={this.#dragTarget()}
                handlers={{
                    onPointerDown: this.#onPointerDown,
                    onPointerMove: this.#onPointerMove,
                    onPointerUp: this.#onPointerEnd,
                    onPointerCancel: this.#onPointerEnd,
                }}
            />
        );
    }

    /**
     * The dial with the buttons
     *
     * @param tile in the box of the host: a click on a small one opens the dialog
     */
    #renderPilot(tile: boolean): JSX.Element {
        const values = this.#getValues();
        const { mode } = values;
        const adjustDisabled = mode === null || mode === 0 || mode === 3;
        const comma = this.isFloatComma;
        return (
            <div className="ap">
                <div className="dial">
                    {this.#renderDial(values)}
                    {tile ? (
                        <button
                            type="button"
                            className="open"
                            title={this.text(NAMES.autopilot)}
                            aria-label={this.text(NAMES.autopilot)}
                            onClick={this.#onOpen}
                        />
                    ) : null}
                </div>
                <div className="controls">
                    <div className="group">
                        {MODES.slice(0, 4).map(m => {
                            const active = mode === m.val;
                            return (
                                <button
                                    key={m.val}
                                    type="button"
                                    className="btn"
                                    style={{
                                        color: active ? '#fff' : m.color,
                                        background: active ? m.color : 'transparent',
                                        borderColor: m.color,
                                        fontWeight: active ? 700 : 500,
                                    }}
                                    onClick={() => this.#write('autoPilot.state', m.val)}
                                >
                                    {this.word(m.word)}
                                </button>
                            );
                        })}
                    </div>
                    <div className="group">
                        {([-10, -1, 1, 10] as const).map(delta => (
                            <button
                                key={delta}
                                type="button"
                                className="btn"
                                disabled={adjustDisabled}
                                onClick={() => this.#adjust(mode, delta)}
                            >
                                {delta > 0 ? `+${delta}` : `−${-delta}`}
                            </button>
                        ))}
                    </div>
                    <div className="speeds">
                        <div className="stw">
                            <div className="label">STW</div>
                            <div className="value">{formatNum(values.stw, 1, comma)}</div>
                            <div className="unit">kn</div>
                        </div>
                        <div className="sog">
                            <div className="label">SOG</div>
                            <div className="value">{formatNum(values.sog, 1, comma)}</div>
                            <div className="unit">kn</div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    protected override renderContent(): JSX.Element {
        if (!this.settings.instance) {
            return (
                <Hint
                    text={this.word('chooseInstance')}
                    editMode={this.editMode}
                />
            );
        }
        const values = this.#getValues();
        const modeInfo = MODES.find(m => m.val === values.mode);
        return (
            <div className={`fill${this.editMode ? ' edit' : ''}`}>
                {this.#renderPilot(true)}
                <div
                    className="bar clickable"
                    role="button"
                    tabIndex={this.editMode ? undefined : 0}
                    onClick={this.#onOpen}
                    onKeyDown={(e: KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            this.#onOpen();
                        }
                    }}
                >
                    <div>
                        <div className="label">HDG</div>
                        <div className="value">{pad3(values.heading)}°</div>
                    </div>
                    <div>
                        <div className="label">{this.word('mode')}</div>
                        <div
                            className="value"
                            style={{ color: modeInfo?.color }}
                        >
                            {modeInfo ? this.word(modeInfo.word).toUpperCase() : '—'}
                        </div>
                    </div>
                    <div>
                        <div className="label">{this.word('lock')}</div>
                        <div className="value">
                            {values.mode !== null && values.mode !== 0 ? `${pad3(values.locked)}°` : '—'}
                        </div>
                    </div>
                </div>
            </div>
        );
    }
}

defineWebComponent(getTag('autopilot'), NmeaAutopilotElement);
