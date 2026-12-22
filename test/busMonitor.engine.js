const assert = require('node:assert/strict');
const { BusMonitor } = require('../build/lib/busMonitor');

const settle = () => new Promise(resolve => setImmediate(resolve));

/** An adapter with timers that run only when the test moves the time */
function fakeAdapter() {
    const timers = new Map();
    let last = 0;
    const adapter = {
        time: 1000,
        connection: [],
        warnings: [],
        timers,
        log: { warn: text => adapter.warnings.push(text) },
        setInterval: (cb, ms) => {
            timers.set(++last, { cb, ms, next: adapter.time + ms });
            return last;
        },
        clearInterval: id => timers.delete(id),
        setState: async (id, val, ack) => {
            assert.equal(id, 'info.connection');
            assert.equal(ack, true);
            // the database answers later
            await settle();
            adapter.connection.push(val);
        },
        /** Lets the time pass; `each` runs every 100 ms, e.g. a message that arrives */
        run: async (ms, each) => {
            for (const end = adapter.time + ms; adapter.time < end; ) {
                adapter.time += 100;
                each?.();
                for (const timer of [...timers.values()]) {
                    if (timer.next <= adapter.time) {
                        timer.next += timer.ms;
                        timer.cb();
                    }
                }
                await settle();
            }
        },
    };
    return adapter;
}

function start(send) {
    const adapter = fakeAdapter();
    const sent = [];
    const bus = new BusMonitor(adapter, send === null ? null : send || (async () => sent.push(adapter.time)), () => adapter.time);
    return { adapter, bus, sent };
}

describe('Bus monitor', () => {
    it('sends the own values only once, also if the first packet of the gateway has many messages', async () => {
        const { adapter, bus, sent } = start();
        for (let i = 0; i < 24; i++) {
            bus.onMessage();
        }
        await settle();
        assert.equal(adapter.timers.size, 2, 'one to check, one to send');
        assert.deepEqual(adapter.connection, [true]);
        await adapter.run(60_000, () => bus.onMessage());
        assert.equal(sent.length, 30, 'every 2 seconds, as NMEA 2000 says');
        assert.deepEqual(adapter.connection, [true]);
    });

    it('sends nothing any more if the gateway is silent, and starts again only once', async () => {
        const { adapter, bus, sent } = start();
        for (let round = 0; round < 5; round++) {
            for (let i = 0; i < 24; i++) {
                bus.onMessage();
            }
            await adapter.run(20_000);
            assert.equal(bus.isAlive, false);
            assert.equal(adapter.timers.size, 0);
            const before = sent.length;
            await adapter.run(60_000);
            assert.equal(sent.length, before);
        }
        assert.deepEqual(adapter.connection, Array(5).fill([true, false]).flat());
    });

    it('starts nothing any more if messages arrive while the adapter stops', async () => {
        const { adapter, bus, sent } = start();
        bus.onMessage();
        bus.stop();
        bus.onMessage();
        await adapter.run(10_000, () => bus.onMessage());
        assert.equal(adapter.timers.size, 0);
        assert.equal(bus.isAlive, false);
        assert.deepEqual(sent, []);
    });

    it('does not send again before the last time is ready, and survives an error', async () => {
        let calls = 0;
        let finish;
        const { adapter, bus } = start(() => {
            calls++;
            return new Promise((_resolve, reject) => (finish = () => reject(new Error('no such state'))));
        });
        bus.onMessage();
        await adapter.run(9000, () => bus.onMessage());
        assert.equal(calls, 1);
        finish();
        await settle();
        assert.deepEqual(adapter.warnings, ['Cannot send the own values: no such state']);
        await adapter.run(2000, () => bus.onMessage());
        assert.equal(calls, 2);
    });

    it('only checks the connection if there is nothing to send', async () => {
        const { adapter, bus } = start(null);
        bus.onMessage();
        assert.deepEqual(
            [...adapter.timers.values()].map(timer => timer.ms),
            [5000],
        );
    });
});
