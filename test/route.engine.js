const assert = require('node:assert/strict');
const { mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { RouteFinder } = require('../build/lib/routeFinder');
const { EmodnetGrid, readGeoTiff } = require('../build/lib/depthGrid');
const { parseWaypoints, RoutePlanner } = require('../build/lib/routePlanner');

const NM = 1852;

/**
 * A sea of 20 m with land and shallows, near 0° N 0° E, where a degree is as long in both directions
 *
 * @param cellsPerDegree the size of the cells
 * @param isLoaded the boxes [west, south, east, north, depth] in degrees
 */
function sea(cellsPerDegree, boxes, isKnown = () => true) {
    return {
        cellsPerDegree,
        loads: 0,
        depth(col, row) {
            const lon = (col + 0.5) / cellsPerDegree - 180;
            const lat = 90 - (row + 0.5) / cellsPerDegree;
            if (!isKnown(lat, lon)) {
                return NaN;
            }
            const box = boxes.find(([w, s, e, n]) => lon > w && lon < e && lat > s && lat < n);
            return box ? box[4] : 20;
        },
        isReady: () => true,
        async prepare() {
            this.loads++;
        },
    };
}

const finder = (boxes, isKnown, safeDepth = 3) =>
    new RouteFinder({ fine: sea(960, boxes, isKnown), coarse: sea(120, boxes, isKnown), safeDepth });

const p = (lat, lon) => ({ lat, lon });

/** The places along the way, every 50 m */
function walk(points) {
    const places = [];
    for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]];
        const n = Math.ceil((Math.hypot(b.lat - a.lat, b.lon - a.lon) * 111195) / 50);
        for (let k = 0; k <= n; k++) {
            places.push(p(a.lat + ((b.lat - a.lat) * k) / n, a.lon + ((b.lon - a.lon) * k) / n));
        }
    }
    return places;
}

const isIn = ([w, s, e, n], margin = 0) => ({ lat, lon }) =>
    lon > w - margin && lon < e + margin && lat > s - margin && lat < n + margin;

