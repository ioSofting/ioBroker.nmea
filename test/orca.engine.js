const assert = require('node:assert/strict');
const dgram = require('node:dgram');
const { WebSocketServer } = require('ws');
const { OrcaMapper, parseOrcaMessage } = require('../build/lib/orcaMapper');
const { Supplement } = require('../build/lib/supplement');
const { default: OrcaCore, findOrcaCores } = require('../build/lib/orcaCore');

/** What an Orca Core sends first: everything. The place is off Kiel */
const SENSORS = {
    'navigation.position.254.latitude': 54.43,
    'navigation.position.254.longitude': 10.19,
    'navigation.position.4.latitude': 54.4301,
    'navigation.position.4.longitude': 10.1902,
    'navigation.gnss.254.latitude': 54.43001,
    'navigation.gnss.254.longitude': 10.19001,
    'navigation.gnss.254.altitude': 3.5,
    'navigation.gnss.254.satellites': 21,
    'navigation.gnss.254.HDOP': 0.5,
    'navigation.gnss.254.PDOP': 0.9,
    'navigation.gnss.254.method': 1,
    'navigation.gnss.254.datetime': '2026-05-02T16:00:07Z',
    'navigation.cogsog.254.course': 1.2,
    'navigation.cogsog.254.speed': 3.1,
    'navigation.cogsog.254.headingReference': 0,
    'navigation.heading.254.heading': 1.1,
    'navigation.heading.254.variation': 0.08,
    'navigation.heading.254.reference': 1,
    'navigation.rot.254.rot': 0.01,
    'environment.attitude.254.roll': -0.1,
    'environment.attitude.254.pitch': 0.02,
    'environment.wind.254.0.speed': 8,
    'environment.wind.254.0.angle': 2,
    'environment.wind.254.2.speed': 10,
    'environment.wind.254.2.angle': 0.7,
    'environment.wind.254.3.speed': 8,
    'environment.wind.254.3.angle': 0.9,
    'environment.depth.35.belowTransducer': 7.4,
    'environment.depth.35.offset': 0.3,
    'environment.waterSpeed.35.speed': 2.9,
    'environment.temperature.35.0.temperature': 288.15,
    'steering.rudder.9.0.position': -0.05,
    'battery.254.0.voltage': 12.9,
    'navigation.motion.254.stationary': 0,
};

const FERRY = {
    'ais.x.257656520.position.class': 'A',
    'ais.x.257656520.position.latitude': 54.5,
    'ais.x.257656520.position.longitude': 10.3,
    'ais.x.257656520.position.COG': 3.4,
    'ais.x.257656520.position.SOG': 8.05,
    'ais.x.257656520.position.headingTrue': 8.92,
    'ais.x.257656520.position.tranceiverInfo': 0,
    'ais.x.257656520.position.name': 'TEST FERRY',
    'ais.x.257656520.position.callsign': 'TEST1',
    'ais.x.257656520.position.vesselType': 60,
    'ais.x.257656520.position.length': 150,
    'ais.x.257656520.position.beam': 25,
    'ais.x.257656520.position.draft': 5.5,
    'ais.x.257656520.position.destination': 'KIEL',
    'ais.x.257656520.position.eta': '2026-05-02T18:30:00Z',
};

const YACHT = {
    'ais.x.211000001.position.class': 'B',
    'ais.x.211000001.position.latitude': 54.44,
    'ais.x.211000001.position.longitude': 10.2,
    'ais.x.211000001.position.COG': 0.3,
    'ais.x.211000001.position.SOG': 2,
    'ais.x.211000001.position.name': 'TEST YACHT',
    'ais.x.211000001.position.vesselType': 36,
};

const full = values => ({ event_type: 'full', values });
const delta = (values, ages) => ({ event_type: 'delta', values, values_age: ages });
const ages = (values, age) => Object.fromEntries(Object.keys(values).map(key => [key, age]));
/** The fields of the only message with this number */
const fieldsOf = (messages, pgn) => {
    const found = messages.filter(message => message.pgn === pgn);
    assert.equal(found.length, 1, `${found.length} messages ${pgn}`);
    return found[0].fields;
};

