/**
 * The wind instrument as a web component: `<iob-nmea-wind>` - the web component of the devices widget "NMEA Wind"
 * (`src-devices/src/NmeaWindComponent.tsx`).
 *
 * A dark dial with the compass rose turning with the heading, the apparent wind (orange "A" with laylines) and the
 * true wind (yellow "T") relative to the bow, the course over ground (pink), the set of the current (blue), the
 * close-hauled bands and a heat map of the apparent wind of the last seconds. Around it AWS, TWS, STW and SOG.
 * A wide, flat box shows AWS, heading and TWS in a row; a small one only the dial. A click shows the dial big in an
 * element dialog of the host.
 *
 * All states are those of the adapter instance of the setting, as in the native widget.
 */
import type { JSX, KeyboardEvent } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import { getTag, type WindSettings } from './constants';
import { Hint } from './Hint';
import { NAMES } from './names';
import { AngleUnwrapper, formatNum, MS_TO_KN, pad3 } from './nautic';
import { NmeaElement } from './NmeaElement';
import {
    addSample,
    DEFAULT_CLOSE_HAULED,
    DEFAULT_HISTORY_SECONDS,
    type DialValue,
    getDialAngles,
    type Sample,
    WIND_DIAL_CSS,
    WindDial,
    type WindValues,
} from './windDial';

/** The states of the values that can be substitutes */
const DIAL_STATES: Record<DialValue, string> = {
    heading: 'vesselHeading.headingTrue',
    aws: 'windData.windSpeedApparent',
    tws: 'windData.windSpeedTrue',
    stw: 'speed.speedWaterReferenced',
    sog: 'cogSogRapidUpdate.sog',
};

const CSS = `${WIND_DIAL_CSS}
.wind {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}
.wind svg.dial {
    width: 100%;
    height: 100%;
}
.bar {
    display: none;
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: space-around;
    text-align: center;
}
.bar .label {
    font-size: clamp(10px, 18cqh, 16px);
    font-weight: 700;
}
.bar .value {
    font-size: clamp(14px, 42cqh, 48px);
    font-weight: 800;
    line-height: 1.05;
}
.bar .unit {
    font-size: clamp(9px, 14cqh, 14px);
    opacity: 0.7;
}
.bar .orange { color: var(--nmea-orange); }
.bar .yellow { color: var(--nmea-yellow); }
.bar .secondary { color: var(--iob-text-secondary); }
@container (min-aspect-ratio: 5/2) {
    .wind { display: none; }
    .bar { display: flex; }
}
@container (max-width: 220px) {
    .corner { display: none; }
}
@container (max-height: 220px) {
    .corner { display: none; }
}
@container (max-width: 160px) {
    .heat { display: none; }
}
`;

let uidCounter = 0;

class NmeaWindElement extends NmeaElement<WindSettings> {
    readonly #unwrapper = new AngleUnwrapper();

    /** The apparent wind angles of the last `historySeconds` */
    #history: Sample[] = [];

    readonly #uid = `nmea-wind-${++uidCounter}`;

    constructor() {
        super(CSS);
        // the heat map fades with the time
        this.tickMs = 500;
    }

    protected override getStateIds(settings: WindSettings): string[] {
        const instance = settings.instance;
        if (!instance) {
            return [];
        }
        return [
            `${instance}.windData.windAngleApparent`,
            `${instance}.windData.windSpeedApparent`,
            `${instance}.windData.windAngleTrue`,
            `${instance}.windData.windSpeedTrue`,
            `${instance}.vesselHeading.headingTrue`,
            `${instance}.cogSogRapidUpdate.cogTrue`,
            `${instance}.cogSogRapidUpdate.cog`,
            `${instance}.cogSogRapidUpdate.sog`,
            `${instance}.speed.speedWaterReferenced`,
        ];
    }