describe('Route: the way between two waypoints', () => {
    it('goes straight over open water', async () => {
        const leg = await finder([]).findLeg(p(0, 0), p(0.1, 0.2));
        assert.equal(leg.points.length, 2);
        assert.deepEqual(leg.problems, []);
        assert.equal(leg.minDepth, 20);
        assert.equal(leg.noWay, undefined);
    });

    it('goes around an island and keeps clear of it', async () => {
        const island = [0.05, -0.05, 0.1, 0.03, -10];
        const leg = await finder([island]).findLeg(p(0, 0), p(0, 0.15));
        assert.deepEqual(leg.problems, []);
        // 200 m
        assert.ok(!walk(leg.points).some(isIn(island, 0.0018)));
        // around the near end, without detours or a corner in every cell
        assert.ok(leg.distance < 0.175 * 60 * NM, String(leg.distance / NM));
        assert.ok(leg.points.length <= 8, String(leg.points.length));
        assert.ok(leg.points.every(({ lat }) => lat > -0.001));
    });

    it('goes around a shoal only if the boat needs more water', async () => {
        const shoal = [0.05, -0.05, 0.1, 0.03, 2.5];
        const deep = await finder([shoal]).findLeg(p(0, 0), p(0, 0.15));
        assert.ok(!walk(deep.points).some(isIn(shoal)));
        assert.equal(deep.minDepth, 20);
        const flat = await finder([shoal], undefined, 1.5).findLeg(p(0, 0), p(0, 0.15));
        assert.equal(flat.minDepth, 2.5);
        assert.ok(flat.distance < 0.1502 * 60 * NM);
    });

    it('leaves a harbor that is land in the grid over the shortest land', async () => {
        // the coast is in the south, the harbor 600 m inside
        const coast = [-1, -1, 1, 0, -5];
        const leg = await finder([coast]).findLeg(p(-0.0055, 0), p(0.05, 0.2));
        assert.deepEqual(
            leg.problems.map(({ type }) => type),
            ['harbor'],
        );
        assert.ok(leg.problems[0].length < 750, String(leg.problems[0].length));
        assert.equal(leg.minDepth, 20);
    });

    it('says where it leads over land, if a waypoint is far inland', async () => {
        const leg = await finder([[-1, -1, 1, 0, -5]]).findLeg(p(-0.02, 0), p(0.05, 0.2));
        assert.deepEqual(
            leg.problems.map(({ type }) => type),
            ['land'],
        );
        assert.ok(Math.abs(leg.problems[0].length - 0.02 * 111195) < 250, String(leg.problems[0].length));
    });

    it('goes through a shallow entrance if there is no other way, and says so', async () => {
        // a bay behind a bar of sand
        const boxes = [
            [0.1, -0.02, 0.105, 0.02, 2],
            [0.1, -0.3, 0.105, 0.3, -5],
            [0.1, 0.1, 0.35, 0.3, -5],
            [0.1, -0.3, 0.35, -0.1, -5],
            [0.32, -0.3, 0.35, 0.3, -5],
        ];
        const leg = await finder(boxes).findLeg(p(0.05, 0), p(0.05, 0.25));
        assert.equal(leg.noWay, undefined);
        assert.deepEqual(
            leg.problems.map(({ type }) => type),
            ['shallow'],
        );
        assert.equal(leg.minDepth, 2);
        assert.ok(walk(leg.points).some(({ lat, lon }) => lon > 0.1 && lon < 0.105 && Math.abs(lat) < 0.02));
    }).timeout(10000);

    it('says that there is no way by water', async () => {
        const boxes = [[0.1, -80, 0.11, 80, -5]];
        // a wall to the poles: only a small world, else the search would take minutes
        const isKnown = (lat, lon) => Math.abs(lat) < 0.12 && lon > -0.1 && lon < 0.3;
        const leg = await finder(boxes, isKnown).findLeg(p(0, 0), p(0, 0.2));
        assert.equal(leg.noWay, true);
        assert.equal(leg.points.length, 2);
        assert.deepEqual(
            leg.problems.map(({ type }) => type),
            ['land'],
        );
    }).timeout(10000);

    it('finds a long way around a country with the coarse grid', async () => {
        const country = [0.2, -0.3, 0.35, 0.15, -100];
        const leg = await finder([country]).findLeg(p(0, 0), p(0, 0.6));
        assert.deepEqual(leg.problems, []);
        assert.ok(!walk(leg.points).some(isIn(country)));
        assert.ok(leg.distance < 0.74 * 60 * NM, String(leg.distance / NM));
        assert.ok(leg.points.length < 12, String(leg.points.length));
    }).timeout(10000);

    it('says where nothing is known', async () => {
        const leg = await finder([], (_lat, lon) => lon < 0.1).findLeg(p(0, 0), p(0, 0.2));
        assert.equal(leg.noWay, true);
        assert.deepEqual(
            leg.problems.map(({ type }) => type),
            ['unknown'],
        );
        assert.ok(Math.abs(leg.problems[0].from.lon - 0.1) < 0.002);
    });
});

/** A GeoTIFF as the server of EMODnet sends it: big endian, one block */
function geoTiff(width, height, west, north, cell, value) {
    const entries = [
        [256, 3, [width]],
        [257, 3, [height]],
        [258, 3, [32]],
        [259, 3, [1]],
        [322, 3, [width]],
        [323, 3, [height]],
        [324, 4, [400]],
        [325, 4, [width * height * 4]],
        [339, 3, [3]],
        [34264, 12, [cell, 0, 0, west, 0, -cell, 0, north, 0, 0, 0, 0, 0, 0, 0, 1]],
    ];
    const file = Buffer.alloc(400 + width * height * 4);
    file.write('MM\0*', 'latin1');
    file.writeUInt32BE(8, 4);
    file.writeUInt16BE(entries.length, 8);
    entries.forEach(([tag, type, values], i) => {
        const at = 10 + i * 12;
        file.writeUInt16BE(tag, at);
        file.writeUInt16BE(type, at + 2);
        file.writeUInt32BE(values.length, at + 4);
        if (type === 12) {
            file.writeUInt32BE(200, at + 8);
            values.forEach((v, n) => file.writeDoubleBE(v, 200 + n * 8));
        } else if (type === 3) {
            file.writeUInt16BE(values[0], at + 8);
        } else {
            file.writeUInt32BE(values[0], at + 8);
        }
    });
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            file.writeFloatBE(value(x, y), 400 + (y * width + x) * 4);
        }
    }
    return file;
}

