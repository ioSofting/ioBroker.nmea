import EventEmitter from 'node:events';

import type { NmeaConfig, WritePgnData } from '../types';
import type { PGN } from '@canboat/ts-pgns';
import type { UsedResource } from './usedResources';

interface ExtendedEmitter extends EventEmitter {
    setProviderStatus: (id: string, msg: string) => void;
    setProviderError: (id: string, msg: string) => void;
}

/** Without a packet for this time the bus is not reachable: every device sends several times a second */
const ALIVE_MS = 5_000;

export abstract class GenericDriver {
    protected readonly adapter: ioBroker.Adapter;

    protected readonly onData: (event: PGN) => void;

    protected readonly app: ExtendedEmitter;

    /** When the last packet arrived, in the time of the process: the clock of the system can jump (GPS time) */
    private lastPacket: number | null = null;

    protected constructor(adapter: ioBroker.Adapter, settings: NmeaConfig, onData: (event: PGN) => void) {
        this.adapter = adapter;
        this.onData = event => {
            this.lastPacket = performance.now();
            onData(event);
        };
        this.app = new EventEmitter() as ExtendedEmitter;
    }

    /** Packets arrive, so what is written now reaches the bus now */
    isAlive(): boolean {
        return this.lastPacket !== null && performance.now() - this.lastPacket < ALIVE_MS;
    }

    /** The port that only this instance can use, if the driver has one: it is checked before the start */
    usedResource(): UsedResource | null {
        return null;
    }

    abstract start(): void;

    abstract write(data: string | WritePgnData): void;

    abstract stop(): void;
}
