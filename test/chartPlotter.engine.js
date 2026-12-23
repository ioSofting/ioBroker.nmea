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

describe('Chart plotter: navigation', () => {
    let nautic;
    before(async () => {
        nautic = await import(`${SRC}/nautic.ts`);
    });

    it('calculates bearing and distance', () => {
        // one minute of latitude is about one nautical mile
        near(nautic.haversine(54, 10, 54 + 1 / 60, 10) / 1852, 1, 0.002, 'distance');
        near(nautic.bearingTo(54, 10, 55, 10), 0, 1e-6, 'north');
        near(nautic.bearingTo(0, 10, 0, 11), 90, 1e-6, 'east');
        near(nautic.bearingTo(54, 10, 53, 10), 180, 1e-6, 'south');
        near(nautic.bearingTo(0, 179.9, 0, -179.9), 90, 1e-6, 'across the date line');
    });

    it('moves a point and finds the way back', () => {
        const to = nautic.movePoint(54.5, 10.2, 37, 5000);
        near(nautic.haversine(54.5, 10.2, to.lat, to.lon), 5000, 0.01, 'distance');
        near(nautic.bearingTo(54.5, 10.2, to.lat, to.lon), 37, 1e-6, 'bearing');
        near(nautic.movePoint(0, 179.99, 90, 5000).lon, -179.965, 0.001, 'date line');
    });

    it('gives the cross track error with its side', () => {
        const from = { lat: 54, lon: 10 };
        const to = { lat: 55, lon: 10 };
        // the leg goes north: east of it is on the right
        const right = nautic.crossTrack(from, to, nautic.movePoint(54.5, 10, 90, 200));
        const left = nautic.crossTrack(from, to, nautic.movePoint(54.5, 10, 270, 200));
        near(right, 200, 0.5, 'right');
        near(left, -200, 0.5, 'left');
        near(nautic.crossTrack(from, to, { lat: 54.3, lon: 10 }), 0, 0.01, 'on the leg');
    });

    it('turns coordinates into Web Mercator and back', () => {
        const center = nautic.toMercator(0, 0);
        near(center.x, 0.5, 1e-12);
        near(center.y, 0.5, 1e-12);
        const m = nautic.toMercator(54.35, 10.14);
        // the formula of the tile names in the OpenStreetMap wiki
        near(m.x, (10.14 + 180) / 360, 1e-12, 'x');
        near(m.y, (1 - Math.asinh(Math.tan((54.35 * Math.PI) / 180)) / Math.PI) / 2, 1e-12, 'y');
        const back = nautic.fromMercator(m.x, m.y);
        near(back.lat, 54.35, 1e-9, 'lat');
        near(back.lon, 10.14, 1e-9, 'lon');
    });

    it('knows the wind force', () => {
        assert.equal(nautic.beaufort(null), null);
        assert.equal(nautic.beaufort(0), 0);
        assert.equal(nautic.beaufort(5), 2);
        assert.equal(nautic.beaufort(12), 4);
        assert.equal(nautic.beaufort(36), 8);
        assert.equal(nautic.beaufort(70), 12);
    });

    it('draws the drop of the wind with its tip at the boat, a little larger in a strong wind', () => {
        const read = drop => drop.path.match(/-?\d+\.\d\d -\d+\.\d\d/g).map(p => p.split(' ').map(Number));
        const weak = nautic.windDrop(5, 28);
        const strong = nautic.windDrop(30, 28);
        for (const drop of [weak, strong]) {
            const points = read(drop);
            assert.deepEqual(points[0], [0, -28], 'the tip is next to the boat');
            assert.match(drop.path, /^M \S+ \S+ L \S+ \S+ A [^A-Z]+ Z$/, 'closed, with straight sides');
            for (const [x, y] of points.slice(1)) {
                near(Math.hypot(x, y + drop.center), drop.radius, 0.02, 'the side ends at the circle');
                // from the tip to there it is at a right angle to the radius
                near((x * x + (y + 28) * (y + drop.center)) / drop.radius ** 2, 0, 0.01, 'without a corner');
            }
            assert.ok(
                points.every(([x, y]) => Math.abs(x) <= drop.radius + 0.01 && y <= -28),
                'nothing is nearer to the boat than the tip',
            );
            near(drop.center - 28, 2.15 * drop.radius, 1e-9, 'slender');
        }
        assert.ok(strong.radius > weak.radius, 'larger');
        // it does not grow without end, and needs no speed
        assert.deepEqual(nautic.windDrop(90, 28), nautic.windDrop(40, 28));
        assert.deepEqual(nautic.windDrop(null, 28), nautic.windDrop(0, 28));
        // a number like 19.7 fits in even in a calm
        assert.ok((3 * 0.56 + 0.28) * 17 < 2 * nautic.windDrop(0, 28).radius - 4);
    });

    it('writes coordinates in degrees and minutes', () => {
        const lat = nautic.formatCoordinate(54.5, 'lat', false);
        const lon = nautic.formatCoordinate(-17.76, 'lon', true);
        assert.match(lat, /54°\s?30\.000/);
        assert.match(lat, /N/);
        assert.match(lon, /017°\s?45,600/);
        assert.match(lon, /W/);
        // 59.9999 minutes are the next degree, not 60 minutes
        assert.match(nautic.formatCoordinate(53.9999999, 'lat', false), /54°\s?00\.000/);
    });
});