describe('Orca Core: values', () => {
    it('reads messages with texts that are no valid JSON', () => {
        const read = parseOrcaMessage(String.raw`{"values":{"a":"IBIZA\FORMENTERA","b":"5\"","c":"\u00e4\\"}}`);
        // "\F" is no escape sequence, the others stay what they are
        assert.deepEqual(read.values, { a: 'IBIZA\\FORMENTERA', b: '5"', c: 'ä\\' });
        assert.throws(() => parseOrcaMessage('{"values":'));
        assert.deepEqual(parseOrcaMessage('null'), {});
    });

    it('turns the values into the messages of the bus', () => {
        const messages = new OrcaMapper().apply(full(SENSORS), 1000);
        assert.deepEqual(fieldsOf(messages, 129025), { latitude: 54.43, longitude: 10.19 });
        assert.deepEqual(fieldsOf(messages, 129029), {
            date: '2026.05.02',
            time: '16:00:07',
            latitude: 54.43,
            longitude: 10.19,
            altitude: 3.5,
            method: 'GNSS fix',
            numberOfSvs: 21,
            hdop: 0.5,
            pdop: 0.9,
        });
        assert.deepEqual(fieldsOf(messages, 129026), { cogReference: 'True', cog: 1.2, sog: 3.1 });
        assert.deepEqual(fieldsOf(messages, 127250), { reference: 'Magnetic', heading: 1.1, variation: 0.08 });
        assert.deepEqual(fieldsOf(messages, 127258), { variation: 0.08 });
        assert.deepEqual(fieldsOf(messages, 127251), { rate: 0.01 });
        assert.deepEqual(fieldsOf(messages, 127257), { pitch: 0.02, roll: -0.1 });
        assert.deepEqual(fieldsOf(messages, 130306), { windSpeed: 10, windAngle: 0.7, reference: 'Apparent' });
        assert.deepEqual(fieldsOf(messages, 128267), { depth: 7.4, offset: 0.3 });
        assert.deepEqual(fieldsOf(messages, 128259), { speedWaterReferenced: 2.9 });
        assert.deepEqual(fieldsOf(messages, 130312), {
            instance: 0,
            source: 'Sea Temperature',
            actualTemperature: 288.15,
        });
        assert.deepEqual(fieldsOf(messages, 127245), { instance: 0, position: -0.05 });
        assert.deepEqual(fieldsOf(messages, 127508), { instance: 0, voltage: 12.9 });
        assert.equal(messages.length, 13);
    });

    it('sends again only what is new, also if the value stays the same', () => {
        const mapper = new OrcaMapper();
        mapper.apply(full(SENSORS), 0);
        const pgns = message => mapper.apply(...message).map(({ pgn }) => pgn);
        assert.deepEqual(pgns([delta({ 'navigation.cogsog.254.speed': 3.2 }, {}), 500]), [129026]);
        // the depth did not change, but the echo sounder measured again; the rudder is still the old value
        assert.deepEqual(
            pgns([
                delta({}, { 'environment.depth.35.belowTransducer': 100, 'steering.rudder.9.0.position': 1050 }),
                1000,
            ]),
            [128267],
        );
        assert.deepEqual(pgns([delta({}, { 'environment.depth.35.belowTransducer': 600 }), 1500]), []);
    });

    it('does not take the last values of a sensor that is gone', () => {
        const mapper = new OrcaMapper();
        const depth = { 'environment.depth.35.belowTransducer': 7.4 };
        assert.deepEqual(mapper.apply({ ...full(depth), values_age: ages(depth, 3_600_000) }, 0), []);
        assert.equal(mapper.apply(delta({}, ages(depth, 0)), 1000).length, 1);
    });

    it('takes the position of one receiver, and another one if it is gone', () => {
        const mapper = new OrcaMapper();
        const core = lat => ({ 'navigation.position.254.latitude': lat, 'navigation.position.254.longitude': 10.19 });
        const other = lat => ({ 'navigation.position.4.latitude': lat, 'navigation.position.4.longitude': 10.2 });
        const lats = (values, now) => mapper.apply(delta(values), now).map(({ fields }) => fields.latitude);
        assert.deepEqual(lats({ ...other(54.5), ...core(54.43) }, 0), [54.43]);
        assert.deepEqual(lats(other(54.51), 1000), []);
        assert.deepEqual(lats(other(54.52), 11_000), [54.52], 'the Core is silent for more than 10 s');
        assert.deepEqual(lats(core(54.44), 12_000), [54.44]);
        assert.deepEqual(lats(other(54.53), 13_000), []);
    });

    it('gives no position without satellites', () => {
        const mapper = new OrcaMapper();
        const messages = mapper.apply(full({ ...SENSORS, 'navigation.gnss.254.method': 0 }), 0);
        assert.equal(messages.filter(({ pgn }) => pgn === 129025).length, 0);
        assert.equal('latitude' in fieldsOf(messages, 129029), false);
        const zero = { 'navigation.position.254.latitude': 0, 'navigation.position.254.longitude': 0 };
        assert.deepEqual(new OrcaMapper().apply(full(zero), 0), []);
    });

    it('prefers a battery monitor to the supply voltage of the Core', () => {
        const messages = new OrcaMapper().apply(
            full({ 'battery.254.0.voltage': 12.9, 'battery.20.0.voltage': 13.3, 'battery.20.0.current': -4 }),
            0,
        );
        assert.deepEqual(fieldsOf(messages, 127508), { instance: 0, voltage: 13.3, current: -4 });
    });

    it('takes the true wind if there is no apparent one', () => {
        const wind = { 'environment.wind.254.3.speed': 8, 'environment.wind.254.3.angle': 0.9 };
        const fields = fieldsOf(new OrcaMapper().apply(full(wind), 0), 130306);
        assert.equal(fields.reference, 'True (boat referenced)');
    });

    it('tells once what it does not use', () => {
        const unknown = [];
        const mapper = new OrcaMapper(key => unknown.push(key));
        mapper.apply(full(SENSORS), 0);
        mapper.apply(delta({ 'navigation.motion.254.stationary': 1 }), 1);
        assert.deepEqual(unknown, ['navigation.motion.254.stationary']);
    });

    it('turns the ships into AIS messages', () => {
        const messages = new OrcaMapper().apply(full({ ...FERRY, ...YACHT }), 0);
        assert.deepEqual(fieldsOf(messages, 129038), {
            userId: 257656520,
            latitude: 54.5,
            longitude: 10.3,
            aisTransceiverInformation: 'Channel A VDL reception',
            cog: 3.4,
            sog: 8.05,
        });
        assert.deepEqual(fieldsOf(messages, 129794), {
            userId: 257656520,
            aisTransceiverInformation: 'Channel A VDL reception',
            name: 'TEST FERRY',
            callsign: 'TEST1',
            typeOfShip: 'Passenger ship',
            length: 150,
            beam: 25,
            draft: 5.5,
            destination: 'KIEL',
            etaDate: '2026.05.02',
            etaTime: '18:30:00',
        });
        assert.equal(fieldsOf(messages, 129039).userId, 211000001);
        assert.deepEqual(fieldsOf(messages, 129809), { userId: 211000001, name: 'TEST YACHT' });
        assert.deepEqual(fieldsOf(messages, 129810), { userId: 211000001, typeOfShip: 'Sailing' });
        assert.equal(messages.length, 5);
    });

    it('follows a ship, and keeps its class', () => {
        const mapper = new OrcaMapper();
        mapper.apply(full(YACHT), 0);
        const messages = mapper.apply(delta({ 'ais.x.211000001.position.latitude': 54.45 }), 30_000);
        assert.deepEqual(
            messages.map(({ pgn, fields }) => [pgn, fields.latitude, fields.longitude]),
            [[129039, 54.45, 10.2]],
        );
        // not heard for more than a day: it is forgotten, and comes back as a new one
        mapper.apply(delta({}), 25 * 3_600_000);
        const back = mapper.apply(full(YACHT), 26 * 3_600_000);
        assert.equal(back.length, 3);
    });

    it('knows sea marks by their number', () => {
        const mark = Object.fromEntries(Object.entries(YACHT).map(([k, v]) => [k.replace('211000001', '992111234'), v]));
        const messages = new OrcaMapper().apply(full(mark), 0);
        assert.equal(messages.length, 1);
        assert.equal(fieldsOf(messages, 129041).atonName, 'TEST YACHT');
    });
});

