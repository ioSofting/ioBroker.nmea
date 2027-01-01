const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
    NoForeignLand,
    PointChooser,
    distanceM,
    isPosition,
    trackBody,
    KEEP_ALIVE_MS,
    LOOK_MS,
    MAX_POINTS,
    MAX_WAITING,
} = require('../build/lib/noForeignLand');

/** In the Channel, far from any boat */
const START = { lat: 49.2, lon: -2.4 };
const M_PER_DEG_LAT = 111_195;

/** An adapter that only remembers what it got */
function fakeAdapter() {
    const states = {};
    const warnings = [];
    return {
        states,
        warnings,
        log: { info: () => {}, warn: text => warnings.push(text), debug: () => {}, error: () => {} },
        setObjectNotExistsAsync: async () => {},
        setState: async (id, val) => {
            states[id] = val;
        },
        setTimeout: (cb, ms) => setTimeout(cb, ms),
        clearTimeout: t => clearTimeout(t),
        setInterval: (cb, ms) => setInterval(cb, ms),
        clearInterval: t => clearInterval(t),
    };
}

function tempFile() {
    return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nfl-')), 'noforeignland.json');
}

/**
 * A boat that goes north at a speed; a position every second
 *
 * @param nfl where the positions go
 * @param clock the clock of the test
 * @param knots the speed
 * @param seconds so long
 */
function sail(nfl, clock, knots, seconds) {
    const step = (knots * 1852) / 3600 / M_PER_DEG_LAT;
    for (let i = 0; i < seconds; i++) {
        clock.now += 1000;
        clock.lat += step;
        nfl.onPosition(clock.lat, START.lon);
    }
}

function makeNfl(post, options = {}) {
    const adapter = fakeAdapter();
    const clock = { now: Date.UTC(2026, 5, 1, 8), lat: START.lat };
    const nfl = new NoForeignLand(
        adapter,
        { boatKey: 'boat-key', appKey: 'app-key', file: options.file || tempFile(), userAgent: 'ioBroker.nmea/test' },
        { post, now: () => clock.now, wait: async () => {} },
    );
    return { nfl, adapter, clock };
}

