const assert = require('node:assert/strict');
const { existsSync, mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const {
    imageType,
    OFFLINE_PAUSE_MS,
    PARALLEL,
    quadKey,
    RETRIES,
    SatelliteTiles,
    satelliteUrl,
} = require('../build/lib/satelliteTiles');

/** No waiting between two tries */
const NO_WAIT = async () => {};

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

/** A tile server that counts the questions; `answer` decides what it says */
function server(answer = () => ({ type: 'image/jpeg', data: JPEG })) {
    const urls = [];
    const download = async url => {
        urls.push(url);
        return answer(url);
    };
    return { urls, download };
}

describe('Satellite pictures', () => {
    let folder;
    beforeEach(() => {
        folder = mkdtempSync(join(tmpdir(), 'nmea-satellite-'));
    });
    afterEach(() => rmSync(folder, { recursive: true, force: true }));

    it('builds the addresses of Esri, Bing and Google', () => {
        // the example of the Bing documentation: tile 3/5 at level 3
        assert.equal(quadKey(3, 3, 5), '213');
        assert.equal(
            satelliteUrl('esri', 15, 17313, 10524),
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/15/10524/17313',
        );
        assert.equal(satelliteUrl('bing', 3, 3, 5), 'https://ecn.t0.tiles.virtualearth.net/tiles/a213.jpeg?g=15000');
        assert.equal(satelliteUrl('google', 15, 17313, 10524), 'https://mt1.google.com/vt/lyrs=s&x=17313&y=10524&z=15');
    });

    it('asks only for tiles that exist', () => {
        assert.ok(SatelliteTiles.isValid('bing', 3, 7, 0));
        assert.ok(!SatelliteTiles.isValid('bing', 3, 8, 0), 'outside the world');
        assert.ok(!SatelliteTiles.isValid('osm', 3, 1, 1), 'unknown source');
        assert.ok(!SatelliteTiles.isValid('toString', 3, 1, 1), 'no source');
        assert.ok(!SatelliteTiles.isValid('esri', 1.5, 0, 0), 'zoom');
        assert.ok(!SatelliteTiles.isValid('esri', 3, '1', 1), 'text');
    });

    it('knows the pictures by their first bytes', () => {
        assert.equal(imageType(JPEG), 'image/jpeg');
        assert.equal(imageType(Buffer.from('89504e470d0a1a0a0000', 'hex')), 'image/png');
        assert.equal(imageType(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), 'image/webp');
        assert.equal(imageType(Buffer.from('<!DOCTYPE html>')), null);
    });

    it('keeps a tile and gives it again without the server', async () => {
        const { urls, download } = server();
        const tile = await new SatelliteTiles(folder, download).get('google', 15, 17313, 10524);
        assert.deepEqual(tile, { type: 'image/jpeg', data: JPEG });
        assert.ok(existsSync(join(folder, 'google', '15', '17313', '10524')));
        // a new start of the adapter: the tile comes from the folder
        const again = await new SatelliteTiles(folder, download).get('google', 15, 17313, 10524);
        assert.deepEqual(again, tile);
        assert.equal(urls.length, 1);
    });

    it('asks once for a tile that two devices want at the same time', async () => {
        const { urls, download } = server();
        const tiles = new SatelliteTiles(folder, download);
        const [a, b] = await Promise.all([tiles.get('esri', 10, 1, 2), tiles.get('esri', 10, 1, 2)]);
        assert.deepEqual(a, b);
        assert.equal(urls.length, 1);
    });

    it('keeps no tile that the server has not', async () => {
        const { urls, download } = server(() => null);
        const tiles = new SatelliteTiles(folder, download);
        assert.equal(await tiles.get('bing', 19, 10000, 250000), null);
        assert.ok(!existsSync(join(folder, 'bing')));
        // asked again: perhaps it has it later
        assert.equal(await tiles.get('bing', 19, 10000, 250000), null);
        assert.equal(urls.length, 2);
    });

    it('does not wait for the server without internet, and shows what it keeps', async () => {
        let now = 1_000_000;
        let isOnline = true;
        const { urls, download } = server(() => {
            if (!isOnline) {
                throw new Error('fetch failed');
            }
            return { type: 'image/jpeg', data: JPEG };
        });
        const tiles = new SatelliteTiles(folder, download, () => now, NO_WAIT);
        assert.ok(await tiles.get('esri', 12, 1, 1));
        isOnline = false;
        assert.equal(await tiles.get('esri', 12, 2, 2), null);
        assert.equal(urls.length, 1 + 1 + RETRIES);
        // in the pause the server is not asked, a kept tile is still there
        assert.equal(await tiles.get('esri', 12, 3, 3), null);
        assert.ok(await tiles.get('esri', 12, 1, 1));
        assert.equal(urls.length, 1 + 1 + RETRIES);
        now += OFFLINE_PAUSE_MS + 1;
        isOnline = true;
        assert.ok(await tiles.get('esri', 12, 3, 3));
        assert.equal(urls.length, 2 + 1 + RETRIES);
    });

    it('tries again when the server closes the connection', async () => {
        let failures = 1;
        const { urls, download } = server(() => {
            if (failures-- > 0) {
                throw new Error('fetch failed: ECONNRESET');
            }
            return { type: 'image/jpeg', data: JPEG };
        });
        const tiles = new SatelliteTiles(folder, download, Date.now, NO_WAIT);
        assert.ok(await tiles.get('esri', 16, 34615, 20923));
        assert.equal(urls.length, 2);
        // no pause: the next tile is asked for
        assert.ok(await tiles.get('esri', 16, 34616, 20923));
        assert.equal(urls.length, 3);
    });

    it('loads only so many tiles at the same time', async () => {
        let running = 0;
        let most = 0;
        const download = async () => {
            running++;
            most = Math.max(most, running);
            await new Promise(resolve => setTimeout(resolve, 5));
            running--;
            return { type: 'image/jpeg', data: JPEG };
        };
        const tiles = new SatelliteTiles(folder, download, Date.now, NO_WAIT);
        const all = await Promise.all(Array.from({ length: 20 }, (_, i) => tiles.get('google', 10, i, 7)));
        assert.equal(all.filter(Boolean).length, 20);
        assert.equal(most, PARALLEL);
    });

    it('passes the tiles on without a folder', async () => {
        const { download } = server();
        assert.ok(await new SatelliteTiles('', download).get('esri', 1, 0, 0));
    });

    it('builds the same addresses in the chart plotter', async () => {
        const plotter = await import('../src-webcomponents/src/satellite.ts');
        for (const name of plotter.SATELLITE_NAMES) {
            for (const [z, x, y] of [
                [3, 3, 5],
                [15, 17313, 10524],
                [19, 280000, 170000],
            ]) {
                assert.equal(
                    plotter.satelliteUrl(name, z, x, y),
                    satelliteUrl(name, z, x, y),
                    `${name} ${z}/${x}/${y}`,
                );
            }
        }
    });
});
