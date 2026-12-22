const assert = require('node:assert/strict');

// the sources of the web components: Node strips the types itself (engines: >= 22.19)
const SRC = '../src-webcomponents/src';

const LIST = 'marine-vision.0.boats.list';
const ALIVE = 'system.adapter.marine-vision.0.alive';
const NOW = 1_800_000_000_000;
const STALE = 10 * 60_000;

const WITH_AIS = { id: 'm237', mmsi: 237, name: 'ANNA', source: 'ais', lat: 54.33, lon: 10.15, image: NOW, seen: NOW };
const WITHOUT_AIS = {
    id: 'b3',
    mmsi: null,
    name: '',
    source: 'image',
    lat: 54.3301,
    lon: 10.1531,
    distance: 60,
    bearing: 330,
    min: 55,
    max: null,
    certain: true,
    image: NOW,
    seen: NOW,
};

describe('Chart plotter: boats marine-vision sees', () => {
    let vision;
    before(async () => {
        vision = await import(`${SRC}/vision.ts`);
    });

    const states = (list, alive = true) => ({
        [LIST]: { val: JSON.stringify(list) },
        [ALIVE]: { val: alive },
    });

    it('finds the lists of all instances', async () => {
        const ids = await vision.findVisionStates({
            getObjectViewSystem: (type, start) => {
                assert.equal(type, 'state');
                assert.equal(start, 'marine-vision.');
                return Promise.resolve({ [LIST]: {}, 'marine-vision.0.boats.count': {}, 'marine-vision.1.boats.list': {} });
            },
        });
        assert.deepEqual(ids, [
            LIST,
            ALIVE,
            'marine-vision.1.boats.list',
            'system.adapter.marine-vision.1.alive',
        ]);
        assert.deepEqual(await vision.findVisionStates({ getObjectViewSystem: () => Promise.reject(new Error('no')) }), []);
    });

    it('takes only the instances that are chosen in the settings', () => {
        const other = ['marine-vision.10.boats.list', 'system.adapter.marine-vision.10.alive'];
        const second = ['marine-vision.1.boats.list', 'system.adapter.marine-vision.1.alive'];
        const all = [LIST, ALIVE, ...second, ...other];
        assert.deepEqual(vision.selectVisionStates(all, '*'), all);
        // settings of an older version, or not allowed to read them
        assert.deepEqual(vision.selectVisionStates(all, undefined), all);
        assert.deepEqual(vision.selectVisionStates(all, 'marine-vision.1'), second);
        assert.deepEqual(vision.selectVisionStates(all, 'marine-vision.2'), []);
        assert.deepEqual(vision.selectVisionStates(all, ''), []);
        assert.deepEqual(vision.selectVisionStates([], 'marine-vision.0'), []);
    });

    it('knows no boats and no pictures without marine-vision', () => {
        const boats = new vision.VisionBoats();
        boats.update([LIST, ALIVE], states([WITH_AIS, WITHOUT_AIS]), NOW, STALE);
        assert.equal(boats.getEstimated(() => false).length, 1);
        // switched off in the settings
        boats.update([], {}, NOW, STALE);
        assert.deepEqual(boats.getEstimated(() => false), []);
        assert.equal(boats.getShip('237'), undefined);
    });

    it('reads the boats and leaves out what has no position', () => {
        const boats = vision.parseVisionBoats(
            JSON.stringify([WITH_AIS, WITHOUT_AIS, null, { id: 'x', lat: null, lon: 1 }, { lat: 1, lon: 1 }]),
            'marine-vision.0',
        );
        assert.equal(boats.length, 2);
        assert.equal(boats[0].mmsi, '237');
        assert.equal(boats[0].estimated, false);
        assert.deepEqual(
            [boats[1].key, boats[1].mmsi, boats[1].estimated, boats[1].min, boats[1].max],
            ['marine-vision.0/b3', '', true, 55, null],
        );
        for (const broken of ['{', '{}', null, undefined, 5]) {
            assert.deepEqual(vision.parseVisionBoats(broken, 'marine-vision.0'), []);
        }
    });

    it('draws only boats the chart does not show as AIS targets', () => {
        const boats = new vision.VisionBoats();
        const lost = { ...WITHOUT_AIS, id: 'm99', mmsi: 99, name: 'BERTA' };
        boats.update([LIST, ALIVE], states([WITH_AIS, WITHOUT_AIS, lost]), NOW, STALE);
        assert.deepEqual(
            boats.getEstimated(() => false).map(b => b.id),
            ['b3', 'm99'],
        );
        assert.deepEqual(
            boats.getEstimated(mmsi => mmsi === '99').map(b => b.id),
            ['b3'],
        );
        assert.equal(boats.getShip('237').id, 'm237');
        assert.equal(boats.getShip('1'), undefined);
    });

    it('lets the boats of a stopped instance get old', () => {
        const boats = new vision.VisionBoats();
        const old = { ...WITHOUT_AIS, seen: NOW - STALE - 1 };
        boats.update([LIST, ALIVE], states([old]), NOW, STALE);
        assert.equal(boats.getEstimated(() => false).length, 1, 'a boat in the harbor stays');
        boats.update([LIST, ALIVE], states([old], false), NOW, STALE);
        assert.equal(boats.getEstimated(() => false).length, 0);
        boats.update([LIST, ALIVE], states([WITHOUT_AIS], false), NOW, STALE);
        assert.equal(boats.getEstimated(() => false).length, 1);
    });

    it('loads a picture once and again when there is a newer one', async () => {
        const boats = new vision.VisionBoats();
        const asked = [];
        let answer = { data: 'QUJD', time: NOW, approx: true };
        const socket = {
            sendTo: (...args) => {
                asked.push(args);
                return Promise.resolve(answer);
            },
        };
        const load = async boat => {
            let first;
            await new Promise(resolve => {
                first = boats.getPhoto(socket, boat, resolve);
            });
            return first;
        };
        const [boat] = vision.parseVisionBoats([WITHOUT_AIS], 'marine-vision.0');
        assert.equal((await load(boat)).time, NOW, 'a place for the picture while it is loaded');
        assert.deepEqual(asked, [['marine-vision.0', 'boatImage', { id: 'b3' }]]);
        const photo = boats.getPhoto(socket, boat, assert.fail);
        assert.equal(photo.src, 'data:image/jpeg;base64,QUJD');
        assert.equal(photo.approx, true);

        answer = { data: 'REVG', time: NOW + 1 };
        const before = await load({ ...boat, image: NOW + 1 });
        assert.ok(before, 'the old picture stays until the new one is there');
        assert.equal(boats.getPhoto(socket, { ...boat, image: NOW + 1 }, assert.fail).src, 'data:image/jpeg;base64,REVG');
        assert.equal(asked.length, 2);
    });

    it('shows nothing without a picture and does not ask again at once after a failure', async () => {
        const boats = new vision.VisionBoats();
        let count = 0;
        const socket = {
            sendTo: () => {
                count++;
                return Promise.resolve({ error: 'Kein Bild von diesem Boot' });
            },
        };
        const [boat] = vision.parseVisionBoats([WITHOUT_AIS], 'marine-vision.0');
        assert.equal(boats.getPhoto(socket, { ...boat, image: null }, assert.fail), null);
        assert.equal(count, 0);
        await new Promise(resolve => boats.getPhoto(socket, boat, resolve));
        assert.equal(boats.getPhoto(socket, boat, assert.fail), null);
        assert.equal(count, 1);
    });
});
