/**
 * NMEA 0183 over the network for the apps on board: a TCP server (port 10110 by default) that sends every client the
 * sentences of the bus (`nmea0183.ts`), and, if set, the same sentences as UDP datagrams to an address, e.g. the
 * broadcast address of the network. An app that follows a route may send its navigation back over its connection (RMB,
 * APB, XTE): with the setting `nmea0183Navigation` it goes on the bus as 129283 and 129284, as the navigation of
 * marine-nav does, but only while no other device navigates.
 */
import dgram from 'node:dgram';
import net from 'node:net';
import { ENCODED_PGNS, Nmea0183Encoder, Nmea0183Reader, type NavigationPgn, substitutePgns } from './nmea0183';
import { registerUsedResource, type UsedResource } from './usedResources';

/** At most so many apps at a time */
const MAX_CLIENTS = 16;
/** A client that takes so much less than it gets is left out until it caught up, bytes */
const MAX_BACKLOG = 256 * 1024;
/** A line longer than this is no sentence */
const MAX_LINE = 200;
/** The navigation of an app goes on the bus at most so often, for each PGN, ms */
const NAVIGATION_EVERY_MS = 500;
/** Another device navigates if its navigation was seen so recently, ms */
const OTHER_NAVIGATION_MS = 10_000;
/** Sentences of the navigation do not go back to an app that sent navigation so recently, ms */
const ECHO_MS = 10_000;
/** So much a UDP datagram carries at most, bytes */
const MAX_DATAGRAM = 1400;
/** So often the states tell about the clients, ms */
const STATES_MS = 10_000;

export type Nmea0183Adapter = Pick<
    ioBroker.Adapter,
    'log' | 'setObjectNotExistsAsync' | 'setState' | 'setInterval' | 'clearInterval' | 'namespace'
>;

export interface Nmea0183Options {
    /** the TCP port of the server */
    port: number;
    /** the UDP datagrams go there; empty: none */
    udpHost: string;
    udpPort: number;
    /** the navigation of the apps goes on the bus */
    acceptNavigation: boolean;
    /** the address of nmea on the bus */
    src: number;
    /** writes a PGN of the navigation on the bus */
    writePgn: (pgn: NavigationPgn) => void;
}

interface Client {
    socket: net.Socket;
    name: string;
    buffer: string;
    /** when it last sent navigation */
    navigatedAt: number;
}

/** The sentences of the navigation: not sent back to the app that navigates */
const NAVIGATION_SENTENCE = /^\$..(RMB|APB|XTE),/;

export class Nmea0183Server {
    private readonly encoder = new Nmea0183Encoder();

    private readonly reader = new Nmea0183Reader();

    private readonly clients = new Set<Client>();

    private server: net.Server | null = null;

    private udp: dgram.Socket | null = null;

    private timer: ioBroker.Interval | undefined;

    private variation: { value: number; at: number } | null = null;

    /** when another device last sent navigation */
    private otherNavigationAt = 0;

    private readonly written = new Map<number, number>();

    private refusedAt = 0;

    private writtenClients = -1;

    private error = '';

    /**
     * @param adapter the adapter
     * @param options the settings
     * @param now the clock; for the tests
     */
    constructor(
        private readonly adapter: Nmea0183Adapter,
        private readonly options: Nmea0183Options,
        private readonly now: () => number = Date.now,
    ) {}

    usedResource(): UsedResource {
        return { type: 'tcpPort', data: { port: this.options.port }, label: `Port ${this.options.port} of NMEA 0183` };
    }

