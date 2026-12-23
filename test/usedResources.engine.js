const assert = require('node:assert/strict');
const { warnIfUsedByOthers, findOtherUsers, registerUsedResource } = require('../build/lib/usedResources');
const YDWG = require('../build/lib/ydwg').default;
const NGT1 = require('../build/lib/ngt1').default;

/**
 * An adapter on a js-controller with the registry of used resources
 *
 * @param {{ feature?: boolean, conflicts?: object[], fail?: boolean }} [options]
 */
function fakeAdapter(options = {}) {
    const { feature = true, conflicts = [], fail = false } = options;
    const calls = { check: [], register: [], warn: [], debug: [] };
    return {
        namespace: 'nmea.0',
        calls,
        log: {
            warn: text => calls.warn.push(text),
            debug: text => calls.debug.push(text),
            info: () => {},
            error: () => {},
        },
        supportsFeature: name => feature && name === 'CONTROLLER_USED_RESOURCES',
        async checkUsedResource(type, data) {
            calls.check.push({ type, data });
            if (fail) {
                throw new Error('no answer from the host');
            }
            return conflicts;
        },
        async registerUsedResource(type, data) {
            calls.register.push({ type, data });
        },
    };
}

const SIGNALK = { type: 'tcpPort', data: { port: 3000 }, label: 'Port 3000 of the SignalK server' };

describe('Used resources', () => {
    it('warns before the start if another instance holds the port', async () => {
        const adapter = fakeAdapter({
            conflicts: [
                { type: 'tcpPort', data: { port: 3000 }, instance: 'influxdb.0', ts: 1, isBlocked: true },
                {
                    type: 'tcpPort',
                    data: { port: 3000, bind: '127.0.0.1' },
                    instance: 'influxdb.0',
                    ts: 2,
                    isBlocked: true,
                },
            ],
        });
        assert.deepEqual(await warnIfUsedByOthers(adapter, SIGNALK), ['influxdb.0']);
        assert.deepEqual(adapter.calls.check, [{ type: 'tcpPort', data: { port: 3000 } }]);
        assert.equal(adapter.calls.warn.length, 1);
        assert.match(adapter.calls.warn[0], /^Port 3000 of the SignalK server is already used by influxdb\.0\. /);
        assert.match(adapter.calls.warn[0], /settings of nmea\.0 or of influxdb\.0$/);
    });

    it('does not count this instance and instances that do not hold it anymore', async () => {
        const adapter = fakeAdapter({
            conflicts: [
                { type: 'tcpPort', data: { port: 3000 }, instance: 'nmea.0', ts: 1, isBlocked: true },
                { type: 'tcpPort', data: { port: 3000 }, instance: 'web.0', ts: 2, isBlocked: false },
            ],
        });
        assert.deepEqual(await warnIfUsedByOthers(adapter, SIGNALK), []);
        assert.equal(adapter.calls.warn.length, 0);
    });

    it('asks nothing on a js-controller without the registry', async () => {
        const old = fakeAdapter({ feature: false });
        assert.deepEqual(await findOtherUsers(old, SIGNALK), []);
        assert.equal(old.calls.check.length, 0);
        assert.equal(await registerUsedResource(old, 'tcpPort', { port: 3000 }), false);
        assert.equal(old.calls.register.length, 0);

        const oldCore = fakeAdapter();
        delete oldCore.checkUsedResource;
        assert.deepEqual(await findOtherUsers(oldCore, SIGNALK), []);
    });

    it('starts without a warning if js-controller does not answer', async () => {
        const adapter = fakeAdapter({ fail: true });
        assert.deepEqual(await warnIfUsedByOthers(adapter, SIGNALK), []);
        assert.equal(adapter.calls.warn.length, 0);
        assert.equal(adapter.calls.debug.length, 1);
    });

    it('checks nothing for a driver without a port of its own', async () => {
        const adapter = fakeAdapter();
        assert.deepEqual(await warnIfUsedByOthers(adapter, null), []);
        assert.equal(adapter.calls.check.length, 0);
    });

    it('the drivers name the port they open', () => {
        const adapter = fakeAdapter();
        const onData = () => {};
        const udp = new YDWG(adapter, { ydwgIp: '192.0.2.1', ydwgPort: '1457', ydwgProtocol: 'udp' }, onData);
        assert.deepEqual(udp.usedResource(), {
            type: 'udpPort',
            data: { port: 1457, bind: '0.0.0.0' },
            label: 'UDP port 1457 of the YDEN',
        });
        const tcp = new YDWG(adapter, { ydwgIp: '192.0.2.1', ydwgPort: '1457', ydwgProtocol: 'tcp' }, onData);
        assert.equal(tcp.usedResource(), null);
        const serial = new NGT1(adapter, { serialPort: '/dev/ttyUSB0' }, onData);
        assert.deepEqual(serial.usedResource(), {
            type: 'serialPort',
            data: { port: '/dev/ttyUSB0' },
            label: 'Serial port /dev/ttyUSB0 of the NGT-1',
        });
    });
});
