const assert = require('node:assert/strict');
const net = require('node:net');
const Fusion = require('../build/lib/fusion').default;
const SeaTalkAutoPilot = require('../build/lib/seaTalkAutoPilot').default;
const NavicoAutoPilot = require('../build/lib/navicoAutopilot').default;
const YDWG = require('../build/lib/ydwg').default;
const { AnchorAlarm } = require('../build/lib/anchorAlarm');

const NAMESPACE = 'nmea.0';

/** An adapter that remembers the written states and the logged warnings */
function fakeAdapter() {
    const adapter = {
        namespace: NAMESPACE,
        written: [],
        warnings: [],
        log: {
            debug: () => {},
            info: () => {},
            warn: text => adapter.warnings.push(text),
            error: text => adapter.warnings.push(text),
        },
        setState: async (id, val, ack) => {
            adapter.written.push({
                id: id.startsWith(`${NAMESPACE}.`) ? id.substring(NAMESPACE.length + 1) : id,
                val,
                ack,
            });
        },
        setObjectNotExists: () => {},
        setObjectNotExistsAsync: async () => {},
        extendObjectAsync: async () => {},
        subscribeStates: () => {},
        unsubscribeStates: () => {},
        subscribeStatesAsync: async () => {},
        subscribeForeignStatesAsync: async () => {},
        getStateAsync: async () => null,
        /** IDs of the objects that exist */
        objects: [],
        getObjectAsync: async id => (adapter.objects.includes(id) ? { _id: id } : null),
        setInterval: () => 1,
        clearInterval: () => {},
        setTimeout: (callback, ms) => setTimeout(callback, ms),
        clearTimeout: timer => clearTimeout(timer),
        /** The written values of a state as [val, ack] */
        writes: id => adapter.written.filter(w => w.id === id).map(w => [w.val, w.ack]),
    };
    return adapter;
}

/** A driver that remembers the sent frames */
function fakeDriver() {
    const driver = { frames: [], alive: true, write: data => driver.frames.push(data), isAlive: () => driver.alive };
    return driver;
}

/** Let the confirmations without await reach the adapter */
const settle = () => new Promise(resolve => setImmediate(resolve));

/** A status of the stereo (PGN 130820) as canboatjs decodes it */
const status = (messageId, fields) => ({ pgn: 130820, src: 12, fields: { messageId, ...fields } });

const command = (id, val, ack = false) => [
    `${NAMESPACE}.${id}`,
    { val, ack, ts: Date.now(), lc: Date.now(), from: 'system.adapter.web.0' },
];

