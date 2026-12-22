/**
 * Reads the data of an Orca Core over the network, the way the app of Orca does it. See `orcaMapper.ts` for the format.
 *
 * It only listens: nothing is sent to the Core, neither commands nor values for the bus.
 */
import dgram from 'node:dgram';
import { networkInterfaces } from 'node:os';
import type { PGN } from '@canboat/ts-pgns';
import { WebSocket, type RawData } from 'ws';

import type { NmeaConfig } from '../types';
import { GenericDriver } from './genericDriver';
import { OrcaMapper, parseOrcaMessage } from './orcaMapper';

const PORT = 8089;
/** All sensors, also the ones on the bus that the user did not choose in the app; and the ships */
const STREAMS = {
    sensors: `interval=500&ns=${encodeURIComponent('^(?!.*(ais))')}&enableUnknownSources`,
    ais: 'interval=5000&ns=ais&enableUnknownSources',
};
type StreamName = keyof typeof STREAMS;

const MIN_RETRY_MS = 2000;
const MAX_RETRY_MS = 30_000;
/** Without a Core in the network it is looked for again after this time */
const SEARCH_AGAIN_MS = 60_000;
/** A found Core may get another address: after so many failures it is looked for again */
const MAX_FAILURES = 3;
/** The connection is checked this often; without an answer until the next check it is broken */
const CHECK_MS = 15_000;
const MAX_MESSAGE_BYTES = 8 * 1024 * 1024;

const MDNS = { address: '224.0.0.251', port: 5353 };
/** The Core announces its web page with a name like `orca-1a2b3c ORCA` */
const ORCA_NAME = /orca-[a-z0-9]{6}(?:-\d)? ORCA/i;

/** An Orca Core in the network */
export interface FoundCore {
    name: string;
    ip: string;
}

/** "Which web pages are there?", answers directly to the sender please */
function buildQuestion(): Buffer {
    const labels = ['_http', '_tcp', 'local'].map(label => Buffer.from(`${String.fromCharCode(label.length)}${label}`));
    return Buffer.concat([
        Buffer.from([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]),
        ...labels,
        Buffer.from([0, 0, 12, 0x80, 1]),
    ]);
}

/**
 * Looks for Orca Cores in the network (mDNS)
 *
 * @param adapter its timers end when it stops
 * @param options how
 * @param options.timeout how long to wait for answers, ms
 * @param options.isFirstEnough do not wait for a second one
 * @param options.target where to ask, for the tests
 * @param options.target.address the address
 * @param options.target.port the port
 * @returns the ones that answered
 */
export function findOrcaCores(
    adapter: Pick<ioBroker.Adapter, 'setTimeout' | 'clearTimeout'>,
    options: { timeout?: number; isFirstEnough?: boolean; target?: { address: string; port: number } } = {},
): Promise<FoundCore[]> {
    const { timeout = 5000, isFirstEnough, target } = options;
    const { address, port } = target ?? MDNS;
    const found = new Map<string, FoundCore>();
    const locals = target
        ? ['127.0.0.1']
        : Object.values(networkInterfaces())
              .flatMap(list => list ?? [])
              .filter(({ family, internal }) => family === 'IPv4' && !internal)
              .map(item => item.address);
    return new Promise(resolve => {
        const sockets: dgram.Socket[] = [];
        const timers: (ioBroker.Timeout | undefined)[] = [];
        let isDone = false;
        const finish = (): void => {
            if (!isDone) {
                isDone = true;
                timers.forEach(timer => adapter.clearTimeout(timer));
                sockets.forEach(socket => socket.close());
                resolve([...found.values()]);
            }
        };
        const question = buildQuestion();
        for (const local of locals) {
            const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
            sockets.push(socket);
            socket.on('message', (message, sender) => {
                const name = ORCA_NAME.exec(message.toString('latin1'))?.[0];
                if (name) {
                    // the Core answers itself, so the sender is its address
                    found.set(sender.address, { name, ip: sender.address });
                    if (isFirstEnough) {
                        finish();
                    }
                }
            });
            // e.g. a network without multicast: the others may work
            socket.on('error', () => {});
            socket.bind(0, local, () => {
                try {
                    if (!target) {
                        socket.setMulticastInterface(local);
                    }
                } catch {
                    // the default interface is taken
                }
                const ask = (): void => {
                    if (!isDone) {
                        socket.send(question, port, address, () => {});
                    }
                };
                ask();
                // UDP may get lost
                timers.push(adapter.setTimeout(ask, timeout / 4), adapter.setTimeout(ask, timeout / 2));
            });
        }
        timers.push(adapter.setTimeout(finish, timeout));
    });
}

