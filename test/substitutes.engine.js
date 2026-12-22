const assert = require('node:assert/strict');
const {
    convertSource,
    SIGNAL_IDS,
    speedUnit,
    SUBSTITUTE_NAMES,
    SUBSTITUTE_STATES,
    Substitutes,
} = require('../build/lib/substitutes');
const { computeApparentFromTrue, computeTrueFromApparent, normDeg, signedDeg } = require('../build/lib/wind');
const { healthFindings, readHealthInput } = require('../build/lib/health');
const { collectStateUsages } = require('../build/lib/stateUsages');

const NS = 'nmea.0';
const START = 1_700_000_000_000;
const MIN = 60_000;

const near = (a, b, tolerance = 0.05) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b} ± ${tolerance}`);

/** The boat under way: every sensor works */
const SENSORS = {
    'vesselHeading.headingTrue': 90,
    'cogSogRapidUpdate.cogTrue': 95,
    'cogSogRapidUpdate.sog': 6,
    'speed.speedWaterReferenced': 5.5,
    'waterDepth.offset': 0.5,
    'waterDepth.waterDepthTrue': 12,
    'windData.windSpeedTrue': 15,
    'windData.windDirectionTrue': 45,
    'windData.windAngleTrue': -45,
    'windData.windSpeedApparent': 18,
    'windData.windAngleApparent': -34,
    'gnssPositionData.position': '54.35;10.14',
};

const SOURCES = {
    substitute: [
        { type: 'windSpeed', oid: 'weather.0.windSpeed' },
        { type: 'windDirection', oid: 'weather.0.windDirection' },
        { type: 'position', oid: 'gps.0.latlon' },
        { type: 'sog', oid: 'gps.0.speed' },
        { type: 'cog', oid: 'gps.0.course' },
    ],
};

function deliver(substitutes, now, values = SENSORS) {
    for (const [id, val] of Object.entries(values)) {
        substitutes.onBus(id, val, now);
    }
}

function feedSources(substitutes, now) {
    const set = (oid, unit, val) => {
        substitutes.setSource(oid, unit);
        substitutes.onSource(oid, { val, ts: now, q: 0 });
    };
    set('weather.0.windSpeed', 'km/h', 30.9);
    set('weather.0.windDirection', '°', 148);
    set('gps.0.latlon', '', '54.3501;10.1401');
    set('gps.0.speed', 'kn', 5.8);
    set('gps.0.course', '°', 93);
}

const without = (...ids) => Object.fromEntries(Object.entries(SENSORS).filter(([id]) => !ids.includes(id)));
const WIND = Object.keys(SENSORS).filter(id => id.startsWith('windData.'));
const sources = result => Object.fromEntries(result.failed.map(({ type, source }) => [type, source]));

describe('Substitute values', () => {
    it('has nothing to do while the sensors deliver', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        // the bus gets its time after the start
        assert.equal(substitutes.resolve(START + 9000).failed.length, 0);
        deliver(substitutes, START + 9500);
        const result = substitutes.resolve(START + 15_000);
        assert.deepEqual([...result.states], []);
        assert.deepEqual(result.failed, []);
        assert.equal(result.position, null);
    });

    it('replaces a failed wind sensor by the weather service', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        deliver(substitutes, START);
        const now = START + 12_000;
        deliver(substitutes, now, without(...WIND));
        const { states, failed } = substitutes.resolve(now);
        // 30.9 km/h
        near(states.get('windData.windSpeedTrue'), 16.68, 0.01);
        assert.equal(states.get('windData.windSpeedAverage'), states.get('windData.windSpeedTrue'));
        assert.equal(states.get('windData.windDirectionTrue'), 148);
        // relative to the bow at 90°
        assert.equal(states.get('windData.windAngleTrue'), 58);
        // and what the crew feels: calculated back it is the true wind again
        const back = computeTrueFromApparent(
            states.get('windData.windAngleApparent'),
            states.get('windData.windSpeedApparent'),
            5.5,
            90,
            90,
        );
        near(back.tws, 16.68);
        near(back.twd, 148, 0.2);
        // the other sensors are left alone
        assert.ok([...states.keys()].every(id => id.startsWith('windData.')));
        assert.deepEqual(
            failed.map(({ type, source, since, seen }) => [type, source, since, seen]),
            [
                ['windSpeed', 'weather.0.windSpeed', START, true],
                ['windDirection', 'weather.0.windDirection', START, true],
            ],
        );
        // the sensor is back
        deliver(substitutes, now + 1000);
        assert.deepEqual([...substitutes.resolve(now + 1000).states], []);
    });

    describe('with a wind meter on board, which measures the apparent wind', () => {
        const ON_BOARD = {
            substitute: [
                ...SOURCES.substitute,
                { type: 'windSpeedApparent', oid: 'station.0.speed' },
                { type: 'windAngleApparent', oid: 'station.0.direction' },
            ],
        };
        const feedStation = (substitutes, now, speed = 18, angle = 326) => {
            substitutes.setSource('station.0.speed', 'kn');
            substitutes.setSource('station.0.direction', '°');
            substitutes.onSource('station.0.speed', { val: speed, ts: now });
            substitutes.onSource('station.0.direction', { val: angle, ts: now });
        };
        const failWind = (...others) => {
            const substitutes = new Substitutes(ON_BOARD, NS, START);
            feedSources(substitutes, START);
            deliver(substitutes, START);
            deliver(substitutes, START + 12_000, without(...WIND, ...others));
            return substitutes;
        };

        it('calculates the true wind from it as for the sensor of the bus', () => {
            const substitutes = failWind();
            feedStation(substitutes, START);
            const result = substitutes.resolve(START + 12_000);
            const get = id => result.states.get(`windData.${id}`);
            assert.equal(get('windSpeedApparent'), 18);
            assert.equal(get('windAngleApparent'), -34);
            assert.equal(get('windDirectionApparent'), 56);
            // through the water with 5.5 kn, the bow at 90°
            const wind = computeTrueFromApparent(-34, 18, 5.5, 90, 90);
            near(get('windSpeedTrue'), wind.tws, 0.01);
            near(get('windDirectionTrue'), wind.twd);
            near(get('windAngleTrue'), wind.twa);
            assert.equal(get('windSpeedAverage'), get('windSpeedTrue'));
            assert.equal(get('windDirectionAverage'), get('windDirectionTrue'));
            // it goes before the weather service
            assert.deepEqual(sources(result), {
                windSpeed: 'windSpeedApparent',
                windDirection: 'windAngleApparent',
                windSpeedApparent: 'station.0.speed',
                windAngleApparent: 'station.0.direction',
            });
        });

        it('does not use it while the sensor of the bus delivers', () => {
            const substitutes = new Substitutes(ON_BOARD, NS, START);
            feedSources(substitutes, START);
            feedStation(substitutes, START);
            deliver(substitutes, START + 12_000);
            const result = substitutes.resolve(START + 12_000);
            assert.deepEqual([...result.states], []);
            assert.deepEqual(result.failed, []);
        });

        it('goes back to the weather service if it is too old', () => {
            const substitutes = failWind();
            feedStation(substitutes, START - 5 * MIN);
            const result = substitutes.resolve(START + 12_000);
            near(result.states.get('windData.windSpeedTrue'), 16.68, 0.01);
            assert.equal(result.states.get('windData.windDirectionTrue'), 148);
            const back = computeTrueFromApparent(
                result.states.get('windData.windAngleApparent'),
                result.states.get('windData.windSpeedApparent'),
                5.5,
                90,
                90,
            );
            near(back.twd, 148, 0.2);
            assert.deepEqual(sources(result), {
                windSpeed: 'weather.0.windSpeed',
                windDirection: 'weather.0.windDirection',
                windSpeedApparent: 'windSpeed',
                windAngleApparent: 'windDirection',
            });
        });

        it('knows no direction over the compass without a heading', () => {
            const boat = ['vesselHeading.headingTrue', 'cogSogRapidUpdate.cogTrue', 'speed.speedWaterReferenced'];
            const substitutes = failWind(...boat, 'cogSogRapidUpdate.sog');
            // at anchor: no course, no speed
            substitutes.onSource('gps.0.course', { val: 93, ts: START - 60 * MIN });
            substitutes.onSource('gps.0.speed', { val: 0, ts: START });
            feedStation(substitutes, START, 7.58, 15);
            const get = id => substitutes.resolve(START + 12_000).states.get(`windData.${id}`);
            assert.equal(get('windSpeedTrue'), 7.58);
            assert.equal(get('windAngleTrue'), 15);
            assert.equal(get('windAngleApparent'), 15);
            assert.equal(get('windDirectionApparent'), null);
            // only the weather service knows it
            assert.equal(get('windDirectionTrue'), 148);
            substitutes.onSource('weather.0.windDirection', null);
            assert.equal(get('windDirectionTrue'), null);
            assert.equal(get('windAngleTrue'), 15);
        });

        it('leaves the true wind to the weather service if the speed of the boat is unknown', () => {
            const substitutes = failWind('speed.speedWaterReferenced', 'cogSogRapidUpdate.sog');
            substitutes.onSource('gps.0.speed', null);
            feedStation(substitutes, START);
            const { states } = substitutes.resolve(START + 12_000);
            assert.equal(states.get('windData.windSpeedApparent'), 18);
            near(states.get('windData.windSpeedTrue'), 16.68, 0.01);
            assert.equal(states.get('windData.windAngleTrue'), 58);
        });
    });

    it('goes on without the gateway, also if it never was connected', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        const { states, position, failed } = substitutes.resolve(START + 10_000);
        assert.deepEqual(position, { lat: 54.3501, lon: 10.1401 });
        assert.equal(states.get('gnssPositionData.position'), '54.3501;10.1401');
        assert.equal(states.get('gnssPositionData.latitude'), 54.3501);
        assert.equal(states.get('cogSogRapidUpdate.sog'), 5.8);
        assert.equal(states.get('cogSogRapidUpdate.cogTrue'), 93);
        near(states.get('windData.windSpeedTrue'), 16.68, 0.01);
        assert.ok(failed.every(({ seen }) => !seen));
        // this boat has no log and no compass as far as anybody knows: nothing is invented
        assert.equal(states.has('speed.speedWaterReferenced'), false);
        assert.equal(states.has('vesselHeading.headingTrue'), false);
        // it had them before the start
        substitutes.setKnown('speed.speedWaterReferenced');
        substitutes.setKnown('vesselHeading.headingTrue');
        const known = substitutes.resolve(START + 10_000);
        assert.equal(known.states.get('speed.speedWaterReferenced'), 5.8);
        assert.equal(known.states.get('vesselHeading.headingTrue'), 93);
        assert.equal(sources(known).heading, 'cog');
        // with a heading the wind at the boat is known as well
        assert.equal(known.states.get('windData.windAngleTrue'), 55);
        assert.ok(known.states.get('windData.windSpeedApparent') > 16.68);
    });

    it('takes the heading from the autopilot, then from the course over ground', () => {
        const substitutes = new Substitutes({}, NS, START);
        deliver(substitutes, START, { ...SENSORS, 'seatalkPilotHeading.headingMagneticTrue': 91 });
        const now = START + 20_000;
        const left = without('vesselHeading.headingTrue');
        deliver(substitutes, now, { ...left, 'seatalkPilotHeading.headingMagneticTrue': 91 });
        assert.equal(substitutes.resolve(now).states.get('vesselHeading.headingTrue'), 91);
        assert.deepEqual(sources(substitutes.resolve(now)), { heading: 'pilotHeading' });
        // the autopilot is silent too
        deliver(substitutes, now + 20_000, left);
        assert.equal(substitutes.resolve(now + 20_000).states.get('vesselHeading.headingTrue'), 95);
        // a boat that lies still has no course: the heading is unknown, and no old value stays
        deliver(substitutes, now + 21_000, { ...left, 'cogSogRapidUpdate.sog': 0.3 });
        const still = substitutes.resolve(now + 21_000);
        assert.equal(still.states.get('vesselHeading.headingTrue'), null);
        assert.deepEqual(sources(still), { heading: null });
    });

    it('replaces the speeds by each other, but not one substitute by the other', () => {
        const substitutes = new Substitutes({}, NS, START);
        deliver(substitutes, START);
        const now = START + 20_000;
        deliver(substitutes, now, without('speed.speedWaterReferenced'));
        assert.equal(substitutes.resolve(now).states.get('speed.speedWaterReferenced'), 6);
        // the GPS fails as well: the position stays the last known one
        deliver(substitutes, now + 20_000, { 'vesselHeading.headingTrue': 90 });
        const { states, position } = substitutes.resolve(now + 20_000);
        assert.equal(states.get('speed.speedWaterReferenced'), null);
        assert.equal(states.get('cogSogRapidUpdate.sog'), null);
        assert.equal(states.get('cogSogRapidUpdate.cogTrue'), null);
        assert.equal(position, null);
        assert.equal(states.has('gnssPositionData.position'), false);
    });

    it('uses the first source with a current value', () => {
        const settings = {
            substitute: [
                { type: 'windSpeed', oid: 'mast.0.wind', maxAge: 1 },
                { type: 'windSpeed', oid: 'weather.0.windSpeed' },
            ],
            substituteTimeout: '5',
        };
        const substitutes = new Substitutes(settings, NS, START);
        substitutes.setSource('mast.0.wind', 'm/s');
        substitutes.onSource('mast.0.wind', { val: 10, ts: START });
        feedSources(substitutes, START);
        const speed = now => substitutes.resolve(now).states.get('windData.windSpeedTrue');
        assert.equal(speed(START + 4000), undefined);
        near(speed(START + 5000), 19.44, 0.01);
        near(speed(START + 2 * MIN), 16.68, 0.01);
        assert.equal(sources(substitutes.resolve(START + 2 * MIN)).windSpeed, 'weather.0.windSpeed');
        // after two hours the weather is old as well
        assert.equal(speed(START + 119 * MIN) > 0, true);
        assert.equal(speed(START + 121 * MIN), null);
        // a source that tells itself that it is broken
        substitutes.onSource('mast.0.wind', { val: 10, ts: START + 121 * MIN, q: 0x42 });
        assert.equal(speed(START + 121 * MIN), undefined);
        // also a substitute is not used for longer than a position may be old
        const gps = new Substitutes(SOURCES, NS, START);
        feedSources(gps, START);
        assert.equal(gps.resolve(START + 6 * MIN).position, null);
    });

    it('takes the auxiliary position of the anchor alarm if there is no other', () => {
        const settings = { auxPosition: 'aux.0.position', substitute: SOURCES.substitute };
        const substitutes = new Substitutes(settings, NS, START);
        assert.deepEqual(substitutes.sourceIds.slice(-1), ['aux.0.position']);
        substitutes.setSource('aux.0.position', '');
        substitutes.onSource('aux.0.position', { val: '54.4;10.2', ts: START });
        assert.deepEqual(substitutes.resolve(START + 10_000).position, { lat: 54.4, lon: 10.2 });
        feedSources(substitutes, START);
        assert.deepEqual(substitutes.resolve(START + 10_000).position, { lat: 54.3501, lon: 10.1401 });
    });

    it('removes a substitute if the sensor delivers in another state', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        assert.equal(substitutes.resolve(START + 10_000).states.get('gnssPositionData.latitude'), 54.3501);
        // the GPS sends only the rapid update: PGN 129025
        const rapid = { 'positionRapidUpdate.position': '54.36;10.15' };
        deliver(substitutes, START + 11_000, rapid);
        assert.equal(substitutes.resolve(START + 11_000).states.has('gnssPositionData.latitude'), false);
        deliver(substitutes, START + 20_000, rapid);
        const { states } = substitutes.resolve(START + 20_000);
        for (const name of ['latitude', 'longitude', 'position']) {
            assert.equal(states.get(`gnssPositionData.${name}`), null);
        }
        assert.equal(substitutes.resolve(START + 21_000).states.has('gnssPositionData.latitude'), false);
    });

    it('keeps the last position if its substitute fails as well', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        substitutes.resolve(START + 10_000);
        const { states, position } = substitutes.resolve(START + 10 * MIN);
        assert.equal(position, null);
        assert.equal(states.has('gnssPositionData.latitude'), false);
        assert.equal(states.get('cogSogRapidUpdate.sog'), null);
    });

    it('does not touch a state that the bus has written meanwhile', () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        substitutes.resolve(START + 10_000);
        deliver(substitutes, START + 11_000, { ...SENSORS, 'gnssPositionData.latitude': 54.35 });
        deliver(substitutes, START + 21_000);
        assert.equal(substitutes.resolve(START + 21_000).states.has('gnssPositionData.latitude'), false);
    });

    it('keeps the depth below the transducer and the corrected one apart', () => {
        const settings = { substitute: [{ type: 'depth', oid: 'sonar.0.depth' }] };
        const substitutes = new Substitutes(settings, NS, START);
        substitutes.setSource('sonar.0.depth', 'ft');
        substitutes.onSource('sonar.0.depth', { val: 10, ts: START });
        deliver(substitutes, START - 1000);
        const { states } = substitutes.resolve(START + 20_000);
        near(states.get('waterDepth.waterDepthTrue'), 3.05, 0.001);
        near(states.get('waterDepth.depth'), 2.55, 0.001);
    });

    it('ignores broken settings and its own values as a source', () => {
        const settings = {
            substitute: [
                null,
                {},
                { type: 'windSpeed', oid: '' },
                { type: 'fuel', oid: 'a.0.b' },
                { type: 'windSpeed', oid: 'nmea.0.windData.windSpeedTrue' },
                { type: 'sog', oid: ' nmea.0.directionData.sog ' },
                { type: 'sog', oid: 'nmea.0.directionData.sog' },
            ],
            substituteTimeout: 'x',
        };
        const substitutes = new Substitutes(settings, NS, START);
        assert.deepEqual(substitutes.sourceIds, ['nmea.0.directionData.sog']);
        assert.deepEqual(new Substitutes({ substitute: {} }, NS, START).sourceIds, []);
        assert.deepEqual([...substitutes.resolve(START + 20_000).states], []);
    });

    it('converts the units of the sources', () => {
        near(convertSource('windSpeed', 10, 'm/s'), 19.44);
        near(convertSource('windSpeed', '18,52', 'km/h'), 10);
        near(convertSource('sog', 10, 'mph'), 8.69);
        near(convertSource('stw', 5, 'Knots'), 5);
        // force 6: 22 to 27 kn
        near(convertSource('windSpeed', 6, 'Bft'), 23.9);
        assert.equal(convertSource('windSpeed', 10, ''), 'unit');
        assert.equal(convertSource('windSpeed', 10, '°C'), 'unit');
        assert.equal(convertSource('windSpeed', -1, 'kn'), 'value');
        assert.equal(convertSource('windSpeed', 5000, 'kn'), 'value');
        assert.equal(convertSource('windDirection', 360, ''), 0);
        assert.equal(convertSource('heading', -90, '°'), 270);
        assert.equal(convertSource('windAngleApparent', 345, '°'), -15);
        assert.equal(convertSource('windAngleApparent', -15, '°'), -15);
        near(convertSource('windAngleApparent', Math.PI / 2, 'rad'), 90);
        near(convertSource('windSpeedApparent', 10, 'm/s'), 19.44);
        near(convertSource('cog', Math.PI, 'rad'), 180);
        assert.equal(convertSource('windDirection', 'NW', ''), 'value');
        assert.equal(convertSource('depth', 250, 'cm'), 2.5);
        assert.equal(convertSource('depth', -1, 'm'), 'value');
        for (const val of [null, undefined, '', ' ', true, {}, NaN]) {
            assert.equal(convertSource('depth', val, 'm'), 'value', String(val));
            assert.equal(convertSource('position', val, ''), 'value', String(val));
        }
        // 0;0 is a GPS without a fix
        assert.equal(convertSource('position', '0;0', ''), 'value');
        assert.deepEqual(convertSource('position', '{"lat":1,"lon":2}', ''), { lat: 1, lon: 2 });
        assert.deepEqual(['kt', 'м/с', 'KM/H', 'mph', 'bft', '%', null].map(speedUnit), [
            'kn',
            'm/s',
            'km/h',
            'mph',
            'bft',
            null,
            null,
        ]);
    });

    it('knows every state it writes and every name in all languages', () => {
        for (const id of SIGNAL_IDS) {
            assert.match(id, /^\w+\.\w+$/);
        }
        for (const { pgn, name, role } of Object.values(SUBSTITUTE_STATES)) {
            assert.ok(pgn > 100_000 && name && role);
        }
        for (const names of Object.values(SUBSTITUTE_NAMES)) {
            assert.equal(Object.keys(names).length, 11);
        }
    });
});

describe('Substitute values: health and usages', () => {
    const adapter = { getForeignObjectAsync: () => null, getForeignStateAsync: () => null };

    const read = async (substitutes, now) => {
        const { failed } = substitutes.resolve(now);
        const input = await readHealthInput(
            adapter,
            { config: {}, anchorAlarm: null, substitutes, substitutions: failed },
            now,
        );
        return healthFindings(input);
    };

    it('reports a sensor that failed, but not one that the boat never had', async () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        feedSources(substitutes, START);
        deliver(substitutes, START, without('windData.windDirectionTrue'));
        const now = START + 50_000;
        assert.deepEqual(await read(substitutes, now), []);
        deliver(substitutes, START + 70_000, without(...WIND));
        const findings = await read(substitutes, START + 70_000);
        assert.deepEqual(
            findings.map(f => [f.check, f.severity, f.subject]),
            [['sensorFailed', 'warning', 'windSpeed']],
        );
        assert.match(findings[0].message.en, /"True wind speed"\. It is replaced by weather\.0\.windSpeed\./);
        assert.match(findings[0].message.de, /"Wahre Windgeschwindigkeit" nicht mehr/);
    });

    it('reports one failed wind sensor, not also what is calculated from its substitute', async () => {
        const settings = {
            substitute: [
                { type: 'windSpeedApparent', oid: 'station.0.speed' },
                { type: 'windAngleApparent', oid: 'station.0.direction' },
            ],
        };
        const substitutes = new Substitutes(settings, NS, START);
        for (const oid of ['station.0.speed', 'station.0.direction']) {
            substitutes.setSource(oid, 'kn');
            substitutes.onSource(oid, { val: 12, ts: START + 60_000 });
        }
        deliver(substitutes, START);
        deliver(substitutes, START + 70_000, without(...WIND));
        const findings = await read(substitutes, START + 70_000);
        assert.deepEqual(
            findings.map(f => f.subject),
            ['windSpeedApparent', 'windAngleApparent'],
        );
        assert.match(findings[0].message.de, /"Scheinbare Windgeschwindigkeit" nicht mehr/);
    });

    it('names a calculated substitute in the language', async () => {
        const substitutes = new Substitutes({}, NS, START);
        deliver(substitutes, START);
        deliver(substitutes, START + 90_000, without('vesselHeading.headingTrue'));
        const [finding] = await read(substitutes, START + 90_000);
        assert.match(finding.message.de, /durch "Kurs über Grund" ersetzt/);
    });

    it('reports a source that could not help before it is needed', async () => {
        const substitutes = new Substitutes(SOURCES, NS, START);
        const now = START + 1000;
        // nothing is read yet, or the states do not exist: admin reports that
        assert.deepEqual(await read(substitutes, now), []);
        feedSources(substitutes, START);
        deliver(substitutes, START);
        assert.deepEqual(await read(substitutes, now), []);
        substitutes.setSource('weather.0.windSpeed', '');
        substitutes.onSource('weather.0.windDirection', { val: 'NW', ts: START });
        substitutes.onSource('gps.0.latlon', { val: '10.14;54.35', ts: START });
        substitutes.onSource('gps.0.course', { val: 12, ts: START - 25 * 60 * MIN });
        // written only if it changes: no problem in the harbor
        substitutes.onSource('gps.0.speed', { val: 0, ts: START - 5 * 60 * MIN });
        const findings = await read(substitutes, now);
        assert.deepEqual(
            findings.map(f => [f.check, f.subject]),
            [
                ['substituteSource', 'weather.0.windSpeed (windSpeed)'],
                ['substituteSource', 'weather.0.windDirection (windDirection)'],
                ['substituteSource', 'gps.0.latlon (position)'],
                ['substituteSource', 'gps.0.course (cog)'],
            ],
        );
        const texts = [/unit \(""\)/, /value: NW/, /far away/, /more than a day/];
        texts.forEach((text, i) => assert.match(findings[i].message.en, text));
        for (const { title, message } of findings) {
            for (const text of [title, message]) {
                assert.equal(Object.keys(text).length, 11);
                assert.ok(Object.values(text).every(t => t.length < 500 && !/[{}]/.test(t)));
            }
        }
    });

    it('names the sources in the usages of the states', () => {
        const config = { ...SOURCES, substituteEnabled: false };
        const usages = collectStateUsages({ config, namespace: NS, lang: 'de' });
        assert.equal(usages.length, 5);
        assert.deepEqual(usages[0].where, ['Ersatzwerte', 'Wahre Windgeschwindigkeit']);
        assert.equal(usages[0].active, false);
        config.substituteEnabled = true;
        assert.equal(collectStateUsages({ config, namespace: NS })[0].active, undefined);
    });
});

describe('Wind triangle', () => {
    it('turns true into apparent wind and back', () => {
        for (const [twd, tws, speed, course, heading] of [
            [0, 10, 5, 0, 0],
            [148, 16.7, 6, 95, 90],
            [270, 25, 0, 10, 10],
            [45, 0, 6, 45, 40],
        ]) {
            const apparent = computeApparentFromTrue(twd, tws, speed, course, heading);
            const back = computeTrueFromApparent(apparent.awa, apparent.aws, speed, course, heading);
            near(back.tws, tws, 1e-6);
            if (tws) {
                near(signedDeg(back.twd - twd), 0, 1e-6);
            }
        }
        near(computeApparentFromTrue(0, 10, 5, 0, 0).aws, 15);
        assert.equal(normDeg(-90), 270);
        assert.equal(signedDeg(270), -90);
    });
});