describe('Route: the depths of EMODnet', () => {
    let folder;
    before(() => (folder = mkdtempSync(join(tmpdir(), 'nmea-depths-'))));
    after(() => rmSync(folder, { recursive: true, force: true }));

    const cell = 1 / 960;
    /** 54.5..55 N, 10..10.5 E: every cell is as deep as its column, the first row is land */
    const tile = geoTiff(480, 480, 10, 55, cell, (x, y) => (y ? -x - 0.05 : 12));
    const col = Math.round(190 * 960);
    const row = Math.round(35 * 960);

    it('reads the file of the server', () => {
        const raster = readGeoTiff(tile);
        assert.equal(raster.west, 10);
        assert.equal(raster.north, 55);
        assert.equal(raster.data[0], 12);
        assert.ok(Math.abs(raster.data[480 + 7] + 7.05) < 0.001);
        assert.throws(() => readGeoTiff(Buffer.from('<?xml version="1.0"?><ows:ExceptionReport/>')), /ExceptionReport/);
    });

    it('loads what it needs once and keeps it on the disk', async () => {
        const urls = [];
        const load = async url => {
            urls.push(url);
            return tile;
        };
        const grid = new EmodnetGrid('fine', folder, load);
        assert.equal(grid.isReady(col, row, 0), false);
        assert.ok(Number.isNaN(grid.depth(col, row)));
        await Promise.all([grid.prepare(col + 10, row + 10, 4), grid.prepare(col + 11, row + 10, 4)]);
        assert.equal(urls.length, 1);
        assert.match(urls[0], /subset=Lat\(54\.5,55\)&subset=Long\(10,10\.5\)$/);
        assert.equal(grid.depth(col + 7, row), -12, 'land');
        // rounded to the shallower side
        assert.equal(grid.depth(col + 7, row + 1), 7);
        assert.equal(grid.isReady(col + 10, row + 10, 4), true);
        assert.equal(grid.isReady(col + 2, row + 10, 4), false, 'the tile beside it is missing');

        const second = new EmodnetGrid('fine', folder, () => Promise.reject(new Error('no internet')));
        await second.prepare(col + 10, row + 10, 4);
        assert.equal(second.depth(col + 7, row + 1), 7);
        await assert.rejects(second.prepare(col - 100, row + 10, 0), /no internet/);
        assert.equal(readdirSync(folder).length, 1);
    });

    it('asks for nothing where the server has no data', async () => {
        const grid = new EmodnetGrid('fine', '', () => assert.fail('asked'));
        // Tahiti
        const [c, r] = [Math.floor((180 - 149.5) * 960), Math.floor((90 + 17.5) * 960)];
        await grid.prepare(c, r, 0);
        assert.equal(grid.isReady(c, r, 0), true);
        assert.ok(Number.isNaN(grid.depth(c, r)));
    });
});