describe('Orca Core beside a gateway', () => {
    function start() {
        const state = { now: 0, isAlive: true };
        const supplement = new Supplement(
            () => state.isAlive,
            () => state.now,
        );
        return { state, supplement };
    }

    it('takes only what the gateway does not deliver', () => {
        const { state, supplement } = start();
        const course = { cogReference: 'True', cog: 1.2, sog: 3.1 };
        assert.deepEqual(supplement.getMissing(129026, course), course);
        supplement.onGateway(129026, { sid: 3, cogReference: 'True', sog: 3 });
        // the gateway knows no course, the boat lies still
        assert.deepEqual(supplement.getMissing(129026, course), { cogReference: 'True', cog: 1.2 });
        supplement.onGateway(129026, { cogReference: 'True', cog: 1.1, sog: 3 });
        assert.equal(supplement.getMissing(129026, course), null);
        state.now = 10_001;
        assert.deepEqual(supplement.getMissing(129026, course), course);
    });

    it('takes no second position and no second wind', () => {
        const { supplement } = start();
        const place = { latitude: 54.43, longitude: 10.19 };
        supplement.onGateway(129029, place);
        assert.equal(supplement.getMissing(129025, place), null);
        assert.equal(supplement.getMissing(129029, { ...place, numberOfSvs: 21 }), null);
        supplement.onGateway(130306, { windSpeed: 5, windAngle: 1, reference: 'Apparent' });
        assert.equal(supplement.getMissing(130306, { windSpeed: 5, windAngle: 1, reference: 'True' }), null);
    });

    it('leaves no old position behind in states that the gateway does not have', () => {
        const { state, supplement } = start();
        const place = { latitude: 54.43, longitude: 10.19 };
        supplement.onGateway(129025, place);
        state.isAlive = false;
        assert.deepEqual(supplement.getMissing(129025, place), place);
        assert.equal(supplement.getMissing(129029, place), null);
    });

    it('knows the temperature of the water in every message, and each rudder', () => {
        const { supplement } = start();
        supplement.onGateway(130316, { instance: 3, source: 'Sea Temperature', temperature: 288 });
        const water = { instance: 0, source: 'Sea Temperature', actualTemperature: 288 };
        assert.equal(supplement.getMissing(130312, water), null);
        assert.ok(supplement.getMissing(130312, { ...water, source: 'Outside Temperature' }));
        supplement.onGateway(127245, { instance: 0, position: 0.1 });
        assert.equal(supplement.getMissing(127245, { instance: 0, position: 0.1 }), null);
        assert.ok(supplement.getMissing(127245, { instance: 1, position: 0.1 }));
    });

    it('takes the ships that the gateway does not see, and everything if the gateway fails', () => {
        const { state, supplement } = start();
        supplement.onGateway(129039, { userId: 211000001, latitude: 54.4, longitude: 10.2 });
        state.now = 60_000;
        assert.equal(supplement.getMissing(129039, { userId: 211000001 }), null);
        assert.ok(supplement.getMissing(129039, { userId: 211000002 }));
        state.isAlive = false;
        assert.ok(supplement.getMissing(129039, { userId: 211000001 }));
    });
});

