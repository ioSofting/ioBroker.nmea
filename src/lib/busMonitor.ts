/** Without a message for this time the bus counts as not connected, ms */
const SILENT_MS = 10_000;
const CHECK_INTERVAL_MS = 5000;
/**
 * The own values (temperature, humidity, pressure, tanks) are sent this often: NMEA 2000 defines 2 s for them, and 2.5 s
 * for the tanks
 */
const SEND_INTERVAL_MS = 2000;

/** What the monitor needs of the adapter */
export type BusMonitorAdapter = Pick<ioBroker.Adapter, 'setInterval' | 'clearInterval' | 'setState' | 'log'>;

/**
 * Knows if messages arrive, writes `info.connection` and sends the own values as long as the bus is there.
 *
 * A gateway delivers many messages in one packet, and all of them are handled at the same time. So the timers start
 * before anything is awaited: else every message of the first packet starts its own ones, everything is sent many times,
 * nobody can stop the additional timers, and a Yacht Devices gateway hangs.
 */
export class BusMonitor {
    private lastMessage = 0;

    private checkInterval: ioBroker.Interval | undefined | null = null;

    private sendInterval: ioBroker.Interval | undefined | null = null;

    private isSending = false;

    private isStopped = false;

    private alive = false;

    /**
     * @param adapter the adapter
     * @param send sends the own values once; null if there are none
     * @param now the time of the process, ms: the clock of the system can jump
     */
    constructor(
        private readonly adapter: BusMonitorAdapter,
        private readonly send: (() => Promise<void>) | null,
        private readonly now: () => number = () => performance.now(),
    ) {}

    /** Messages arrive */
    get isAlive(): boolean {
        return this.alive;
    }

    /** A message arrived */
    onMessage(): void {
        this.lastMessage = this.now();
        if (this.alive || this.isStopped) {
            return;
        }
        this.alive = true;
        this.checkInterval = this.adapter.setInterval(() => this.check(), CHECK_INTERVAL_MS);
        if (this.send) {
            this.sendInterval = this.adapter.setInterval(() => void this.sendOnce(), SEND_INTERVAL_MS);
        }
        this.writeConnection(true);
    }

    private check(): void {
        if (this.alive && this.now() - this.lastMessage >= SILENT_MS) {
            this.stopTimers();
            this.writeConnection(false);
        }
    }

    private async sendOnce(): Promise<void> {
        // the first time it reads the states, which may take longer than the interval
        if (this.isSending || !this.send) {
            return;
        }
        this.isSending = true;
        try {
            await this.send();
        } catch (e) {
            this.adapter.log.warn(`Cannot send the own values: ${(e as Error).message}`);
        } finally {
            this.isSending = false;
        }
    }

    private writeConnection(isConnected: boolean): void {
        this.adapter
            .setState('info.connection', isConnected, true)
            .catch(e => this.adapter.log.warn(`Cannot write info.connection: ${e?.message ?? e}`));
    }

    private stopTimers(): void {
        this.alive = false;
        if (this.checkInterval) {
            this.adapter.clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        if (this.sendInterval) {
            this.adapter.clearInterval(this.sendInterval);
            this.sendInterval = null;
        }
    }

    /** The adapter stops: messages that still arrive start nothing any more */
    stop(): void {
        this.isStopped = true;
        this.stopTimers();
    }
}
