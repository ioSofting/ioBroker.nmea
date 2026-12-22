import type { PGN } from '@canboat/ts-pgns';

import type { NmeaConfig } from '../types';
import type { GenericDriver } from './genericDriver';

const PGN_RUDDER = 127245;
/** The mode of the pilot (Raymarine; Navico): who sends it is the pilot, also with another address than before */
const PGNS_MODE = [65379, 65305, 65341];

/** Without a message for so long the pilot, or its drive, counts as switched off, ms */
const PILOT_TIMEOUT_MS = 15_000;
const CHECK_INTERVAL_MS = 3000;

export default abstract class AutoPilot {
    protected readonly adapter: ioBroker.Adapter;

    protected readonly config: NmeaConfig;

    protected readonly nmeaDriver: GenericDriver;

    protected readonly values: Record<string, { val: ioBroker.StateValue; ts: number }>;

    protected readonly autoPilotAddress: number;

    /**
     * Set after a mode command was sent: the next mode reported by the pilot is written to
     * `autoPilot.state` with ack=true even if the mode did not change, so the command gets confirmed.
     */
    protected modeToConfirm = false;

    /** The mode the pilot reported last */
    private reportedMode: ioBroker.StateValue = null;

    /** The last message of the pilot, ms */
    private pilotSeen = 0;

    /** The last rudder message of the pilot, also one without an angle, ms */
    private rudderSeen = 0;

    /** The last angle of the rudder, ms */
    private rudderMeasured = 0;

    /** The rudder of this boat was measured at some time */
    private hasRudder = false;

    /** Since when the bus is alive: a missing message says something only after some time, ms */
    private aliveSince: number | null = null;

    /** `autoPilot.available`; null: not known yet */
    private available: boolean | null = null;

    private readonly checkInterval: ioBroker.Interval | undefined;