interface Stream {
    ws: WebSocket;
    /** Something arrived since the last check */
    hasAnswered: boolean;
    error: string;
}

export default class OrcaCore extends GenericDriver {
    private readonly configured: string;

    /** The address that was found in the network */
    private found = '';

    private readonly streams = new Map<StreamName, Stream>();

    private readonly retryTimers = new Map<StreamName, ioBroker.Timeout | undefined>();

    private readonly retryMs: Record<StreamName, number> = { sensors: MIN_RETRY_MS, ais: MIN_RETRY_MS };

    private searchTimer: ioBroker.Timeout | undefined;

    private checkInterval: ioBroker.Interval | undefined;

    /** Connections in a row that did not work */
    private failures = 0;

    private isStopped = false;

    private hasWarned = false;

    private hasSaidReadOnly = false;

    private hasSaidInvalid = false;

    private isConnected: boolean | null = null;

    /**
     * @param adapter the adapter
     * @param settings `orcaIp`: the address, also with a port; empty: it is looked for
     * @param onData gets the messages
     * @param onConnection is told if the Core is connected
     */
    constructor(
        adapter: ioBroker.Adapter,
        settings: NmeaConfig,
        onData: (event: PGN) => void,
        private readonly onConnection?: (isConnected: boolean) => void,
    ) {
        super(adapter, settings, onData);
        this.configured = (settings.orcaIp || '').trim();
    }

    start(): void {
        this.setConnected(false);
        this.checkInterval = this.adapter.setInterval(() => this.check(), CHECK_MS);
        this.connect();
    }

    write(): void {
        if (!this.hasSaidReadOnly) {
            this.hasSaidReadOnly = true;
            this.adapter.log.info('The Orca Core is only read: nothing is sent to the bus');
        }
    }

    isAlive(): boolean {
        return super.isAlive() && this.streams.get('sensors')?.ws.readyState === WebSocket.OPEN;
    }

    stop(): void {
        this.isStopped = true;
        this.adapter.clearInterval(this.checkInterval);
        this.adapter.clearTimeout(this.searchTimer);
        for (const timer of this.retryTimers.values()) {
            this.adapter.clearTimeout(timer);
        }
        for (const { ws } of this.streams.values()) {
            ws.terminate();
        }
        this.streams.clear();
        this.setConnected(false);
    }

    private setConnected(isConnected: boolean): void {
        if (this.isConnected !== isConnected) {
            this.isConnected = isConnected;
            this.onConnection?.(isConnected);
        }
    }

    /** A warning once, until it works again */
    private warn(message: string): void {
        this.adapter.log[this.hasWarned ? 'debug' : 'warn'](message);
        this.hasWarned = true;
    }

    /** With the port */
    private get host(): string {
        const address = this.configured || this.found;
        return !address || /:\d+$/.test(address) ? address : `${address}:${PORT}`;
    }

    private connect(): void {
        if (this.configured && !URL.canParse(`ws://${this.host}`)) {
            this.adapter.log.error(`"${this.configured}" is no address of an Orca Core. Check the settings`);
            return;
        }
        if (this.host) {
            this.open('sensors');
            this.open('ais');
            return;
        }
        findOrcaCores(this.adapter, { isFirstEnough: true })
            .then(([core]) => {
                if (this.isStopped) {
                    return;
                }
                if (core) {
                    this.adapter.log.info(`Found ${core.name} at ${core.ip}`);
                    this.found = core.ip;
                    this.connect();
                } else {
                    this.warn(
                        'No Orca Core found in the network. If there is one, enter its IP address in the settings',
                    );
                    this.searchTimer = this.adapter.setTimeout(() => this.connect(), SEARCH_AGAIN_MS);
                }
            })
            .catch(e => this.adapter.log.error(`Cannot look for the Orca Core: ${e?.message ?? e}`));
    }