describe('Fusion media player confirms the commands', () => {
    let adapter;
    let driver;
    let fusion;

    beforeEach(async () => {
        adapter = fakeAdapter();
        driver = fakeDriver();
        fusion = new Fusion(adapter, {}, driver, 12);
        await fusion.onPGN(status('Power', { state: 'On' }));
        adapter.written = [];
    });

    it('confirms a button right after sending it', async () => {
        await fusion.onStateChange(...command('mediaPlayer.next', true));
        assert.equal(driver.frames.length, 1);
        assert.deepEqual(adapter.writes('mediaPlayer.next'), [[true, true]]);
    });

    it('ignores the confirmation itself (ack=true)', async () => {
        await fusion.onStateChange(...command('mediaPlayer.play', true, true));
        await fusion.onStateChange(...command('mediaPlayer.volume', 50, true));
        assert.equal(driver.frames.length, 0);
        assert.deepEqual(adapter.written, []);
    });

    it('confirms the volume with the value the stereo reports', async () => {
        await fusion.onStateChange(...command('mediaPlayer.volume', 79));
        assert.equal(driver.frames.length, 1);
        assert.deepEqual(adapter.writes('mediaPlayer.volume'), [], 'not before the stereo reports it');
        await fusion.onPGN(status('Volume', { zone1: 19, zone2: 0 }));
        assert.deepEqual(adapter.writes('mediaPlayer.volume'), [[79, true]]);
        assert.deepEqual(adapter.writes('mediaPlayer.zones.zone1'), [[79, true]]);
    });

    it('confirms mute and play state even if the report does not change', async () => {
        await fusion.onPGN(status('Mute', { mute: 'Mute Off' }));
        await fusion.onPGN(status('Track Info', { sourceId: 6, flags: 'Playing' }));
        adapter.written = [];

        await fusion.onStateChange(...command('mediaPlayer.mute', false));
        await fusion.onStateChange(...command('mediaPlayer.state', 2));
        await fusion.onPGN(status('Mute', { mute: 'Mute Off' }));
        await fusion.onPGN(status('Track Info', { sourceId: 6, flags: 'Playing' }));
        assert.deepEqual(adapter.writes('mediaPlayer.mute'), [[false, true]]);
        assert.deepEqual(adapter.writes('mediaPlayer.state'), [[2, true]]);
    });

    it('does not confirm commands to a switched-off stereo, but power on', async () => {
        await fusion.onPGN(status('Power', { state: 'Off' }));
        adapter.written = [];

        await fusion.onStateChange(...command('mediaPlayer.play', true));
        await fusion.onStateChange(...command('mediaPlayer.volume', 79));
        assert.deepEqual(adapter.writes('mediaPlayer.play'), []);
        assert.equal(adapter.warnings.length, 2);
        assert.match(adapter.warnings[0], /switched off/);

        adapter.warnings = [];
        await fusion.onStateChange(...command('mediaPlayer.power', true));
        assert.deepEqual(adapter.warnings, []);
        await fusion.onPGN(status('Power', { state: 'On' }));
        assert.deepEqual(adapter.writes('mediaPlayer.power'), [[true, true]]);
    });

    it('does not confirm a button while the stereo is not reachable', async () => {
        const unseen = new Fusion(adapter, {}, driver, 12);
        await unseen.onStateChange(...command('mediaPlayer.pause', true));
        assert.deepEqual(adapter.writes('mediaPlayer.pause'), []);
        assert.match(adapter.warnings[0], /not reachable/);
    });

    it('does not confirm an invalid value', async () => {
        await fusion.onStateChange(...command('mediaPlayer.volume', 'loud'));
        assert.equal(driver.frames.length, 0);
        assert.match(adapter.warnings[0], /invalid volume/);
    });
});

describe('SeaTalk autopilot confirms the commands', () => {
    let adapter;
    let driver;
    let values;
    let pilot;

    beforeEach(() => {
        adapter = fakeAdapter();
        driver = fakeDriver();
        values = {};
        pilot = new SeaTalkAutoPilot(adapter, {}, driver, values, 204);
    });

    it('confirms the mode when the pilot reports the same mode', async () => {
        pilot.onStateChange(...command('autoPilot.state', 1));
        assert.equal(driver.frames.length, 1);
        assert.deepEqual(adapter.writes('autoPilot.state'), []);
        pilot.onStateChange(...command('seatalkPilotMode.pilotMode', 'Auto, compass commanded', true));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.state'), [[1, true]]);
        // later reports of the unchanged mode are not written again
        pilot.onStateChange(...command('seatalkPilotMode.pilotMode', 'Auto, compass commanded', true));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.state'), [[1, true]]);
    });

    it('confirms the heading buttons after sending, but not without a known heading', async () => {
        pilot.onStateChange(...command('autoPilot.headingPlus10', true));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.headingPlus10'), []);
        assert.equal(driver.frames.length, 0);

        pilot.onStateChange(...command('seatalkPilotLockedHeading.targetHeadingMagneticTrue', 100, true));
        pilot.onStateChange(...command('autoPilot.headingPlus10', true));
        await settle();
        assert.equal(driver.frames.length, 1);
        assert.deepEqual(adapter.writes('autoPilot.headingPlus10'), [[true, true]]);
    });

    it('shows the true heading after a heading button, the pilot gets the magnetic one', async () => {
        values['magneticVariation.variation'] = { val: 5, ts: Date.now() };
        pilot.onStateChange(...command('seatalkPilotLockedHeading.targetHeadingMagneticTrue', 2, true));
        adapter.written = [];
        pilot.onStateChange(...command('autoPilot.headingPlus1', true));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.heading'), [[3, true]]);
        // 358° magnetic, 0.0001 rad, low byte first: 62483 = 0xF413
        assert.match(driver.frames[0], /,06,13,f4$/);

        // the report of the pilot is the same course: nothing jumps, and the next step counts from there
        pilot.onStateChange(...command('seatalkPilotLockedHeading.targetHeadingMagneticTrue', 3, true));
        pilot.onStateChange(...command('autoPilot.headingMinus10', true));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.heading'), [
            [3, true],
            [353, true],
        ]);
    });

    it('confirms the wind angle change once it was sent', async () => {
        pilot.onStateChange(...command('seatalkPilotMode.pilotMode', 'Wind', true));
        pilot.onStateChange(...command('autoPilot.windAngleChange', -10));
        await settle();
        assert.deepEqual(adapter.writes('autoPilot.windAngleChange'), [], 'no wind datum known yet');

        values['seatalkPilotWindDatum.windDatum'] = { val: 1.6, ts: Date.now() };
        pilot.onStateChange(...command('autoPilot.windAngleChange', -10));
        await settle();
        assert.equal(driver.frames.length, 1);
        assert.deepEqual(adapter.writes('autoPilot.windAngleChange'), [[-10, true]]);
    });
});