    protected constructor(
        adapter: ioBroker.Adapter,
        config: NmeaConfig,
        nmeaDriver: GenericDriver,
        values: Record<string, { val: ioBroker.StateValue; ts: number }>,
        autoPilotAddress?: number,
    ) {
        this.adapter = adapter;
        this.config = config;
        this.values = values;
        this.nmeaDriver = nmeaDriver;
        this.autoPilotAddress = autoPilotAddress || 0x04; // Address of the control device

        // create states
        void this.adapter.setObjectNotExists('autoPilot', {
            type: 'channel',
            common: {
                name: 'NavicoAutoPilot',
            },
            native: {
                autoPilotAddress,
            },
        });
        void this.adapter.setObjectNotExists('autoPilot.state', {
            type: 'state',
            common: {
                name: 'Auto pilot mode',
                type: 'number',
                role: 'value.mode.autopilot',
                write: true,
                read: true,
                states: {
                    0: 'Standby',
                    1: 'Auto',
                    2: 'AutoWind',
                    3: 'AutoTrack',
                    4: 'AutoNoDrift', // not supported by Raymarine
                },
            },
            native: {
                autoPilotAddress,
            },
        });
        void this.adapter.setObjectNotExists('autoPilot.heading', {
            type: 'state',
            common: {
                name: 'NavicoAutoPilot',
                type: 'number',
                role: 'value.direction.autopilot',
                write: true,
                read: true,
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });
        void this.adapter.setObjectNotExists('autoPilot.headingPlus1', {
            type: 'state',
            common: {
                name: 'Increase heading by 1°',
                type: 'boolean',
                role: 'button',
                write: true,
                read: false,
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });
        void this.adapter.setObjectNotExists('autoPilot.headingPlus10', {
            type: 'state',
            common: {
                name: 'Increase heading by 10°',
                type: 'boolean',
                role: 'button',
                write: true,
                read: false,
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });

        void this.adapter.setObjectNotExists('autoPilot.headingMinus1', {
            type: 'state',
            common: {
                name: 'Decrease heading by 1°',
                type: 'boolean',
                role: 'button',
                write: true,
                read: false,
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });

        void this.adapter.setObjectNotExists('autoPilot.headingMinus10', {
            type: 'state',
            common: {
                name: 'Decrease heading by 10°',
                type: 'boolean',
                role: 'button',
                write: true,
                read: false,
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });
        void this.adapter.setObjectNotExists('autoPilot.windAngleChange', {
            type: 'state',
            common: {
                name: 'NavicoAutoPilot',
                type: 'number',
                role: 'value',
                write: true,
                read: false,
                states: {
                    1: 'Increment 1°',
                    10: 'Increment 10°',
                    '-1': 'Decrement 1°',
                    '-10': 'Decrement 10°',
                },
                unit: '°',
            },
            native: {
                autoPilotAddress,
            },
        });
        // Absolute wind-angle target in degrees (relative to bow). Writing this state sends
        // a single PGN 126208 Command for PGN 65345 (Pilot Wind Datum) carrying the encoded
        // angle, instead of stepping with ±1°/±10° presses. Mirrors the ack'd value of the
        // last `seatalkPilotWindDatum.windDatum` received from the bus, so it can be bound
        // to a slider/knob in the UI.
        void this.adapter.setObjectNotExists('autoPilot.windAngle', {
            type: 'state',
            common: {
                name: 'Wind angle (target, absolute)',
                type: 'number',
                role: 'value.direction.autopilot',
                write: false,
                read: true,
                unit: '°',
                min: 0,
                max: 360,
            },
            native: {
                autoPilotAddress,
            },
        });

        void this.adapter.setObjectNotExists('autoPilot.available', {
            type: 'state',
            common: {
                name: 'Auto pilot is switched on',
                type: 'boolean',
                role: 'indicator.reachable',
                write: false,
                read: true,
            },
            native: {},
        });

        this.adapter.subscribeStates('autoPilot.*');

        this.adapter
            .getObjectAsync('rudder.position')
            .then(obj => {
                this.hasRudder ||= !!obj;
            })
            .catch(e => this.adapter.log.warn(`Cannot read rudder.position: ${e?.message ?? e}`));
        this.checkInterval = this.adapter.setInterval(() => this.checkAvailable(), CHECK_INTERVAL_MS);
    }

    stop(): void {
        this.adapter.clearInterval(this.checkInterval);
        this.adapter.unsubscribeStates('autoPilot.*');
    }

    /**
     * Every message of the bus: is the pilot there?
     *
     * @param data the decoded message
     * @param now the current time, ms
     */
    onPGN(data: PGN, now: number = Date.now()): void {
        const isPilot = data.src === this.autoPilotAddress || PGNS_MODE.includes(data.pgn);
        if (isPilot) {
            this.pilotSeen = now;
        }
        if (data.pgn === PGN_RUDDER) {
            if (isPilot) {
                this.rudderSeen = now;
            }
            if (typeof (data.fields as { position?: unknown }).position === 'number') {
                this.rudderMeasured = now;
                this.hasRudder = true;
            }
        }
    }

    /**
     * Writes `autoPilot.available` if it changed. While the bus is silent nobody knows, and the state stays
     *
     * @param now the current time, ms
     */
    checkAvailable(now: number = Date.now()): void {
        if (!this.nmeaDriver.isAlive()) {
            this.aliveSince = null;
            return;
        }
        this.aliveSince ??= now;
        const available = this.isAvailable(now, this.aliveSince);
        if (available !== null && available !== this.available) {
            this.available = available;
            this.adapter
                .setState('autoPilot.available', available, true)
                .catch(e => this.adapter.log.warn(`Cannot write autoPilot.available: ${e?.message ?? e}`));
        }
    }

    /**
     * The pilot is there and can steer; null if that is not certain yet.
     *
     * The compass of a Raymarine Evolution pilot gets its power from the bus. So it goes on with "Standby" while the
     * drive is switched off, and also sends the rudder, but without an angle.
     */
    private isAvailable(now: number, aliveSince: number): boolean | null {
        const isCurrent = (ts: number): boolean => ts > 0 && now - ts < PILOT_TIMEOUT_MS;
        const isWaiting = now - aliveSince < PILOT_TIMEOUT_MS;
        if (!isCurrent(this.pilotSeen)) {
            return isWaiting ? null : false;
        }
        // a pilot that steers is there, whatever its rudder says
        const isSteering = typeof this.reportedMode === 'number' && this.reportedMode > 0;
        if (isSteering || !this.hasRudder || isCurrent(this.rudderMeasured)) {
            return true;
        }
        return isWaiting ? null : !isCurrent(this.rudderSeen);
    }

    /** Confirms (ack=true) a command that the pilot does not report back, e.g. a button, after it was sent */
    protected confirm(id: string, val: ioBroker.StateValue): void {
        this.adapter
            .setState(id, val, true)
            .catch(e => this.adapter.log.warn(`Cannot confirm ${id}: ${e?.message ?? e}`));
    }

    /**
     * A command reaches the pilot at once or not at all. While the gateway is not connected, a driver may keep what is
     * written until it is back: the pilot would change the course or take over the helm minutes later, by itself.
     *
     * @returns true if the state is a command that must be dropped
     */
    protected dropCommand(id: string, state: ioBroker.State): boolean {
        if (!id.includes('.autoPilot.')) {
            return false;
        }
        const isMode = id.endsWith('.autoPilot.state');
        if (state.ack) {
            if (isMode) {
                this.reportedMode = state.val;
            }
            return false;
        }
        if (this.nmeaDriver.isAlive()) {
            return false;
        }
        this.adapter.log.warn(`Autopilot: no connection to the bus, the command ${id}=${state.val} is not sent`);
        if (isMode && this.reportedMode !== null) {
            // nobody should believe that the pilot changed its mode
            this.confirm(id, this.reportedMode);
        }
        return true;
    }

    abstract onStateChange(id: string, state?: ioBroker.State | null): void;
}