    #getValues(instance: string): WindValues {
        return {
            heading: this.num(`${instance}.vesselHeading.headingTrue`),
            awa: this.num(`${instance}.windData.windAngleApparent`),
            aws: this.num(`${instance}.windData.windSpeedApparent`),
            twa: this.num(`${instance}.windData.windAngleTrue`),
            tws: this.num(`${instance}.windData.windSpeedTrue`),
            cog: this.num(`${instance}.cogSogRapidUpdate.cogTrue`) ?? this.num(`${instance}.cogSogRapidUpdate.cog`),
            sog: this.num(`${instance}.cogSogRapidUpdate.sog`),
            stw: this.num(`${instance}.speed.speedWaterReferenced`),
        };
    }

    /** Takes the newest apparent wind angle into the heat map and drops what is too old */
    #updateHistory(instance: string, historySeconds: number): void {
        const id = `${instance}.windData.windAngleApparent`;
        this.#history = addSample(this.#history, this.num(id), this.states[id]?.ts || 0, Date.now(), historySeconds);
    }

    /** Before a value whose sensor failed */
    #mark(id: string): string {
        return this.isSubstitute(id) ? '≈' : '';
    }

    /** The unit of the speeds as shown */
    get #unit(): string {
        const unit = this.settings.speedUnit || 'knots';
        return unit === 'knots' ? 'kn' : unit;
    }

    /** A speed of the adapter (kn) in the unit of the settings */
    #speed = (kn: number | null): string => {
        const unit = this.settings.speedUnit || 'knots';
        let val = kn;
        if (val !== null && unit === 'm/s') {
            val /= MS_TO_KN;
        } else if (val !== null && unit === 'km/h') {
            val *= 1.852;
        }
        return formatNum(val, 1, this.isFloatComma);
    };

    #onOpen = (): void => {
        if (!this.editMode) {
            void this.showElementDialog({
                title: this.text(NAMES.wind),
                css: CSS,
                width: 720,
                height: 760,
                draw: () => this.#renderDial(),
            });
        }
    };

    #renderDial(): JSX.Element {
        const settings = this.settings;
        const values = this.#getValues(settings.instance || '');
        return (
            <div className="wind">
                <WindDial
                    values={values}
                    angles={getDialAngles(values, this.#unwrapper)}
                    history={this.#history}
                    historySeconds={settings.historySeconds ?? DEFAULT_HISTORY_SECONDS}
                    closeHauled={settings.closeHauledAngle ?? DEFAULT_CLOSE_HAULED}
                    showSail={!!settings.showSail}
                    unit={this.#unit}
                    speed={this.#speed}
                    uid={this.#uid}
                    mark={value => this.#mark(`${settings.instance}.${DIAL_STATES[value]}`)}
                    now={Date.now()}
                />
            </div>
        );
    }

    protected override renderContent(): JSX.Element {
        const settings = this.settings;
        const instance = settings.instance;
        if (!instance) {
            return (
                <Hint
                    text={this.word('chooseInstance')}
                    editMode={this.editMode}
                />
            );
        }
        this.#updateHistory(instance, settings.historySeconds ?? DEFAULT_HISTORY_SECONDS);
        const values = this.#getValues(instance);
        return (
            <div
                className={`fill${this.editMode ? ' edit' : ' clickable'}`}
                role="button"
                tabIndex={this.editMode ? undefined : 0}
                title={this.text(NAMES.wind)}
                onClick={this.#onOpen}
                onKeyDown={(e: KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        this.#onOpen();
                    }
                }}
            >
                {this.#renderDial()}
                <div className="bar">
                    <div className="orange">
                        <div className="label">AWS</div>
                        <div className="value">
                            {this.#mark(`${instance}.windData.windSpeedApparent`)}
                            {this.#speed(values.aws)}
                        </div>
                        <div className="unit">{this.#unit}</div>
                    </div>
                    <div>
                        <div className="label secondary">HDG</div>
                        <div className="value">
                            {this.#mark(`${instance}.vesselHeading.headingTrue`)}
                            {pad3(values.heading)}°
                        </div>
                        <div className="unit">&nbsp;</div>
                    </div>
                    <div className="yellow">
                        <div className="label">TWS</div>
                        <div className="value">
                            {this.#mark(`${instance}.windData.windSpeedTrue`)}
                            {this.#speed(values.tws)}
                        </div>
                        <div className="unit">{this.#unit}</div>
                    </div>
                </div>
            </div>
        );
    }
}

defineWebComponent(getTag('wind'), NmeaWindElement);