describe('Autopilot without a connection to the bus', () => {
    for (const [name, Pilot] of [
        ['SeaTalk', SeaTalkAutoPilot],
        ['Navico', NavicoAutoPilot],
    ]) {
        it(`${name}: drops the commands instead of sending them later`, async () => {
            const adapter = fakeAdapter();
            const driver = fakeDriver();
            const pilot = new Pilot(adapter, {}, driver, {}, 204);
            pilot.onStateChange(...command('seatalkPilotLockedHeading.targetHeadingMagneticTrue', 100, true));
            pilot.onStateChange(...command('autoPilot.state', 0, true));
            await settle();
            adapter.written = [];
            adapter.warnings = [];

            driver.alive = false;
            pilot.onStateChange(...command('autoPilot.state', 1));
            pilot.onStateChange(...command('autoPilot.headingPlus10', true));
            await settle();
            assert.deepEqual(driver.frames, []);
            assert.equal(adapter.warnings.length, 2);
            assert.match(adapter.warnings[0], /no connection/);
            // the state shows the mode of the pilot, not the wish
            assert.deepEqual(adapter.written, [{ id: 'autoPilot.state', val: 0, ack: true }]);

            driver.alive = true;
            pilot.onStateChange(...command('autoPilot.state', 1));
            assert.equal(driver.frames.length, 1);
        });
    }

    it('the gateway is alive only while packets arrive', async () => {
        const sockets = [];
        const server = net.createServer(socket => {
            socket.on('error', () => {});
            sockets.push(socket);
        });
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const until = async check => {
            for (let i = 0; i < 200 && !check(); i++) {
                await new Promise(resolve => setTimeout(resolve, 10));
            }
            assert.ok(check(), String(check));
        };
        const packets = [];
        const settings = { ydwgIp: '127.0.0.1', ydwgPort: server.address().port, ydwgProtocol: 'tcp' };
        const driver = new YDWG(fakeAdapter(), settings, packet => packets.push(packet));
        try {
            driver.start();
            await until(() => sockets.length);
            assert.equal(driver.isAlive(), false, 'connected, but nothing arrived yet');
            sockets[0].write('16:29:27.082 R 09F8027F 00 FC FF FF 00 00 FF FF\r\n');
            await until(() => packets.length);
            assert.equal(driver.isAlive(), true);
            sockets[0].destroy();
            await until(() => !driver.isAlive());
        } finally {
            driver.stop();
            server.close();
        }
    });

    it('the gateway does not get at once what waited while it was away', async () => {
        // a free port, nobody listens there yet
        const server = net.createServer();
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const port = server.address().port;
        await new Promise(resolve => server.close(resolve));

        const adapter = fakeAdapter();
        const driver = new YDWG(adapter, { ydwgIp: '127.0.0.1', ydwgPort: port, ydwgProtocol: 'tcp' }, () => {});
        const claim = src => `2026-12-21T18:03:18.810Z,6,60928,${src},255,8,01,02,03,04,05,06,07,08`;
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        let received = '';
        try {
            for (let i = 0; i < 60; i++) {
                driver.write(claim(1));
            }
            await pause(1100);
            driver.write(claim(2));
            server.on('connection', socket => {
                socket.on('error', () => {});
                socket.on('data', chunk => (received += chunk));
            });
            await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
            driver.start();
            await pause(300);
            driver.write(claim(3));
            await pause(100);
            assert.deepEqual(adapter.warnings, []);
            assert.deepEqual(
                received
                    .trim()
                    .split('\r\n')
                    .map(line => line.split(' ')[0].toLowerCase()),
                ['18eeff02', '18eeff03'],
            );
        } finally {
            driver.stop();
            server.close();
        }
    });
});

