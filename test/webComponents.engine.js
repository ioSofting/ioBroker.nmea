const assert = require('node:assert/strict');

// the sources of the web components: Node strips the types itself (engines: >= 22.19)
const SRC = '../src-webcomponents/src';

/** Equal up to a tolerance */
function near(actual, expected, tolerance, message) {
    assert.ok(
        typeof actual === 'number' && Math.abs(actual - expected) <= tolerance,
        `${message || 'value'}: ${actual} is not ${expected} ± ${tolerance}`,
    );
}

describe('Web components: navigation', () => {
    let nautic;
    before(async () => {
        nautic = await import(`${SRC}/nautic.ts`);
    });

    it('calculates the distance', () => {
        // a minute of latitude is a nautical mile
        near(nautic.haversine(54, 10, 54 + 1 / 60, 10) / 1852, 1, 0.002, 'distance');
        near(nautic.haversine(0, 179.9, 0, -179.9) / 1852, 12, 0.01, 'across the date line');
    });

    it('turns coordinates into Web Mercator', () => {
        const center = nautic.toMercator(0, 0);
        near(center.x, 0.5, 1e-12);
        near(center.y, 0.5, 1e-12);
        const m = nautic.toMercator(54.35, 10.14);
        // the formula of the tile names in the OpenStreetMap wiki
        near(m.x, (10.14 + 180) / 360, 1e-12, 'x');
        near(m.y, (1 - Math.asinh(Math.tan((54.35 * Math.PI) / 180)) / Math.PI) / 2, 1e-12, 'y');
    });
});

describe('Web components: AIS targets', () => {
    let ais;
    before(async () => {
        ais = await import(`${SRC}/ais.ts`);
    });

    const NOW = 1_800_000_000_000;
    const POSITION = 'nmea.0.aisClassAPositionReport.211000001';
    const STATIC = 'nmea.0.aisClassAStaticAndVoyageRelatedData.211000001';
    const state = (fields, ts = NOW) => ({ val: JSON.stringify(fields), ts });
    const update = (targets, states, now = NOW) =>
        targets.update(Object.keys(states), states, () => 'Object name', 10, now);

    it('takes position, course, speed and the static data of a ship', () => {
        const targets = new ais.AisTargets();
        update(targets, {
            [POSITION]: state({ userId: 211000001, latitude: 54.4, longitude: 10.2, cog: Math.PI / 2, sog: 5 }),
            [STATIC]: state({
                userId: 211000001,
                name: 'NORDSTERN@@@@',
                typeOfShip: 'Cargo ship',
                destination: 'KIEL@@',
                length: 90,
                beam: 14,
            }),
        });
        const target = targets.targets.get('211000001');
        near(target.cog, 90, 1e-9, 'COG');
        near(target.sog, 9.719, 0.001, 'SOG');
        assert.equal(target.cls, 'A');
        assert.equal(target.own, false);
        assert.ok(Number.isNaN(target.heading));
        assert.deepEqual(targets.details.get('211000001'), {
            name: 'NORDSTERN',
            callsign: undefined,
            type: 'Cargo ship',
            destination: 'KIEL',
            length: 90,
            beam: 14,
        });
    });

    it('takes no ship without a position to 0°/0°', () => {
        const targets = new ais.AisTargets();
        update(targets, { [POSITION]: state({ userId: 211000001, latitude: null, longitude: null, sog: 1 }) });
        assert.equal(targets.targets.size, 0);
    });

    it('knows the own transponder', () => {
        const targets = new ais.AisTargets();
        update(targets, {
            [POSITION]: state({
                userId: 211000001,
                latitude: 54.4,
                longitude: 10.2,
                aisTransceiverInformation: 'Own information not broadcast',
            }),
        });
        assert.equal(targets.targets.get('211000001').own, true);
    });

    it('forgets a ship that is out of sight', () => {
        const targets = new ais.AisTargets();
        const states = { [POSITION]: state({ userId: 211000001, latitude: 54.4, longitude: 10.2 }) };
        update(targets, states);
        assert.equal(targets.targets.size, 1);
        update(targets, states, NOW + 21 * 60_000);
        assert.equal(targets.targets.size, 0);
    });
});

describe('Web components: track of the anchorage', () => {
    let track;
    before(async () => {
        track = await import(`${SRC}/track.ts`);
    });

    const LAT = 'nmea.0.gnssPositionData.latitude';
    const LON = 'nmea.0.gnssPositionData.longitude';
    const custom = { common: { custom: { 'history.0': { enabled: true } } } };
    const objects = { [LAT]: custom, [LON]: custom };

    function makeSocket(rows, asked = []) {
        return {
            getState: () => Promise.resolve({ val: true }),
            getHistory: (id, options) => {
                asked.push(options);
                return Promise.resolve(rows[id]);
            },
        };
    }

    it('pairs latitude and longitude of the same second', async () => {
        const asked = [];
        const socket = makeSocket(
            {
                [LAT]: [
                    { ts: 1000, val: null },
                    { ts: 2010, val: 54.1 },
                    { ts: 3010, val: 54.2 },
                ],
                [LON]: [
                    { ts: 1000, val: null },
                    { ts: 2020, val: 10.1 },
                    { ts: 9000, val: 10.9 },
                ],
            },
            asked,
        );
        const points = await track.loadTrack(socket, 'history.0', objects, LAT, LON, 60_000, 5000);
        // null is no position at 0°
        assert.deepEqual(points, [{ lat: 54.1, lon: 10.1, ts: 2020 }]);
        // averages are rounded to two digits: a kilometer
        assert.equal(asked[0].aggregate, 'none');
        assert.equal(asked[0].limit, 5000);
        assert.equal(asked[0].returnNewestEntries, true);
    });

    it('asks no history that does not log the position', async () => {
        const socket = { getState: () => assert.fail('must not ask') };
        assert.equal(await track.loadTrack(socket, 'history.0', { [LAT]: custom }, LAT, LON, 1000), null);
        assert.equal(await track.loadTrack(socket, '', objects, LAT, LON, 1000), null);
    });
});