/** An Orca Core that answers like the real one. `messages` are sent after the connection, by stream */
async function fakeCore(messages) {
    const server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    await new Promise(resolve => server.once('listening', resolve));
    const core = { server, port: server.address().port, urls: [], received: [], clients: new Set() };
    server.on('connection', (ws, request) => {
        core.urls.push(request.url);
        core.clients.add(ws);
        ws.on('message', message => core.received.push(message.toString()));
        for (const message of (request.url.includes('ns=ais') ? messages.ais : messages.sensors) || []) {
            ws.send(typeof message === 'string' ? message : JSON.stringify(message));
        }
    });
    core.stop = () => {
        core.clients.forEach(ws => ws.terminate());
        return new Promise(resolve => server.close(resolve));
    };
    return core;
}

/** The timers of an adapter */
const TIMERS = { setTimeout: (cb, ms) => setTimeout(cb, ms), clearTimeout: timer => clearTimeout(timer) };

function startDriver(orcaIp) {
    const log = [];
    const write = level => message => log.push(`${level}: ${message}`);
    const adapter = {
        log: { debug: write('debug'), info: write('info'), warn: write('warn'), error: write('error') },
        setTimeout: (cb, ms) => setTimeout(cb, Math.min(ms, 50)),
        clearTimeout: timer => clearTimeout(timer),
        setInterval: (cb, ms) => setInterval(cb, ms),
        clearInterval: timer => clearInterval(timer),
    };
    const data = [];
    const connection = [];
    const driver = new OrcaCore(
        adapter,
        { orcaIp },
        message => data.push(message),
        isConnected => connection.push(isConnected),
    );
    driver.start();
    return { driver, data, connection, log };
}