describe('Autopilot: is it switched on?', () => {
    const PILOT = 204;
    const START = 1_700_000_000_000;
    const mode = (src = PILOT) => ({ pgn: 65379, src, fields: { pilotMode: 'Standby' } });
    const heading = { pgn: 65359, src: PILOT, fields: {} };
    const rudder = (position, src = PILOT) => ({ pgn: 127245, src, fields: { instance: 0, position } });

    const start = async (...objects) => {
        const adapter = fakeAdapter();
        adapter.objects = objects;
        const driver = fakeDriver();
        const pilot = new SeaTalkAutoPilot(adapter, {}, driver, {}, PILOT);
        await settle();
        /** The bus delivers these messages every second */
        const run = (from, to, ...messages) => {
            for (let s = from; s <= to; s++) {
                messages.forEach(message => pilot.onPGN(message, START + s * 1000));
                pilot.checkAvailable(START + s * 1000);
            }
            return adapter.writes('autoPilot.available').map(([val]) => val);
        };
        return { adapter, driver, pilot, run };
    };

    it('knows it at once if the pilot sends the angle of the rudder', async () => {
        const { run } = await start('rudder.position');
        assert.deepEqual(run(0, 0, mode(), rudder(0.1)), [true]);
        assert.deepEqual(run(1, 100, mode(), rudder(0.1)), [true]);
    });

    it('sees that the drive is switched off while the compass goes on with "Standby"', async () => {
        const { run } = await start('rudder.position');
        // after a start it waits before it says no
        assert.deepEqual(run(0, 14, mode(), rudder(undefined)), []);
        assert.deepEqual(run(15, 60, mode(), rudder(undefined)), [false]);
        assert.deepEqual(run(61, 61, mode(), rudder(-0.02)), [false, true]);
        assert.deepEqual(run(62, 90, mode(), rudder(undefined)), [false, true, false]);
    });

    it('sees that the pilot is gone', async () => {
        const { run } = await start();
        assert.deepEqual(run(0, 5, heading), [true]);
        // others still send, also a rudder of their own
        assert.deepEqual(run(6, 40, rudder(0.1, 3)), [true, false]);
    });

    it('does not miss the angle on a boat that never measured the rudder', async () => {
        const { run } = await start();
        assert.deepEqual(run(0, 60, mode(), rudder(undefined)), [true]);
    });

    it('takes the angle from a sensor of its own', async () => {
        const { run } = await start('rudder.position');
        assert.deepEqual(run(0, 60, mode(), rudder(undefined), rudder(0.1, 3)), [true]);
        // the pilot does not send the rudder at all, and the sensor failed
        const other = await start('rudder.position');
        assert.deepEqual(other.run(0, 60, mode()), [true]);
    });

    it('never hides a pilot that steers', async () => {
        const { pilot, run } = await start('rudder.position');
        run(0, 0, mode(), rudder(0.1));
        pilot.onStateChange(...command('autoPilot.state', 1, true));
        assert.deepEqual(run(1, 60, mode(), rudder(undefined)), [true]);
        pilot.onStateChange(...command('autoPilot.state', 0, true));
        assert.deepEqual(run(61, 62, mode(), rudder(undefined)), [true, false]);
    });

    it('finds the pilot with a new address', async () => {
        const { run } = await start();
        assert.deepEqual(run(0, 60, mode(77)), [true]);
    });

    it('says nothing while the bus is silent, and waits again after that', async () => {
        const { driver, run } = await start('rudder.position');
        run(0, 30, mode(), rudder(undefined));
        driver.alive = false;
        assert.deepEqual(run(31, 600), [false]);
        driver.alive = true;
        assert.deepEqual(run(601, 700, mode(), rudder(undefined)), [false]);
        driver.alive = false;
        run(701, 900);
        driver.alive = true;
        assert.deepEqual(run(901, 902, mode(), rudder(0.1)), [false, true]);
    });
});