    async start(): Promise<void> {
        await this.adapter.setObjectNotExistsAsync('nmea0183', {
            type: 'channel',
            common: { name: 'NMEA 0183 for the apps on board' },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('nmea0183.clients', {
            type: 'state',
            common: {
                name: 'Apps connected over TCP',
                type: 'number',
                role: 'value',
                read: true,
                write: false,
                def: 0,
            },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('nmea0183.navigation', {
            type: 'state',
            common: {
                name: 'Last navigation of an app that went on the bus',
                type: 'number',
                role: 'date',
                read: true,
                write: false,
            },
            native: {},
        });
        await this.adapter.setObjectNotExistsAsync('nmea0183.error', {
            type: 'state',
            common: {
                name: 'Why NMEA 0183 does not work',
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },
            native: {},
        });
        await this.adapter.setState('nmea0183.clients', 0, true);
        await this.adapter.setState('nmea0183.error', '', true);

        const { port, udpHost, udpPort } = this.options;
        const server = net.createServer(socket => this.onConnection(socket));
        server.on('error', e => {
            const code = (e as NodeJS.ErrnoException).code;
            this.fail(
                code === 'EADDRINUSE'
                    ? `Port ${port} of NMEA 0183 is used by another program: choose another one in the settings`
                    : `NMEA 0183 server: ${e.message}`,
            );
        });
        server.listen(port, () => {
            this.adapter.log.info(`NMEA 0183 for the apps on board on TCP port ${port}`);
            const { type, data } = this.usedResource();
            void registerUsedResource(this.adapter as ioBroker.Adapter, type, data);
        });
        this.server = server;

        if (udpHost && udpPort > 0 && udpPort < 65536) {
            const udp = dgram.createSocket('udp4');
            udp.on('error', e => this.fail(`NMEA 0183 over UDP: ${e.message}`));
            udp.bind(() => {
                try {
                    udp.setBroadcast(true);
                } catch {
                    // not a broadcast address then
                }
            });
            udp.unref();
            this.udp = udp;
        }
        this.timer = this.adapter.setInterval(() => void this.writeStates(), STATES_MS);
    }

    /**
     * A PGN of the bus: its sentences go to the apps
     *
     * @param data the PGN as canboat gives it
     * @param data.pgn its number
     * @param data.src the address of the device that sent it
     * @param data.fields its fields
     */
    onPGN(data: { pgn?: number; src?: number; fields?: unknown }): void {
        if (!data.pgn || !data.fields || !ENCODED_PGNS.includes(data.pgn)) {
            return;
        }
        const now = this.now();
        const fields = data.fields as Record<string, unknown>;
        if ((data.pgn === 129283 || data.pgn === 129284) && data.src !== this.options.src) {
            this.otherNavigationAt = now;
        }
        const variation = fields.variation;
        if ((data.pgn === 127258 || data.pgn === 127250) && typeof variation === 'number') {
            this.variation = { value: variation, at: now };
        }
        this.send(this.encoder.encode(data.pgn, fields, now));
    }

    /**
     * A PGN of the navigation that another adapter, e.g. marine-nav, put on the bus through nmea: an app does not
     * navigate at the same time, and the apps see it
     *
     * @param pgn the PGN
     * @param fields its fields
     */
    onAdapterPgn(pgn: number, fields: Record<string, unknown>): void {
        if (pgn === 129283 || pgn === 129284) {
            this.otherNavigationAt = this.now();
            this.send(this.encoder.encode(pgn, fields, this.now()));
        }
    }

    /**
     * The substitute values of what the bus does not deliver now, e.g. the position of another GPS or the wind of a
     * weather service: the apps get them as sentences as well
     *
     * @param states the substitute values by state ID, as `Substitutes.resolve()` gives them
     * @param position the substitute of the position
     */
    onSubstitutes(states: Map<string, unknown>, position: { lat: number; lon: number } | null): void {
        const now = this.now();
        for (const { pgn, fields } of substitutePgns(states, position)) {
            this.send(this.encoder.encode(pgn, fields, now));
        }
    }

    stop(): void {
        if (this.timer) {
            this.adapter.clearInterval(this.timer);
            this.timer = undefined;
        }
        for (const client of this.clients) {
            client.socket.destroy();
        }
        this.clients.clear();
        this.server?.close();
        this.server = null;
        try {
            this.udp?.close();
        } catch {
            // closed already
        }
        this.udp = null;
    }

    /** The address the TCP server listens on, when it listens; for the tests */
    get address(): net.AddressInfo | null {
        const address = this.server?.address();
        return address && typeof address === 'object' ? address : null;
    }

    private onConnection(socket: net.Socket): void {
        const name = `${socket.remoteAddress ?? '?'}:${socket.remotePort ?? '?'}`;
        if (this.clients.size >= MAX_CLIENTS) {
            this.adapter.log.warn(`NMEA 0183: ${name} is not let in, ${MAX_CLIENTS} apps are connected already`);
            socket.destroy();
            return;
        }
        const client: Client = { socket, name, buffer: '', navigatedAt: 0 };
        this.clients.add(client);
        this.adapter.log.debug(`NMEA 0183: ${name} connected`);
        socket.setNoDelay(true);
        socket.setKeepAlive(true, 30_000);
        socket.setEncoding('latin1');
        socket.on('data', (chunk: string) => this.onData(client, chunk));
        socket.on('error', e => this.adapter.log.debug(`NMEA 0183: ${name}: ${e.message}`));
        socket.on('close', () => {
            this.clients.delete(client);
            this.adapter.log.debug(`NMEA 0183: ${name} disconnected`);
            void this.writeStates();
        });
        void this.writeStates();
    }

    private onData(client: Client, chunk: string): void {
        client.buffer += chunk;
        let end = client.buffer.indexOf('\n');
        while (end >= 0) {
            const line = client.buffer.slice(0, end).trim();
            client.buffer = client.buffer.slice(end + 1);
            if (line.length && line.length <= MAX_LINE) {
                this.onLine(client, line);
            }
            end = client.buffer.indexOf('\n');
        }
        if (client.buffer.length > MAX_LINE) {
            // no end of a line: nothing that could be read
            client.buffer = '';
        }
    }

    private onLine(client: Client, line: string): void {
        if (!this.options.acceptNavigation || !/^\$..(RMB|APB|XTE),/.test(line)) {
            return;
        }
        const now = this.now();
        const variation = this.variation && now - this.variation.at <= 60_000 ? this.variation.value : null;
        const pgns = this.reader.read(line, variation, now);
        if (!pgns.length) {
            return;
        }
        client.navigatedAt = now;
        if (now - this.otherNavigationAt < OTHER_NAVIGATION_MS) {
            if (now - this.refusedAt > 60_000) {
                this.refusedAt = now;
                this.adapter.log.info(
                    `NMEA 0183: the navigation of ${client.name} does not go on the bus, another device navigates`,
                );
            }
            return;
        }
        let isWritten = false;
        for (const pgn of pgns) {
            const last = this.written.get(pgn.pgn) ?? 0;
            if (now - last < NAVIGATION_EVERY_MS && now >= last) {
                continue;
            }
            this.written.set(pgn.pgn, now);
            try {
                this.options.writePgn(pgn);
                isWritten = true;
            } catch (e) {
                this.adapter.log.debug(`NMEA 0183: cannot write PGN ${pgn.pgn}: ${(e as Error).message}`);
            }
        }
        if (isWritten) {
            void this.adapter.setState('nmea0183.navigation', now, true);
        }
    }

    private send(sentences: string[]): void {
        if (!sentences.length) {
            return;
        }
        const now = this.now();
        const text = `${sentences.join('\r\n')}\r\n`;
        let other: string | null = null;
        for (const client of this.clients) {
            if (client.socket.writableLength > MAX_BACKLOG || !client.socket.writable) {
                continue;
            }
            if (now - client.navigatedAt < ECHO_MS) {
                // the app navigates: its own navigation does not come back to it
                other ??= sentences
                    .filter(s => !NAVIGATION_SENTENCE.test(s))
                    .map(s => `${s}\r\n`)
                    .join('');
                if (other) {
                    client.socket.write(other);
                }
            } else {
                client.socket.write(text);
            }
        }
        if (this.udp) {
            let datagram = '';
            for (const sentence of sentences) {
                if (datagram.length + sentence.length + 2 > MAX_DATAGRAM) {
                    this.sendDatagram(datagram);
                    datagram = '';
                }
                datagram += `${sentence}\r\n`;
            }
            this.sendDatagram(datagram);
        }
    }

    private sendDatagram(datagram: string): void {
        if (!datagram || !this.udp) {
            return;
        }
        this.udp.send(datagram, this.options.udpPort, this.options.udpHost, e => {
            if (e) {
                this.fail(`NMEA 0183 over UDP to ${this.options.udpHost}: ${e.message}`);
            }
        });
    }

    private fail(error: string): void {
        if (error !== this.error) {
            this.error = error;
            this.adapter.log.warn(error);
            void this.adapter.setState('nmea0183.error', error, true);
        }
    }

    private async writeStates(): Promise<void> {
        if (this.clients.size !== this.writtenClients) {
            this.writtenClients = this.clients.size;
            await this.adapter.setState('nmea0183.clients', this.clients.size, true);
        }
    }
}