describe('noforeignland', () => {
    it('knows a position and measures distances', () => {
        assert.equal(isPosition(49.2, -2.4), true);
        assert.equal(isPosition(0, 0), false);
        assert.equal(isPosition(91, 0), false);
        assert.equal(isPosition(null, 3), false);
        assert.equal(isPosition(Number.NaN, 3), false);
        // one minute of latitude is a nautical mile
        assert.ok(Math.abs(distanceM({ lat: 49, lon: -2 }, { lat: 49 + 1 / 60, lon: -2 }) - 1853) < 3);
        // across 180°
        assert.ok(distanceM({ lat: 0, lon: 179.9995 }, { lat: 0, lon: -179.9995 }) < 120);
    });

    it('keeps the passage and leaves out swinging at anchor', () => {
        const chooser = new PointChooser();
        const t0 = Date.UTC(2026, 5, 1);
        // at anchor: a few meters to and fro every 10 s, for an hour
        let kept = 0;
        for (let i = 0; i < 360; i++) {
            const jitter = ((i % 7) - 3) * 4; // up to 12 m
            kept += chooser.take({ time: t0 + i * LOOK_MS, lat: START.lat + jitter / M_PER_DEG_LAT, lon: START.lon })
                ? 1
                : 0;
        }
        assert.equal(kept, 1, 'only the first position');

        // 5 kn for 10 minutes: a point every minute, 154 m apart
        const sailing = new PointChooser();
        const points = [];
        for (let i = 0; i <= 60; i++) {
            const fix = { time: t0 + i * LOOK_MS, lat: START.lat + (i * 10 * 2.572) / M_PER_DEG_LAT, lon: START.lon };
            if (sailing.take(fix)) {
                points.push(fix);
            }
        }
        assert.equal(points.length, 11);
        for (let i = 1; i < points.length; i++) {
            assert.equal(points[i].time - points[i - 1].time, 60_000);
        }

        // 2 kn: 80 m take 78 s, so a point every 80 s
        const slow = new PointChooser();
        const times = [];
        for (let i = 0; i <= 60; i++) {
            const fix = { time: t0 + i * LOOK_MS, lat: START.lat + (i * 10 * 1.0289) / M_PER_DEG_LAT, lon: START.lon };
            if (slow.take(fix)) {
                times.push(fix.time - t0);
            }
        }
        assert.deepEqual(times.slice(0, 4), [0, 80_000, 160_000, 240_000]);

        // 1 kn is too slow, also for 200 m in more than a minute
        const drifting = new PointChooser({ time: t0 - 3_600_000, lat: START.lat - 0.01, lon: START.lon });
        assert.equal(drifting.take({ time: t0, lat: START.lat, lon: START.lon }), true, 'the first after a restart');
        assert.equal(
            drifting.take({ time: t0 + 400_000, lat: START.lat + 200 / M_PER_DEG_LAT, lon: START.lon }),
            false,
        );
    });

    it('sends the form as noforeignland wants it', async () => {
        const sent = [];
        const { nfl, adapter, clock } = makeNfl(async (body, headers) => {
            sent.push({ body, headers });
            return { status: 200, text: '{"status":"ok"}' };
        });
        await nfl.start(false);
        sail(nfl, clock, 6, 300);
        assert.equal(nfl.waitingCount, 5, 'a point a minute');
        await nfl.send();
        assert.equal(sent.length, 1);
        assert.equal(sent[0].headers['X-NFL-API-Key'], 'app-key');
        assert.equal(sent[0].headers['Content-Type'], 'application/x-www-form-urlencoded');
        assert.equal(sent[0].headers['User-Agent'], 'ioBroker.nmea/test');
        const form = new URLSearchParams(sent[0].body);
        assert.equal(form.get('boatApiKey'), 'boat-key');
        const track = JSON.parse(form.get('track'));
        assert.equal(track.length, 5);
        assert.equal(Number(form.get('timestamp')), track[4][0], 'the time of the last point');
        // [ms, lat, lon], the oldest first, going north
        for (let i = 1; i < track.length; i++) {
            assert.ok(track[i][0] > track[i - 1][0]);
            assert.ok(track[i][1] > track[i - 1][1]);
            assert.equal(track[i][2], START.lon);
        }
        assert.equal(nfl.waitingCount, 0);
        assert.equal(adapter.states['noForeignLand.waiting'], 0);
        assert.equal(adapter.states['noForeignLand.lastSent'], clock.now);
        assert.equal(adapter.states['noForeignLand.error'], '');

        // what went does not go again
        await nfl.send();
        assert.equal(sent.length, 1);
        nfl.stop();
    });

    it('rounds the positions and carries many points in pieces', async () => {
        const body = trackBody(
            [
                { time: 1, lat: 49.123456789, lon: -2.987654321 },
                { time: 2, lat: 49.2, lon: -2.4 },
            ],
            'k',
        );
        assert.deepEqual(JSON.parse(new URLSearchParams(body).get('track')), [
            [1, 49.1234568, -2.9876543],
            [2, 49.2, -2.4],
        ]);

        const sizes = [];
        const file = tempFile();
        const waiting = [];
        for (let i = 0; i < 2500; i++) {
            waiting.push({ time: Date.UTC(2026, 5, 1) + i * 60_000, lat: START.lat + i * 0.001, lon: START.lon });
        }
        fs.writeFileSync(file, JSON.stringify({ lastSent: 0, kept: waiting[2499], waiting }));
        const { nfl } = makeNfl(
            async body => {
                sizes.push(JSON.parse(new URLSearchParams(body).get('track')).length);
                return { status: 200, text: '{"status":"ok"}' };
            },
            { file },
        );
        await nfl.start(false);
        assert.equal(nfl.waitingCount, 2500, 'read from the file');
        await nfl.send();
        assert.deepEqual(sizes, [MAX_POINTS, MAX_POINTS, 500]);
        nfl.stop();
    });

    it('tries again only when the server fails, and keeps the points', async () => {
        // 503, then ok
        let calls = 0;
        let run = makeNfl(async () => {
            calls++;
            return calls === 1 ? { status: 503, text: '' } : { status: 200, text: '{"status":"ok"}' };
        });
        await run.nfl.start(false);
        sail(run.nfl, run.clock, 6, 120);
        await run.nfl.send();
        assert.equal(calls, 2);
        assert.equal(run.nfl.waitingCount, 0);
        run.nfl.stop();

        // a wrong key: not again now, the points wait, one warning
        calls = 0;
        run = makeNfl(async () => {
            calls++;
            return { status: 200, text: '{"status":"error","message":"Invalid boat API key"}' };
        });
        await run.nfl.start(false);
        sail(run.nfl, run.clock, 6, 120);
        await run.nfl.send();
        await run.nfl.send();
        assert.equal(calls, 2, 'one request a sending');
        assert.equal(run.nfl.waitingCount, 2);
        assert.equal(run.adapter.states['noForeignLand.error'], 'Invalid boat API key');
        assert.equal(run.adapter.warnings.length, 1, 'the same error is told once');
        run.nfl.stop();

        // 401
        calls = 0;
        run = makeNfl(async () => {
            calls++;
            return { status: 401, text: 'Unauthorized' };
        });
        await run.nfl.start(false);
        sail(run.nfl, run.clock, 6, 120);
        await run.nfl.send();
        assert.equal(calls, 1);
        assert.equal(run.adapter.states['noForeignLand.error'], 'HTTP 401: Unauthorized');
        run.nfl.stop();

        // no internet: three tries, the points wait
        calls = 0;
        run = makeNfl(async () => {
            calls++;
            throw new Error('getaddrinfo EAI_AGAIN www.noforeignland.com');
        });
        await run.nfl.start(false);
        sail(run.nfl, run.clock, 6, 120);
        await run.nfl.send();
        assert.equal(calls, 3);
        assert.equal(run.nfl.waitingCount, 2);
        assert.equal(run.adapter.states['noForeignLand.waiting'], 2);
        run.nfl.stop();

        // 2xx without a readable answer: stored, so not sent twice
        calls = 0;
        run = makeNfl(async () => {
            calls++;
            return { status: 200, text: '<html' };
        });
        await run.nfl.start(false);
        sail(run.nfl, run.clock, 6, 120);
        await run.nfl.send();
        await run.nfl.send();
        assert.equal(calls, 1);
        assert.equal(run.nfl.waitingCount, 0);
        run.nfl.stop();
    });

    it('sends the position once a day without movement, and keeps the points over a restart', async () => {
        const file = tempFile();
        const tracks = [];
        const post = async body => {
            tracks.push(JSON.parse(new URLSearchParams(body).get('track')));
            return { status: 200, text: '{"status":"ok"}' };
        };
        let run = makeNfl(post, { file });
        await run.nfl.start(false);
        // never sent: the position goes at the first sending
        run.nfl.onPosition(START.lat, START.lon);
        await run.nfl.send();
        assert.equal(tracks.length, 1);
        assert.equal(tracks[0].length, 1);

        // at anchor for 23 h: nothing
        for (let i = 0; i < 23 * 6; i++) {
            run.clock.now += 10 * 60_000;
            run.nfl.onPosition(START.lat + ((i % 3) * 3) / M_PER_DEG_LAT, START.lon);
            await run.nfl.send();
        }
        assert.equal(tracks.length, 1);
        // after a day: once more
        for (let i = 0; i < 12; i++) {
            run.clock.now += 10 * 60_000;
            run.nfl.onPosition(START.lat, START.lon);
            await run.nfl.send();
        }
        assert.equal(tracks.length, 2);
        assert.ok(tracks[1][0][0] - tracks[0][0][0] >= KEEP_ALIVE_MS);

        // points that could not go wait in the file for the next start
        run.nfl.stop();
        const failing = makeNfl(
            async () => {
                throw new Error('offline');
            },
            { file },
        );
        failing.clock.now = run.clock.now;
        await failing.nfl.start(false);
        sail(failing.nfl, failing.clock, 6, 180);
        await failing.nfl.send();
        assert.equal(failing.nfl.waitingCount, 3);
        failing.nfl.stop();

        run = makeNfl(post, { file });
        run.clock.now = failing.clock.now + 60_000;
        await run.nfl.start(false);
        assert.equal(run.nfl.waitingCount, 3);
        await run.nfl.send();
        assert.equal(tracks.length, 3);
        assert.equal(tracks[2].length, 3);
        run.nfl.stop();
    });

    it('keeps at most a week of points', async () => {
        const { nfl, clock } = makeNfl(async () => {
            throw new Error('offline');
        });
        await nfl.start(false);
        sail(nfl, clock, 6, (MAX_WAITING + 50) * 60);
        assert.equal(nfl.waitingCount, MAX_WAITING);
        nfl.stop();
    });
});