describe('Navico autopilot confirms the commands', () => {
    it('confirms the heading buttons and the mode reported by the pilot', async () => {
        const adapter = fakeAdapter();
        const driver = fakeDriver();
        const pilot = new NavicoAutoPilot(adapter, {}, driver, {}, 4);
        pilot.onStateChange(...command('simnetDeviceStatus.status', 'Manual', true));
        await settle();
        adapter.written = [];

        pilot.onStateChange(...command('autoPilot.headingMinus1', true));
        pilot.onStateChange(...command('autoPilot.state', 0));
        pilot.onStateChange(...command('simnetDeviceStatus.status', 'Manual', true));
        await settle();
        assert.equal(driver.frames.length, 2);
        assert.deepEqual(adapter.writes('autoPilot.headingMinus1'), [[true, true]]);
        assert.deepEqual(adapter.writes('autoPilot.state'), [[0, true]]);
    });
});

describe('Anchor alarm confirms the settings', () => {
    it('confirms the anchor position once and does not loop on its own confirmation', async () => {
        const adapter = fakeAdapter();
        const alarm = new AnchorAlarm(adapter, {}, null);
        await alarm.onStateChange(...command('anchorAlarm.anchorPosition', '54.41;10.20'));
        assert.deepEqual(adapter.writes('anchorAlarm.anchorPosition'), [['54.41;10.2', true]]);
        await alarm.onStateChange(...command('anchorAlarm.anchorPosition', '54.41;10.2', true));
        assert.deepEqual(adapter.writes('anchorAlarm.anchorPosition'), [['54.41;10.2', true]]);
    });

    it('gives the alarm after three positions outside, not for one jump, and ends it after a minute inside', async () => {
        const adapter = fakeAdapter();
        const alarm = new AnchorAlarm(adapter, {}, null);
        await alarm.onStateChange(...command('anchorAlarm.alarmRadius', 50));
        await alarm.onStateChange(...command('anchorAlarm.anchorPosition', '54.41;10.2'));
        await alarm.onStateChange(...command('anchorAlarm.isActive', true));
        // 1° of latitude is 111 km: 0.0006° about 67 m, 0.0003° about 33 m
        const at = (dLat, now) => alarm.onPosition(54.41 + dLat, 10.2, now);
        const alarms = () => adapter.writes('anchorAlarm.isAlarm').filter(([val]) => val === true).length;
        at(0.0003, 1000);
        at(0.0006, 2000);
        at(0.0003, 3000);
        await settle();
        assert.equal(alarms(), 0, 'one jump');
        at(0.0006, 4000);
        at(0.0006, 5000);
        await settle();
        assert.equal(alarms(), 0, 'two positions outside');
        at(0.0006, 6000);
        await settle();
        assert.equal(alarms(), 1);
        at(0.0003, 7000);
        at(0.0003, 50000);
        at(0.0006, 60000);
        await settle();
        assert.deepEqual(adapter.writes('anchorAlarm.isAlarm').at(-1), [true, true], 'still on, back inside too short');
        at(0.0003, 70000);
        at(0.0003, 130000);
        await settle();
        assert.deepEqual(adapter.writes('anchorAlarm.isAlarm').at(-1), [false, true], 'a minute inside');
        at(0.0006, 131000);
        at(0.0006, 132000);
        at(0.0006, 133000);
        await settle();
        assert.equal(alarms(), 2, 'out again: a new alarm');
    });

    it('does not confirm an invalid radius', async () => {
        const adapter = fakeAdapter();
        const alarm = new AnchorAlarm(adapter, {}, null);
        await alarm.onStateChange(...command('anchorAlarm.alarmRadius', -5));
        assert.deepEqual(adapter.writes('anchorAlarm.alarmRadius'), []);
        assert.match(adapter.warnings[0], /invalid alarm radius/);
    });
});