async function waitFor(check, what) {
    for (let i = 0; i < 300; i++) {
        if (check()) {
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.fail(`Timeout: ${what}`);
}

describe('Orca Core: connection', () => {
    it('reads both streams and sends nothing to the Core', async () => {
        const core = await fakeCore({ sensors: [full(SENSORS)], ais: [full(FERRY)] });
        const { driver, data, connection, log } = startDriver(`127.0.0.1:${core.port}`);
        try {
            await waitFor(() => data.some(({ pgn }) => pgn === 129794) && data.length === 15, 'the messages');
            assert.deepEqual(connection, [false, true]);
            assert.equal(driver.isAlive(), true);
            const position = data.find(({ pgn }) => pgn === 129025);
            assert.equal(position.src, 254);
            assert.deepEqual(position.fields, { latitude: 54.43, longitude: 10.19 });
            assert.deepEqual(core.urls.sort(), [
                '/v1/sensors/delta?interval=500&ns=%5E(%3F!.*(ais))&enableUnknownSources',
                '/v1/sensors/delta?interval=5000&ns=ais&enableUnknownSources',
            ]);
            driver.write({ pgn: 127245 });
            driver.write({ pgn: 127245 });
            await new Promise(resolve => setTimeout(resolve, 50));
            assert.deepEqual(core.received, []);
            assert.equal(log.filter(line => line.includes('only read')).length, 1);
        } finally {
            driver.stop();
            await core.stop();
        }
        assert.deepEqual(connection, [false, true, false]);
        assert.equal(driver.isAlive(), false);
    });

    it('goes on after a message that it cannot read', async () => {
        const core = await fakeCore({ sensors: ['{"values":', '[]', full(SENSORS)] });
        const { driver, data, log } = startDriver(`127.0.0.1:${core.port}`);
        try {
            await waitFor(() => data.length === 13, 'the messages');
            assert.equal(log.filter(line => line.startsWith('warn')).length, 1);
        } finally {
            driver.stop();
            await core.stop();
        }
    });

    it('connects again if the connection breaks, and warns once', async () => {
        const core = await fakeCore({ sensors: [full(SENSORS)] });
        const { driver, data, connection, log } = startDriver(`127.0.0.1:${core.port}`);
        try {
            for (let round = 1; round <= 3; round++) {
                await waitFor(() => data.length === 13 * round, `round ${round}`);
                core.clients.forEach(ws => ws.terminate());
                core.clients.clear();
                await waitFor(() => connection.length === 2 * round + 1, `the end of round ${round}`);
            }
            assert.deepEqual(connection, [false, true, false, true, false, true, false]);
        } finally {
            driver.stop();
            await core.stop();
        }
        const before = log.length;
        await new Promise(resolve => setTimeout(resolve, 150));
        assert.equal(log.length, before, 'nothing goes on after the end');
    });

    it('warns once if the Core is not there', async () => {
        const core = await fakeCore({});
        await core.stop();
        const { driver, log } = startDriver(`127.0.0.1:${core.port}`);
        try {
            await waitFor(() => log.filter(line => line.includes('ECONNREFUSED')).length > 4, 'several tries');
            assert.equal(log.filter(line => line.startsWith('warn')).length, 1);
        } finally {
            driver.stop();
        }
    });

    it('does not try nonsense in the settings again and again', async () => {
        const { driver, log } = startDriver('not a host');
        await new Promise(resolve => setTimeout(resolve, 150));
        driver.stop();
        assert.equal(log.filter(line => line.startsWith('error')).length, 1, log.join('\n'));
    });

    it('finds the Core in the network by its name', async () => {
        const server = dgram.createSocket('udp4');
        await new Promise(resolve => server.bind(0, '127.0.0.1', resolve));
        const questions = [];
        server.on('message', (question, sender) => {
            questions.push(question);
            const answer = name => Buffer.concat([question, Buffer.from([name.length]), Buffer.from(name)]);
            server.send(answer('printer'), sender.port, sender.address);
            server.send(answer('orca-1a2b3c ORCA'), sender.port, sender.address);
        });
        const target = { address: '127.0.0.1', port: server.address().port };
        try {
            const started = Date.now();
            assert.deepEqual(await findOrcaCores(TIMERS, { target, isFirstEnough: true }), [
                { name: 'orca-1a2b3c ORCA', ip: '127.0.0.1' },
            ]);
            assert.ok(Date.now() - started < 1000);
            assert.ok(questions[0].includes(Buffer.from('\x05_http\x04_tcp\x05local\0')));
            server.removeAllListeners('message');
            assert.deepEqual(await findOrcaCores(TIMERS, { target, timeout: 100 }), []);
        } finally {
            server.close();
        }
    });
});