    private open(name: StreamName): void {
        this.adapter.clearTimeout(this.retryTimers.get(name));
        this.retryTimers.delete(name);
        const { host } = this;
        if (this.isStopped || this.streams.has(name) || !host) {
            return;
        }
        const ws = new WebSocket(`ws://${host}/v1/sensors/delta?${STREAMS[name]}`, {
            perMessageDeflate: false,
            handshakeTimeout: 10_000,
            maxPayload: MAX_MESSAGE_BYTES,
        });
        const stream: Stream = { ws, hasAnswered: true, error: '' };
        this.streams.set(name, stream);
        const mapper = new OrcaMapper((key, value) =>
            this.adapter.log.debug(`Orca Core: ${key} = ${JSON.stringify(value)} is not used`),
        );
        ws.on('open', () => {
            this.retryMs[name] = MIN_RETRY_MS;
            if (name === 'sensors') {
                this.failures = 0;
                this.hasWarned = false;
                this.adapter.log.info(`Connected to the Orca Core at ${host}`);
                this.setConnected(true);
            }
        });
        ws.on('pong', () => (stream.hasAnswered = true));
        ws.on('message', (raw: RawData) => {
            stream.hasAnswered = true;
            this.onMessage(mapper, raw);
        });
        ws.on('error', e => (stream.error = e.message));
        ws.on('close', () => this.onClose(name, stream, host));
    }

    private onMessage(mapper: OrcaMapper, raw: RawData): void {
        if (this.isStopped) {
            return;
        }
        try {
            const messages = mapper.apply(parseOrcaMessage((raw as Buffer).toString()), performance.now());
            const timestamp = new Date().toISOString();
            for (const { pgn, src, fields } of messages) {
                this.onData({ pgn, src, dst: 255, prio: 6, timestamp, fields } as unknown as PGN);
            }
        } catch (e) {
            this.adapter.log[this.hasSaidInvalid ? 'debug' : 'warn'](
                `Cannot read a message of the Orca Core: ${(e as Error).message}`,
            );
            this.hasSaidInvalid = true;
        }
    }

    private onClose(name: StreamName, stream: Stream, host: string): void {
        if (this.isStopped || this.streams.get(name) !== stream) {
            return;
        }
        this.streams.delete(name);
        const reason = stream.error || 'the connection was closed';
        if (name === 'sensors') {
            this.setConnected(false);
            this.warn(`Orca Core at ${host}: ${reason}`);
            if (++this.failures >= MAX_FAILURES && !this.configured) {
                // it may have another address now
                this.failures = 0;
                this.found = '';
                this.adapter.clearTimeout(this.retryTimers.get('ais'));
                this.streams.get('ais')?.ws.terminate();
                this.streams.delete('ais');
                this.connect();
                return;
            }
        } else {
            this.adapter.log.debug(`Orca Core at ${host}, AIS: ${reason}`);
        }
        this.retryTimers.set(
            name,
            this.adapter.setTimeout(() => this.open(name), this.retryMs[name]),
        );
        this.retryMs[name] = Math.min(this.retryMs[name] * 2, MAX_RETRY_MS);
    }

    /** A broken WLAN closes no connection: only the missing answer shows it */
    private check(): void {
        for (const stream of this.streams.values()) {
            if (stream.ws.readyState !== WebSocket.OPEN) {
                continue;
            }
            if (!stream.hasAnswered) {
                stream.error = 'no answer';
                stream.ws.terminate();
                continue;
            }
            stream.hasAnswered = false;
            stream.ws.ping();
        }
    }
}