describe('Chart plotter: closest approach', () => {
    let closestApproach;
    let movePoint;
    let approachPoints;
    let haversine;
    before(async () => {
        ({ closestApproach, movePoint, approachPoints, haversine } = await import(`${SRC}/nautic.ts`));
    });

    const own = { lat: 54.5, lon: 10.2, cog: 0, sog: 6 };
    const NM = 1852;

    it('finds a collision course with an oncoming ship', () => {
        const target = { ...movePoint(own.lat, own.lon, 0, 4 * NM), cog: 180, sog: 10 };
        const approach = closestApproach(own, target);
        near(approach.distance, 4, 0.01, 'distance');
        near(approach.cpa, 0, 0.01, 'CPA');
        // 4 NM at 16 kn
        near(approach.tcpa, 15, 0.05, 'TCPA');
    });

    it('finds the smallest distance to a crossing ship', () => {
        // 3 NM to the east, on the way west with the same speed: at 45° they pass at 3/√2 NM
        const target = { ...movePoint(own.lat, own.lon, 90, 3 * NM), cog: 270, sog: 6 };
        const approach = closestApproach(own, target);
        near(approach.cpa, 3 / Math.SQRT2, 0.01, 'CPA');
        near(approach.tcpa, 15, 0.1, 'TCPA');
    });

    it('sees no danger in ships that move apart or keep their distance', () => {
        const astern = { ...movePoint(own.lat, own.lon, 180, NM), cog: 180, sog: 8 };
        assert.equal(closestApproach(own, astern).tcpa, null);
        const beside = { ...movePoint(own.lat, own.lon, 90, NM), cog: 0, sog: 6 };
        assert.equal(closestApproach(own, beside).tcpa, null);
        near(closestApproach(own, beside).cpa, 1, 0.01, 'CPA');
    });

    it('warns a boat at anchor, too, and says nothing without a speed', () => {
        const target = { ...movePoint(own.lat, own.lon, 90, NM), cog: 270, sog: 12 };
        near(closestApproach({ ...own, cog: null, sog: 0 }, target).tcpa, 5, 0.05, 'TCPA');
        assert.equal(closestApproach({ ...own, cog: null, sog: null }, target).cpa, null);
        assert.equal(closestApproach(own, { ...target, cog: NaN }).cpa, null);
    });

    it('works across the date line', () => {
        const approach = closestApproach(
            { lat: 0, lon: 179.99, cog: 90, sog: 10 },
            { lat: 0, lon: -179.99, cog: 270, sog: 10 },
        );
        near(approach.distance, 1.2, 0.01, 'distance');
        near(approach.cpa, 0, 0.001, 'CPA');
    });

    it('draws the CPA between the two places where the ships come closest', () => {
        const target = { ...movePoint(own.lat, own.lon, 90, 3 * NM), cog: 270, sog: 6 };
        const approach = closestApproach(own, target);
        const at = approachPoints(own, target, approach.tcpa);
        near(haversine(at.own.lat, at.own.lon, at.other.lat, at.other.lon) / NM, approach.cpa, 0.005, 'CPA');
        // 15 min at 6 kn
        near(haversine(own.lat, own.lon, at.own.lat, at.own.lon) / NM, 1.5, 0.005, 'way of the boat');
    });

    it('lets a ship of an old report go on to where it comes closest', () => {
        // reported 6 min ago 3 NM to the east: by now it is 0.6 NM nearer
        const reported = { ...movePoint(own.lat, own.lon, 90, 3 * NM), cog: 270, sog: 6 };
        const now = { ...movePoint(own.lat, own.lon, 90, 2.4 * NM), cog: 270, sog: 6 };
        const approach = closestApproach(own, now);
        const at = approachPoints(own, reported, approach.tcpa, 0.1);
        near(haversine(at.own.lat, at.own.lon, at.other.lat, at.other.lon) / NM, approach.cpa, 0.005, 'CPA');
        // a boat at anchor stays where it is
        const still = approachPoints({ ...own, cog: null, sog: 0 }, now, 10);
        near(haversine(own.lat, own.lon, still.own.lat, still.own.lon), 0, 0.001, 'at anchor');
    });
});

