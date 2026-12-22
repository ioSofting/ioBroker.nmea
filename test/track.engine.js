const assert = require('node:assert/strict');
const { mkdtempSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { simplifyTrack, TrackRecorder } = require('../build/lib/trackRecorder');

const START = Date.UTC(2026, 5, 1, 10, 0, 0);
const M = 1 / 111195;
const KN = 1852 / 3600;

describe('Track recorder', () => {
    let folder;
    beforeEach(() => (folder = mkdtempSync(join(tmpdir(), 'nmea-track-'))));
    afterEach(() => rmSync(folder, { recursive: true, force: true }));

    const start = async (options = {}, recording = undefined) => {
        const adapter = {
            namespace: 'nmea.0',
            states: {},
            log: { warn: t => assert.fail(t) },
            setObjectNotExistsAsync: async () => {},
            subscribeStatesAsync: async () => {},
            getStateAsync: async () => (recording === undefined ? null : { val: recording }),
            setState: async (id, val, ack) => (adapter.states[id] = { val, ack }),
            setInterval: () => 1,
            clearInterval: () => {},
        };
        const recorder = new TrackRecorder(adapter, { folder, ...options });
        await recorder.start();
        const boat = { t: START, lat: 0, lon: 0 };
        /** Sails for some seconds; 5 positions per second, as the bus sends them */
        const sail = (seconds, knots, course, noise = 0) => {
            for (let i = 0; i < seconds * 5; i++) {
                const d = (knots * KN * M) / 5;
                boat.t += 200;
                boat.lat += d * Math.cos((course * Math.PI) / 180);
                boat.lon += d * Math.sin((course * Math.PI) / 180);
                recorder.onSog(knots * KN + noise * Math.sin(i / 3), boat.t);
                recorder.onPosition(boat.lat + noise * 3 * M * Math.sin(i / 7), boat.lon, boat.t);
            }
        };
        const read = max => recorder.read(START - 1, boat.t + 1, max);
        return { adapter, recorder, boat, sail, read };
    };

    it('keeps few points on a straight way and all corners', async () => {
        const { sail, read, boat } = await start();
        sail(600, 6, 90);
        const corner = { ...boat };
        sail(600, 6, 0);
        const points = await read();
        assert.ok(points.length >= 20 && points.length <= 26, String(points.length));
        const nearest = Math.min(...points.map(p => Math.hypot(p[1] - corner.lat, p[2] - corner.lon) / M));
        assert.ok(nearest < 15, String(nearest));
        assert.ok(points.every(p => Math.abs(p[3] - 6) < 0.1));
        assert.ok(points.every((p, i) => !i || p[0] > points[i - 1][0]));
    });

    it('notices another speed at once', async () => {
        const { sail, read } = await start();
        sail(30, 4, 90);
        sail(60, 8, 90);
        const speeds = (await read()).map(p => p[3]);
        assert.ok(speeds.some(v => v > 4.5 && v < 7), String(speeds));
        assert.ok(speeds.at(-1) > 7.8);
    });

    it('writes nothing while the boat swings at anchor', async () => {
        const { sail, read } = await start();
        sail(60, 5, 90);
        // it stops within a minute
        sail(60, 0.2, 0);
        const before = (await read()).length;
        for (let i = 0; i < 60; i++) {
            sail(30, 0.2, i * 6, 0.02);
        }
        const during = (await read()).length;
        assert.ok(during - before <= 3, `${before} ${during}`);
        sail(180, 5, 90);
        const points = await read();
        // it left when it left: the half hour at anchor is no slow way
        const leaving = points.findIndex((p, i) => i && p[0] - points[i - 1][0] > 20 * 60_000);
        assert.ok(leaving > 0);
        assert.ok(Math.hypot(points[leaving][1] - points[leaving - 1][1], points[leaving][2] - points[leaving - 1][2]) < 100 * M);
    });

    it('calculates the speed if there is no SOG, and stops with a gap', async () => {
        const { recorder, boat, read, sail } = await start();
        for (let i = 0; i < 120; i++) {
            boat.t += 1000;
            boat.lon += 5 * KN * M;
            recorder.onPosition(boat.lat, boat.lon, boat.t);
        }
        assert.ok((await read()).length >= 3);
        boat.t += 3_600_000;
        boat.lon += 0.1;
        sail(5, 6, 90);
        const points = await read();
        const gap = points.findIndex((p, i) => i && p[0] - points[i - 1][0] > 3_500_000);
        assert.ok(gap > 0);
        // the end of the first part is where the boat really was
        assert.ok(Math.abs(points[gap - 1][2] - 120 * 5 * KN * M) < 10 * M);
    });

    it('can be switched off, and stays off', async () => {
        const { adapter, recorder, sail, read } = await start();
        sail(60, 6, 90);
        await recorder.onStateChange('nmea.0.track.recording', { val: false, ack: false });
        assert.deepEqual(adapter.states['track.recording'], { val: false, ack: true });
        const before = (await read()).length;
        sail(300, 6, 90);
        assert.equal((await read()).length, before);
        assert.equal((await start({}, false)).recorder.isRecording, false);
    });

    it('writes a file per day, survives a restart and a line that was cut off', async () => {
        const { boat, recorder, sail } = await start();
        boat.t = Date.UTC(2026, 5, 1, 23, 55);
        sail(600, 6, 90);
        recorder.stop();
        assert.deepEqual(readdirSync(folder), ['2026-06-01.csv', '2026-06-02.csv']);
        writeFileSync(join(folder, '2026-06-02.csv'), `${START + DAY};0.1`, { flag: 'a' });
        const again = await start();
        const points = await again.recorder.read(START, boat.t);
        assert.ok(points.length >= 10);
        assert.equal((await again.recorder.read(Date.UTC(2026, 5, 2), boat.t)).length < points.length, true);
    });

    it('deletes old tracks only if it is told to', async () => {
        writeFileSync(join(folder, '2020-01-01.csv'), '');
        writeFileSync(join(folder, 'notes.txt'), '');
        await start();
        assert.equal(readdirSync(folder).length, 2);
        await start({ days: 365 });
        assert.deepEqual(readdirSync(folder), ['notes.txt']);
    });

    it('leaves out points without changing the shape', () => {
        const points = Array.from({ length: 4000 }, (_v, i) => [START + i * 1000, Math.sin(i / 300) * 0.05, i * 1e-4, 5]);
        const few = simplifyTrack(points, 300);
        assert.ok(few.length <= 300 && few.length > 20, String(few.length));
        assert.deepEqual([few[0], few.at(-1)], [points[0], points.at(-1)]);
        assert.equal(simplifyTrack(points, 5000).length, 4000);
    });

    const DAY = 24 * 3_600_000;
});