describe('Route: the planner', () => {
    it('understands the waypoints', () => {
        assert.deepEqual(parseWaypoints('[{"lat":54.1,"lon":10.8,"name":" Harbor "},[54.2,10.9],"54.3;11"]'), [
            { lat: 54.1, lon: 10.8, name: 'Harbor' },
            { lat: 54.2, lon: 10.9 },
            { lat: 54.3, lon: 11 },
        ]);
        assert.deepEqual(parseWaypoints('[{"lat":1,"lon":2,"direct":true},{"lat":1,"lon":3,"direct":true},[1,4]]'), [
            { lat: 1, lon: 2 },
            { lat: 1, lon: 3, direct: true },
            { lat: 1, lon: 4 },
        ]);
        assert.deepEqual(parseWaypoints(''), []);
        assert.deepEqual(parseWaypoints(null), []);
        for (const wrong of ['hello', '{"lat":1,"lon":2}', '[{"lat":91,"lon":2}]', '[1]', '[null]', 5]) {
            assert.equal(parseWaypoints(wrong), null, String(wrong));
        }
    });

    const start = async (options = {}, states = {}, grids = undefined) => {
        const adapter = {
            namespace: 'nmea.0',
            states: { ...states },
            history: [],
            warnings: [],
            log: { warn: t => adapter.warnings.push(t), error: t => adapter.warnings.push(t) },
            setObjectNotExistsAsync: async () => {},
            subscribeStatesAsync: async () => {},
            getStateAsync: async id => (id in adapter.states ? { val: adapter.states[id] } : null),
            setState: async (id, val, ack) => {
                assert.equal(ack, true);
                adapter.states[id] = val;
                if (id === 'route.status') {
                    adapter.history.push(val);
                }
            },
        };
        const island = [[0.05, -0.05, 0.1, 0.03, -10]];
        const planner = new RoutePlanner(adapter, {
            folder: '',
            grids: grids || { fine: sea(960, island), coarse: sea(120, island) },
            ...options,
        });
        await planner.start();
        const command = val =>
            planner.onStateChange('nmea.0.route.waypoints', { val: JSON.stringify(val), ack: false });
        return { adapter, planner, command, path: () => JSON.parse(adapter.states['route.path']) };
    };

    it('builds the route of several waypoints', async () => {
        const { adapter, command, path } = await start({ speed: 5 });
        await command([p(0, 0), p(0, 0.15), p(0.1, 0.15)]);
        assert.deepEqual(adapter.history, [1, 2]);
        const route = path();
        assert.equal(route.legs.length, 2);
        assert.ok(route.legs[0].points.length > 2);
        assert.equal(route.legs[1].points.length, 2);
        assert.equal(route.safeDepth, 3);
        assert.equal(route.distance, Math.round((route.legs[0].distance + route.legs[1].distance) * 100) / 100);
        assert.equal(adapter.states['route.distance'], route.distance);
        assert.equal(adapter.states['route.duration'], Math.round((route.distance / 5) * 100) / 100);
        // the waypoints are confirmed as they were understood
        assert.equal(adapter.states['route.waypoints'], JSON.stringify(route.waypoints));

        await command([]);
        assert.equal(adapter.history.at(-1), 0);
        assert.deepEqual(path().legs, []);
    });

    it('goes straight where the user wants it, and says what is on the way', async () => {
        const { adapter, command, path } = await start();
        await command([p(0, 0), p(0, 0.15)]);
        assert.ok(path().legs[0].points.length > 2);
        await command([p(0, 0), { ...p(0, 0.15), direct: true }]);
        assert.equal(path().legs[0].points.length, 2);
        assert.deepEqual(
            path().legs[0].problems.map(({ type }) => type),
            ['land'],
        );
        assert.equal(path().waypoints[1].direct, true);
        assert.equal(adapter.states['route.status'], 3);
    });

    it('calculates only the last one of many changes', async () => {
        const { adapter, command, path } = await start();
        await Promise.all([1, 2, 3, 4].map(i => command([p(0, 0), p(0.01 * i, 0.15)])));
        assert.equal(path().waypoints[1].lat, 0.04);
        assert.equal(adapter.history.filter(status => status !== 1).length, 1);
    });

    it('keeps the last route if the waypoints are wrong', async () => {
        const { adapter, command, planner } = await start();
        await command([p(0, 0), p(0.1, 0)]);
        const before = adapter.states['route.waypoints'];
        await planner.onStateChange('nmea.0.route.waypoints', { val: 'to the harbor', ack: false });
        assert.equal(adapter.states['route.waypoints'], before);
        assert.equal(adapter.warnings.length, 1);
        // its own answer is no command
        await planner.onStateChange('nmea.0.route.waypoints', { val: '[]', ack: true });
        assert.equal(adapter.states['route.waypoints'], before);
    });

    it('shows a straight line if the depths cannot be loaded', async () => {
        const broken = { ...sea(960, []), isReady: () => false, prepare: () => Promise.reject(new Error('offline')) };
        const { adapter, command, path } = await start({}, {}, { fine: broken, coarse: broken });
        await command([p(0, 0), p(0, 0.15), p(0.1, 0.15)]);
        assert.equal(adapter.history.at(-1), 4);
        assert.equal(adapter.warnings.length, 1);
        assert.deepEqual(
            path().legs.map(leg => leg.problems.map(({ type }) => type)),
            [['unknown'], ['unknown']],
        );
        assert.equal(path().minDepth, null);
    });

    it('calculates again if the boat turns out to be deeper, not after every start', async () => {
        const settle = () => new Promise(resolve => setTimeout(resolve, 50));
        const first = await start();
        await first.command([p(0, 0), p(0.1, 0)]);
        const second = await start({}, first.adapter.states);
        await settle();
        assert.deepEqual(second.adapter.history, []);
        second.planner.setDraft(1.5);
        await settle();
        assert.deepEqual(second.adapter.history, [], '2.5 m are less than 3 m');
        second.planner.setDraft(2.6);
        await settle();
        assert.deepEqual(second.adapter.history, [1, 2]);
        assert.equal(second.path().safeDepth, 3.6);
        // the depth of the settings counts more
        assert.equal((await start({ depth: 4.5 })).planner.safeDepth, 4.5);
    });
});