describe('Chart plotter: AIS targets', () => {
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

describe('Chart plotter: track', () => {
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

    it('thins a long track and keeps its end', () => {
        const points = Array.from({ length: 1001 }, (_, i) => ({ lat: 54 + i / 1e5, lon: 10, ts: i }));
        const thin = track.thinTrack(points, 200);
        assert.ok(thin.length <= 201, String(thin.length));
        assert.equal(thin[0].ts, 0);
        assert.equal(thin[thin.length - 1].ts, 1000);
        assert.equal(track.thinTrack(thin, 5000), thin);
    });
});

describe('Chart plotter: chart layers', () => {
    let charts;
    before(async () => {
        charts = await import(`${SRC}/charts.ts`);
    });

    it('colors the depths from the safety depth of the boat', () => {
        assert.deepEqual(charts.getDepthBands(2.1), [2.1, 4.2, 8.4, 16.8]);
        const url = new URL(charts.getDepthSource(3, false).url(1, 1, 0));
        const style = url.searchParams.get('SLD_BODY');
        // the quantities must rise, or the server draws nothing
        const quantities = [...style.matchAll(/quantity="(-?[\d.]+)"/g)].map(m => Number(m[1]));
        assert.deepEqual(quantities, [-24, -12, -6, -3, 0, 9000]);
        // the north east quarter of the world
        assert.equal(url.searchParams.get('bbox'), '0.00,0.00,20037508.34,20037508.34');
        assert.equal(charts.getDepthSource(3, false), charts.getDepthSource(3, false));
    });

    it('accepts a chart of the own only as a chart URL', () => {
        assert.equal(charts.getCustomSource(''), null);
        assert.equal(charts.getCustomSource(undefined), null);
        assert.equal(charts.getCustomSource('https://example.com/chart.png'), null);
        assert.equal(charts.getCustomSource('https://{z}/{x}/{y}'), null);
        assert.equal(charts.getCustomSource('https://example.com/{z}/{x}/{y}.png').attribution, 'example.com');
        assert.equal(charts.getCustomSource('javascript:alert(1)//{z}/{x}/{y}'), null);
        assert.equal(charts.getCustomSource('http://boat:8080/{z}/{x}/{y}.png').url(3, 4, 2), 'http://boat:8080/3/4/2.png');
        assert.equal(charts.getCustomSource('/charts/{z}/{y}/{x}.png').url(3, 4, 2), '/charts/3/2/4.png');
        assert.equal(charts.getCustomSource('http://boat/{z}/{x}/{-y}.png').url(3, 4, 2), 'http://boat/3/4/5.png');
        assert.match(charts.getCustomSource('https://example.com/wms?bbox={bbox}').url(0, 0, 0), /bbox=-20037508\.34,/);
    });
});

describe('Chart plotter: kinds of ships', () => {
    it('knows the kind by the type and catamarans by their size', async () => {
        const { getShipKind } = await import(`${SRC}/ais.ts`);
        const kind = (type, length, beam) => getShipKind({ type, length, beam });
        assert.equal(kind('Sailing', 14, 4), 'sail');
        assert.equal(kind('Sailing', 14, 8), 'sailCat');
        assert.equal(kind('Sailing', 5, 2.5), 'sail', 'a dinghy');
        assert.equal(kind('Sailing'), 'sail');
        assert.equal(kind('Pleasure', 12, 4), 'motor');
        assert.equal(kind('Pleasure', 12, 8), 'motorCat');
        assert.equal(kind('Passenger ship (hazard cat X)', 24, 12), 'ferry');
        assert.equal(kind('High speed craft', 40, 11), 'fast');
        assert.equal(kind('Cargo ship', 180, 28), 'cargo');
        assert.equal(kind('Tanker (no additional information)'), 'tanker');
        assert.equal(kind('Fishing', 12, 5), 'fishing');
        for (const type of ['Tug', 'Towing exceeds 200m or wider than 25m', 'Pilot vessel', 'SAR', 'Law enforcement']) {
            assert.equal(kind(type), 'work', type);
        }
        for (const type of [undefined, '', 'Other', 'Unavailable', 'Spare']) {
            assert.equal(kind(type, 14, 8), 'other', type);
        }
    });
});

describe('Chart plotter: names on the chart', () => {
    const VIEW = { w: 800, h: 500 };
    let nautic;
    before(async () => {
        nautic = await import(`${SRC}/nautic.ts`);
    });

    /** The rectangle a name covers */
    const box = (label, place) => {
        const { x, y, anchor } = nautic.LABEL_PLACES[place];
        const left = anchor === 'start' ? 0 : anchor === 'end' ? label.width : label.width / 2;
        return { x: label.x + x - left, y: label.y + y, w: label.width, h: nautic.LABEL_HEIGHT };
    };
    const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

    it('lets a single name stand right below its ship', () => {
        assert.deepEqual(nautic.placeLabels([{ x: 100, y: 100, width: 80 }], [], VIEW), [0]);
        assert.deepEqual(nautic.placeLabels([], [], VIEW), []);
    });

    it('moves a name to the other side at the edge of the chart', () => {
        const [right, corner] = nautic.placeLabels(
            [
                { x: 780, y: 100, width: 80 },
                { x: 790, y: 495, width: 80 },
            ],
            [],
            VIEW,
        );
        assert.equal(nautic.LABEL_PLACES[right].anchor, 'end');
        assert.equal(corner, 3); // above on the left
    });

    it('covers neither another name nor a ship in a full harbor', () => {
        // berths next to each other, 24 px apart
        const labels = [];
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 20; col++) {
                labels.push({ x: 100 + col * 24, y: 80 + row * 60, width: 90 });
            }
        }
        const symbols = labels.map(({ x, y }) => ({ x: x - 9, y: y - 9, w: 18, h: 18 }));
        const places = nautic.placeLabels(labels, symbols, VIEW);
        const boxes = labels.map((label, i) => places[i] !== null && box(label, places[i])).filter(Boolean);
        assert.ok(boxes.length >= 15 && boxes.length < labels.length, `${boxes.length} names`);
        assert.notEqual(places[0], null, 'the most important one has its name');
        for (let i = 0; i < boxes.length; i++) {
            assert.ok(!symbols.some(symbol => overlap(boxes[i], symbol)));
            for (let j = i + 1; j < boxes.length; j++) {
                assert.ok(!overlap(boxes[i], boxes[j]));
            }
        }
        // no more than wanted
        assert.equal(nautic.placeLabels(labels, symbols, VIEW, 5).filter(place => place !== null).length, 5);
    });

    it('always shows the name of a ship that comes too close', () => {
        const everywhere = [{ x: 0, y: 0, w: 800, h: 500 }];
        const label = { x: 400, y: 250, width: 90 };
        assert.deepEqual(nautic.placeLabels([label], everywhere, VIEW), [null]);
        assert.deepEqual(nautic.placeLabels([{ ...label, always: true }], everywhere, VIEW, 0), [0]);
        // two of them side by side: over a symbol, but not over each other
        const pair = [
            { ...label, always: true },
            { ...label, x: 410, always: true },
        ];
        const places = nautic.placeLabels(pair, everywhere, VIEW);
        assert.ok(!overlap(box(pair[0], places[0]), box(pair[1], places[1])));
    });

    it('leaves a name where it was as long as it fits', () => {
        const label = { x: 400, y: 250, width: 90, place: 3 };
        assert.deepEqual(nautic.placeLabels([label], [], VIEW), [3]);
        const symbol = box(label, 3);
        assert.deepEqual(nautic.placeLabels([label], [symbol], VIEW), [0]);
        assert.deepEqual(nautic.placeLabels([{ ...label, place: 99 }], [], VIEW), [0]);
    });

    it('estimates the width of a name', () => {
        assert.equal(nautic.textWidth('', 12), 0);
        assert.ok(nautic.textWidth('WWW', 12) > nautic.textWidth('ill', 12));
        const width = nautic.textWidth('NORDIC STAR 12', 12);
        assert.ok(width > 95 && width < 125, String(width));
        assert.equal(nautic.textWidth('海', 12), 12);
    });
});

