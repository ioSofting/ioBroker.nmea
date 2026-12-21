const assert = require('node:assert/strict');
const { AnchorAlarm } = require('../build/lib/anchorAlarm');
const { healthFindings, isLiters, readHealthInput } = require('../build/lib/health');

const LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru', 'uk', 'zh-cn'];
const NOTHING = {
    auxPosition: null,
    notification: null,
    tanksWithoutCapacity: [],
    failedSensors: [],
    badSources: [],
};
const NMEA = { lat: 54.35, lon: 10.14 };
const AUX = 'gps.0.position';

/** Checks what admin expects of a finding: known fields, all languages, no placeholder left */
function check(findings) {
    for (const finding of findings) {
        assert.match(finding.check, /^[\w-]{1,64}$/);
        assert.ok(['error', 'warning', 'info'].includes(finding.severity));
        for (const text of [finding.title, finding.message]) {
            assert.deepEqual(Object.keys(text).sort(), LANGUAGES);
            for (const lang of LANGUAGES) {
                assert.ok(text[lang] && !/[{}]/.test(text[lang]), `${finding.check} ${lang}: ${text[lang]}`);
                assert.ok(text[lang].length < 500, 'admin cuts longer texts');
            }
        }
    }
    const keys = findings.map(f => `${f.check}/${f.subject}`);
    assert.equal(new Set(keys).size, keys.length, 'one finding per kind and subject');
    return findings;
}

const position = (value, nmea = NMEA) =>
    check(healthFindings({ ...NOTHING, auxPosition: { id: AUX, value, nmea } })).map(f => f.message.en);

describe('System health: findings', () => {
    it('has nothing to say if all is well', () => {
        assert.deepEqual(healthFindings(NOTHING), []);
        assert.deepEqual(position('54.3502;10.1405'), []);
        assert.deepEqual(position('{"lat": 54.3502, "lon": 10.1405}'), []);
        // nothing to compare with
        assert.deepEqual(position('38.8;20.7', null), []);
    });

    it('finds longitude and latitude in the wrong order', () => {
        const [message, ...more] = position('10.1405;54.3502');
        assert.equal(more.length, 0);
        assert.match(message, /gps\.0\.position gives "longitude;latitude"/);
        // a longitude above 90° is no latitude, but it is still known what is wrong
        assert.match(position('151.2;-33.8', { lat: -33.8, lon: 151.2 })[0], /gives "longitude;latitude"/);
    });

    it('finds a value that is no position', () => {
        for (const value of [null, '', 'no fix', 42, '151.2;-33.8', '10;200']) {
            const messages = position(value, null);
            assert.equal(messages.length, 1, JSON.stringify(value));
            assert.match(messages[0], /contains no position/);
        }
        assert.match(position('x'.repeat(500), null)[0], /x{59}…\)/);
    });

    it('finds a position far away from the one on the bus', () => {
        const findings = check(
            healthFindings({ ...NOTHING, auxPosition: { id: AUX, value: '54.40;10.14', nmea: NMEA } }),
        );
        assert.equal(findings.length, 1);
        assert.equal(findings[0].severity, 'error');
        assert.match(findings[0].message.en, / is 5\.6 km away /);
        assert.match(findings[0].message.de, / 5,6 km /);
        // the last value of a boat under way may be a little old
        assert.deepEqual(position('54.355;10.14'), []);
    });

    it('finds an instance that cannot send the alarm', () => {
        for (const [problem, text] of [
            ['missing', /does not exist/],
            ['disabled', /is switched off/],
        ]) {
            const [finding] = check(healthFindings({ ...NOTHING, notification: { instance: 'telegram.0', problem } }));
            assert.equal(finding.check, 'anchorNotification');
            assert.match(finding.message.en, text);
        }
    });

    it('names every tank without a capacity once', () => {
        const findings = check(
            healthFindings({ ...NOTHING, tanksWithoutCapacity: ['a.0.fuel', 'a.0.water', 'a.0.fuel'] }),
        );
        assert.deepEqual(
            findings.map(f => [f.check, f.severity, f.subject]),
            [
                ['tankCapacity', 'warning', 'a.0.fuel'],
                ['tankCapacity', 'warning', 'a.0.water'],
            ],
        );
    });
});

describe('System health: what the adapter knows', () => {
    const OBJECTS = {
        [AUX]: { common: { type: 'string' } },
        'system.adapter.telegram.0': { common: { enabled: true } },
        'system.adapter.pushover.0': { common: { enabled: false } },
        'a.0.fuel': { common: { unit: ' L ' } },
        'a.0.water': { common: { unit: '%' } },
    };
    const adapter = {
        getForeignObjectAsync: id => Promise.resolve(OBJECTS[id] || null),
        getForeignStateAsync: id => Promise.resolve(id === AUX ? { val: '10.14;54.35' } : null),
    };
    const alarm = config => new AnchorAlarm(adapter, config, null);
    const readInput = (config, anchorAlarm, now) =>
        readHealthInput(adapter, { config, anchorAlarm, substitutes: null, substitutions: [] }, now);

    it('compares the auxiliary position with a recent one of the bus', async () => {
        const anchorAlarm = alarm({ auxPosition: ` ${AUX} ` });
        assert.equal((await readInput({}, anchorAlarm)).auxPosition.nmea, null);
        anchorAlarm.onNmeaPosition(NMEA.lat, NMEA.lon);
        const input = await readInput({}, anchorAlarm);
        assert.deepEqual(input.auxPosition, { id: AUX, value: '10.14;54.35', nmea: NMEA });
        assert.match(healthFindings(input)[0].message.en, /gives "longitude;latitude"/);
        // the bus is silent for some minutes: the boat may be elsewhere now
        const later = await readInput({}, anchorAlarm, Date.now() + 5 * 60_000);
        assert.equal(later.auxPosition.nmea, null);
    });

    it('leaves to admin what admin sees itself: states that do not exist', async () => {
        const input = await readInput(
            { simulationEnabled: true, simulate: [{ type: 'tank', oid: 'gone.0.tank' }] },
            alarm({ auxPosition: 'gone.0.position' }),
        );
        assert.deepEqual(input, NOTHING);
    });

    it('checks the instance that sends the alarm', async () => {
        const read = async notificationInstance =>
            (await readInput({}, alarm({ notificationInstance }))).notification;
        assert.equal(await read('telegram.0'), null);
        assert.equal(await read('0'), null);
        assert.equal(await read(''), null);
        assert.deepEqual(await read('system.adapter.pushover.0'), { instance: 'pushover.0', problem: 'disabled' });
        assert.deepEqual(await read('telegram.7'), { instance: 'telegram.7', problem: 'missing' });
    });

    it('looks for tanks in liters without a capacity, only if the simulation runs', async () => {
        const simulate = [
            { type: 'tank', oid: 'a.0.fuel' },
            { type: 'tank', oid: 'a.0.fuel', capacity: 200 },
            { type: 'tank', oid: 'a.0.water' },
            { type: 'temperature', oid: 'a.0.fuel' },
            { type: 'tank', oid: '' },
            null,
        ];
        const read = async simulationEnabled =>
            (await readInput({ simulationEnabled, simulate }, null)).tanksWithoutCapacity;
        assert.deepEqual(await read(true), ['a.0.fuel']);
        assert.deepEqual(await read(false), []);
    });

    it('knows liters', () => {
        assert.deepEqual(['l', 'L', 'Liter', 'litres'].map(isLiters), [true, true, true, true]);
        assert.deepEqual(['%', 'm³', '', undefined, 5].map(isLiters), [false, false, false, false, false]);
    });
});
