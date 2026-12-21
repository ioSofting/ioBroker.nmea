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

    it('draws the arrow of the wind towards the boat, wider and longer in a strong wind', () => {
        // the points of the path: tip, head right, shaft right, end right, end left, shaft left, head left
        const read = arrow => arrow.path.match(/-?[\d.]+ -?[\d.]+/g).map(p => p.split(' ').map(Number));
        const weak = nautic.windArrow(5, 30);
        const strong = nautic.windArrow(30, 30);
        assert.deepEqual(read(weak)[0], [0, -30], 'the tip is next to the boat');
        for (const arrow of [weak, strong]) {
            assert.ok(read(arrow).every(([, y]) => y <= -30 && y >= -arrow.tail));
        }
        assert.ok(read(strong)[3][0] > read(weak)[3][0], 'wider');
        assert.ok(strong.tail > weak.tail, 'longer');
        // it does not grow without end, and needs no speed
        assert.deepEqual(nautic.windArrow(90, 30), nautic.windArrow(40, 30));
        assert.deepEqual(nautic.windArrow(null, 30), nautic.windArrow(0, 30));
    });

    it('keeps the label off the arrow in every direction', () => {
        near(nautic.labelDistance(90, 24, 0), 12, 1e-9, 'above');
        near(nautic.labelDistance(90, 24, 90), 45, 1e-9, 'beside');
        near(nautic.labelDistance(90, 24, 180), 12, 1e-9, 'below');
        for (let deg = 0; deg < 360; deg += 5) {
            const d = nautic.labelDistance(90, 24, deg);
            const { x, y } = nautic.polar(0, 0, d, deg);
            // the end of the arrow is on the edge of the label
            near(Math.max(Math.abs(x) / 45, Math.abs(y) / 12), 1, 1e-9, `${deg}°`);
        }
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
    before(async () => {
        ({ closestApproach, movePoint } = await import(`${SRC}/nautic.ts`));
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