describe('Chart plotter: speed on the track', () => {
    let track;
    before(async () => {
        track = await import(`${SRC}/track.ts`);
    });

    const MIN = 60_000;
    /** 100 px per minute of longitude */
    const toScreen = p => ({ x: (p.lon - 10) * 6000, y: (54 - p.lat) * 6000 });
    const size = { w: 1000, h: 1000 };
    /** To the east, a point per minute */
    const sail = (count, from, kn, sog = kn) =>
        Array.from({ length: count }, (_, i) => ({
            lat: 54,
            lon: from.lon + ((i + 1) * kn) / 60 / 60 / Math.cos(54 * (Math.PI / 180)),
            ts: from.ts + (i + 1) * MIN,
            sog,
        }));

    it('gets the recorded track from the adapter', async () => {
        const asked = [];
        const socket = {
            sendTo: (...args) => {
                asked.push(args);
                return Promise.resolve({ points: [[1000, 54, 10, null]] });
            },
        };
        assert.deepEqual(await track.loadRecordedTrack(socket, 'nmea.0', 1, 2, 3), [
            { lat: 54, lon: 10, ts: 1000, sog: null },
        ]);
        assert.deepEqual(asked, [['nmea.0', 'getTrack', { from: 1, to: 2, max: 3 }]]);
        const denied = { sendTo: () => Promise.reject(new Error('permissionError')) };
        assert.equal(await track.loadRecordedTrack(denied, 'nmea.0', 1, 2, 3), null);
        assert.equal(await track.loadRecordedTrack({ sendTo: async () => null }, 'nmea.0', 1, 2, 3), null);
    });

    it('knows the speed with and without SOG, but not after a gap', () => {
        const a = { lat: 54, lon: 10, ts: 0 };
        const b = { lat: 54 + 1 / 600, lon: 10, ts: MIN };
        assert.ok(Math.abs(track.getLegSpeed(a, b) - 6) < 0.05);
        assert.equal(track.getLegSpeed({ ...a, sog: 4 }, { ...b, sog: 5 }), 4.5);
        assert.equal(track.getLegSpeed(a, { ...b, ts: 6 * MIN }), null);
    });

    it('chooses the colors for the boat, not for a jump of the position', () => {
        const start = { lat: 54, lon: 10, ts: 0, sog: 7 };
        assert.equal(track.getSpeedStep([start, ...sail(200, start, 7)]), 1.5);
        assert.equal(track.getSpeedStep([start, ...sail(200, start, 24)]), 5);
        const jump = [start, ...sail(200, start, 7)];
        jump[100] = { ...jump[100], sog: 80 };
        assert.equal(track.getSpeedStep(jump), 1.5);
        assert.equal(track.getSpeedStep([]), 0.5);
    });

    it('has a part for every speed, a mark every few minutes and no line over a gap', () => {
        const start = { lat: 54, lon: 10, ts: 0, sog: 3 };
        const slow = sail(20, start, 3);
        const fast = sail(20, slow[19], 8);
        const later = { ...fast[19], lon: fast[19].lon + 0.02, ts: fast[19].ts + 60 * MIN };
        const drawn = track.drawTrack([start, ...slow, ...fast, later, ...sail(5, later, 8)], toScreen, 2, size);
        assert.deepEqual(
            drawn.parts.map(({ speed }) => speed),
            // the leg from one speed to the other is between them
            [1, 2, 4, 4],
        );
        assert.equal(drawn.lines.length, 2);
        assert.equal(drawn.gaps.length, 1);
        assert.ok(drawn.markMinutes >= 2 && drawn.markMinutes <= 5, String(drawn.markMinutes));
        const xs = drawn.marks.map(([p, q]) => (p.x + q.x) / 2);
        const steps = xs.slice(1).map((x, i) => x - xs[i]);
        // the fast ones are farther apart
        assert.ok(steps[steps.length - 3] > 2 * steps[1]);
        assert.ok(drawn.marks.every(([p, q]) => Math.abs(p.x - q.x) < 0.1 && Math.abs(p.y - q.y) === 12));
    });

    it('draws thousands of points as only so many as one can see', () => {
        const start = { lat: 54, lon: 10, ts: 0, sog: 5 };
        const points = [start, ...sail(4000, start, 0.5, 5)];
        const { lines } = track.drawTrack(points, toScreen, 2, size);
        assert.equal(lines.length, 1);
        assert.ok(lines[0].length < 2500, String(lines[0].length));
        const last = toScreen(points[4000]);
        assert.deepEqual(lines[0][lines[0].length - 1], last);
        assert.deepEqual(track.drawTrack([], toScreen, 2, size), {
            lines: [],
            parts: [],
            gaps: [],
            marks: [],
            markMinutes: 0,
        });
    });

    it('tells when the boat was at a place', () => {
        const start = { lat: 54, lon: 10, ts: 0, sog: 6 };
        const points = [start, ...sail(10, start, 6)];
        const middle = toScreen({ lat: 54, lon: (points[4].lon + points[5].lon) / 2 });
        const found = track.findOnTrack(points, toScreen, { x: middle.x, y: middle.y + 6 }, 10);
        assert.ok(Math.abs(found.ts - 4.5 * MIN) < 1);
        assert.equal(found.sog, 6);
        assert.equal(track.findOnTrack(points, toScreen, { x: middle.x, y: middle.y + 16 }, 10), null);
        assert.equal(track.findOnTrack([], toScreen, middle, 10), null);
    });
});

describe('Chart plotter: planned route', () => {
    let plan;
    before(async () => {
        plan = await import(`${SRC}/routePlan.ts`);
    });

    const A = { lat: 54, lon: 10 };
    const B = { lat: 54.1, lon: 10 };
    const C = { lat: 54.1, lon: 10.2 };
    const leg = (from, to, more) => ({
        distance: 5,
        points: [
            [from.lat, from.lon],
            [to.lat, to.lon],
        ],
        problems: [],
        ...more,
    });
    const path = (waypoints, legs) =>
        JSON.stringify({ waypoints, safeDepth: 3, speed: 6, distance: 10, minDepth: 2.5, legs });

    const start = (...waypoints) => {
        const written = [];
        const route = new plan.RoutePlan(json => written.push(JSON.parse(json)));
        const legs = waypoints.slice(1).map((to, i) => leg(waypoints[i], to));
        route.update(JSON.stringify(waypoints), path(waypoints, legs), 2);
        return { route, written, state: path(waypoints, legs) };
    };

    it('reads the states of the adapter', () => {
        const { route } = start(A, B, C);
        assert.equal(route.isReady, true);
        assert.equal(route.distance, 10);
        assert.equal(route.speed, 6);
        assert.equal(route.minDepth, 2.5);
        const empty = new plan.RoutePlan(() => {});
        for (const wrong of [undefined, null, '', 'hello', '{"a":1}', '[null,{"lat":"1"}]']) {
            empty.update(wrong, wrong, null);
            assert.deepEqual(empty.waypoints, []);
            assert.equal(empty.isReady, false);
        }
    });

    it('keeps the legs that do not change while the adapter looks for the others', () => {
        const { route, written, state } = start(A, B);
        route.change([...route.waypoints, C]);
        assert.deepEqual(written, [[A, B, C]]);
        assert.deepEqual(
            route.legs.map(({ isReady }) => isReady),
            [true, false],
        );
        // the old value comes once more before the adapter answers
        route.update(JSON.stringify([A, B]), state, 2);
        assert.equal(route.waypoints.length, 3);
        assert.equal(route.isReady, false);
        route.update(JSON.stringify([A, B, C]), state, 1);
        assert.equal(route.isReady, false);
        route.update(JSON.stringify([A, B, C]), path([A, B, C], [leg(A, B), leg(B, C)]), 2);
        assert.equal(route.isReady, true);
        // now another chart may change them
        route.update(JSON.stringify([A, C]), state, 1);
        assert.deepEqual(route.waypoints, [A, C]);
    });

    it('goes back to the waypoints of the adapter if it does not take the others', () => {
        const { route, state } = start(A, B);
        route.change([A]);
        route.update(JSON.stringify([A, B]), state, 2, Date.now() + 1000);
        assert.equal(route.waypoints.length, 1);
        route.update(JSON.stringify([A, B]), state, 2, Date.now() + 10_000);
        assert.equal(route.waypoints.length, 2);
    });

    it('writes a moved waypoint once, and nothing if it was the chart that moved', () => {
        const { route, written, state } = start(A, B, C);
        const moved = { lat: 54.123456789, lon: 10.05 };
        route.drag([A, { lat: 54.12, lon: 10 }, C]);
        route.drag([A, moved, C]);
        // values that come while the finger is down change nothing
        route.update(JSON.stringify([A, B, C]), state, 2);
        assert.deepEqual(route.waypoints[1], moved);
        assert.equal(written.length, 0);
        route.drop();
        assert.deepEqual(written, [[A, { lat: 54.123457, lon: 10.05 }, C]]);
        route.undo();
        assert.deepEqual(route.waypoints, [A, B, C]);
        assert.equal(route.canUndo, false);
        route.drag([A, moved, C]);
        route.cancelDrag();
        route.drop();
        assert.deepEqual(route.waypoints, [A, B, C]);
        assert.equal(written.length, 2);
    });

    it('keeps a straight line straight when a point is added or the way is reversed', () => {
        const { route, written } = start(A, B, C);
        route.toggleDirect(1);
        assert.equal(written[0][1].direct, true);
        // the adapter has to find this way anew, the other one stays
        assert.deepEqual(
            route.legs.map(({ isReady }) => isReady),
            [false, true],
        );
        route.change(route.insert(1, { lat: 54.05, lon: 10.01 }));
        assert.deepEqual(
            route.waypoints.map(({ direct }) => !!direct),
            [false, true, true, false],
        );
        route.reverse();
        assert.deepEqual(
            route.waypoints.map(({ lat, direct }) => [lat, !!direct]),
            [
                [54.1, false],
                [54.1, false],
                [54.05, true],
                [54, true],
            ],
        );
        route.toggleDirect(3);
        assert.equal('direct' in route.waypoints[3], false);
    });

    it('tells a long detour', () => {
        const route = new plan.RoutePlan(() => {});
        const isDetour = distance => {
            route.update(JSON.stringify([A, B]), path([A, B], [leg(A, B, { distance })]), 2);
            return route.legs[0].isDetour;
        };
        // the straight line is 6 NM long
        assert.equal(isDetour(9), false);
        assert.equal(isDetour(40), true);
    });

    it('cuts the bad part out of the way', () => {
        const line = [A, B, C];
        assert.deepEqual(plan.cutLine(line, { lat: 54.05, lon: 10 }, { lat: 54.1, lon: 10.1 }), [
            { lat: 54.05, lon: 10 },
            B,
            { lat: 54.1, lon: 10.1 },
        ]);
        assert.equal(plan.cutLine(line, { lat: 54.02, lon: 10 }, { lat: 54.04, lon: 10 }).length, 2);
        const problem = { type: 'shallow', from: [54.02, 10], to: [54.04, 10] };
        const route = new plan.RoutePlan(() => {});
        route.update(JSON.stringify([A, B]), path([A, B], [leg(A, B, { problems: [problem], noWay: true })]), 3);
        assert.equal(route.legs[0].noWay, true);
        assert.deepEqual(route.legs[0].problems, [
            {
                type: 'shallow',
                points: [
                    { lat: 54.02, lon: 10 },
                    { lat: 54.04, lon: 10 },
                ],
            },
        ]);
    });

    it('has all its words in every language', async () => {
        const { getChartWord } = await import(`${SRC}/chartWords.ts`);
        for (const lang of ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn']) {
            assert.match(getChartWord(lang, 'deletePoint'), /\{n\}/, lang);
            assert.ok(getChartWord(lang, 'planNote').length > 20, lang);
            assert.match(getChartWord(lang, 'tooManyPoints'), /\{n\}/, lang);
            assert.match(getChartWord(lang, 'points'), /\{n\}/, lang);
        }
    });
});

describe('Chart plotter: routes as GPX', () => {
    let gpx;
    before(async () => {
        gpx = await import(`${SRC}/gpx.ts`);
    });

    it('reads the routes a chart plotter saved', () => {
        const file = `<?xml version="1.0" encoding="UTF-8"?>
<!-- <rte><rtept lat="1" lon="1"/><rtept lat="2" lon="2"/></rte> is no route -->
<gpx xmlns="http://www.topografix.com/GPX/1/1" xmlns:rm="http://www.example.com" creator="test" version="1.1">
  <wpt lat="54.5" lon="10.3"><name>BUOY</name></wpt>
  <rte>
    <name>Kiel &amp;
      Laboe</name>
    <extensions><rm:name>other</rm:name></extensions>
    <rtept lat="54.3301" lon="10.1502"><name>KIEL</name><sym>Waypoint</sym></rtept>
    <rtept lon='10.2' lat='54.4'/>
    <rtept lat="54.42" lon="10.21"><name><![CDATA[LABOE <1>]]></name></rtept>
    <rtept lat="95" lon="10"><name>WRONG</name></rtept>
  </rte>
  <rte><name>Short</name><rtept lat="54" lon="10"/></rte>
  <rte><rtept lat="54.1" lon="10.1"></rtept><rtept lat="54.2" lon="10.2"></rtept></rte>
  <trk><name>Track</name><trkseg><trkpt lat="54" lon="10"/><trkpt lat="54.1" lon="10.1"/></trkseg></trk>
</gpx>`;
        assert.deepEqual(gpx.readGpx(file), [
            {
                name: 'Kiel & Laboe',
                points: [
                    { lat: 54.3301, lon: 10.1502, name: 'KIEL' },
                    { lat: 54.4, lon: 10.2 },
                    { lat: 54.42, lon: 10.21, name: 'LABOE <1>' },
                ],
            },
            {
                name: '',
                points: [
                    { lat: 54.1, lon: 10.1 },
                    { lat: 54.2, lon: 10.2 },
                ],
            },
        ]);
    });

    it('takes the waypoints if there is no route', () => {
        const file = `<gpx:gpx xmlns:gpx="http://www.topografix.com/GPX/1/1">
<gpx:metadata><gpx:author><gpx:name>Someone</gpx:name></gpx:author><gpx:name>Trip</gpx:name></gpx:metadata>
<gpx:wpt lat="54.1" lon="10.1"><gpx:name>A &#228;&#x00F6;</gpx:name></gpx:wpt><gpx:wpt lat="-54.2" lon="-10.2"/>
<gpx:trk><gpx:trkseg><gpx:trkpt lat="1" lon="1"/><gpx:trkpt lat="2" lon="2"/></gpx:trkseg></gpx:trk></gpx:gpx>`;
        assert.deepEqual(gpx.readGpx(file), [
            {
                name: 'Trip',
                points: [
                    { lat: 54.1, lon: 10.1, name: 'A äö' },
                    { lat: -54.2, lon: -10.2 },
                ],
            },
        ]);
        assert.deepEqual(gpx.readGpx('<gpx><wpt lat="54" lon="10"/></gpx>'), []);
        assert.deepEqual(gpx.readGpx('<gpx><trk><trkseg><trkpt lat="1" lon="1"/><trkpt lat="2" lon="2"/></trkseg></trk></gpx>'), []);
        assert.deepEqual(gpx.readGpx('no file of a route'), []);
    });

    it('writes the way the boat goes, and reads it back', () => {
        const waypoints = [
            { lat: 54.33, lon: 10.15, name: 'Kiel <Hafen> & "Co"' },
            { lat: 54.4, lon: 10.2, direct: true },
            { lat: 54.42, lon: 10.21 },
        ];
        const legs = [
            { points: [waypoints[0], waypoints[1]] },
            { points: [waypoints[1], { lat: 54.41, lon: 10.19 }, { lat: 54.415, lon: 10.2 }, waypoints[2]] },
        ];
        const points = gpx.getRoutePoints(waypoints, legs);
        assert.deepEqual(
            points.map(p => p.name),
            ['Kiel <Hafen> & "Co"', 'WP2', 'WP2-1', 'WP2-2', 'WP3'],
        );
        const text = gpx.writeGpx('Route 22.12 14:05', points, new Date(Date.UTC(2026, 11, 22, 13, 5, 7, 123)));
        assert.match(text, /<time>2026-12-22T13:05:07Z<\/time>/);
        assert.match(
            text,
            /<rtept lat="54.330000" lon="10.150000"><name>Kiel &lt;Hafen&gt; &amp; &quot;Co&quot;<\/name><\/rtept>/,
        );
        assert.deepEqual(gpx.readGpx(text), [{ name: 'Route 22.12 14:05', points }]);
    });
});
