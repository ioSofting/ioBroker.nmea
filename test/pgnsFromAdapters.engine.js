const assert = require('node:assert/strict');
const canboat = require('@canboat/canboatjs');
const { checkPgnRequest, PgnRate, MAX_PER_SECOND, WRITABLE_PGNS } = require('../build/lib/pgnsFromAdapters');

describe('PGNs of other adapters', () => {
    it('takes only the man overboard and the navigation', () => {
        assert.deepEqual(WRITABLE_PGNS, [127233, 129283, 129284, 129285]);
        assert.throws(() => checkPgnRequest({ pgn: 127237, fields: {} }, 204), /may not be written/);
        assert.throws(
            () => checkPgnRequest({ pgn: 129284, fields: { commandedRudderAngle: 1 } }, 204),
            /"commandedRudderAngle"/,
        );
        assert.throws(() => checkPgnRequest({ pgn: 129283, fields: { xte: { a: 1 } } }, 204), /not a number/);
        assert.throws(() => checkPgnRequest(null, 204), /no PGN/);
        const pgn = checkPgnRequest(
            { pgn: '129283', fields: { xte: -12.5, xteMode: 'Autonomous', navigationTerminated: 'No' } },
            204,
        );
        assert.deepEqual(pgn, {
            pgn: 129283,
            prio: 3,
            dst: 255,
            src: 204,
            fields: { sid: 0, xte: -12.5, xteMode: 'Autonomous', navigationTerminated: 'No' },
        });
    });

    it('gives canboat what it can write', () => {
        const pgn = checkPgnRequest(
            {
                pgn: 129284,
                fields: {
                    distanceToWaypoint: 1852,
                    courseBearingReference: 'True',
                    perpendicularCrossed: 'No',
                    arrivalCircleEntered: 'No',
                    calculationType: 'Great Circle',
                    bearingOriginToDestinationWaypoint: 1,
                    bearingPositionToDestinationWaypoint: 1.2,
                    originWaypointNumber: 1,
                    destinationWaypointNumber: 2,
                    destinationLatitude: 49.2,
                    destinationLongitude: -2.4,
                    waypointClosingVelocity: 2.5,
                },
            },
            204,
        );
        const bytes = canboat.pgnToActisenseSerialFormat(pgn);
        assert.ok(typeof bytes === 'string' && bytes.includes(',129284,'));
        const back = new canboat.FromPgn({}).parseString(bytes).fields;
        assert.equal(back.distanceToWaypoint, 1852);
        assert.ok(Math.abs(back.destinationLatitude - 49.2) < 1e-6);
        assert.equal(back.calculationType, 'Great Circle');
        const routeBack = new canboat.FromPgn({}).parseString(
            canboat.pgnToActisenseSerialFormat(
                checkPgnRequest(
                    {
                        pgn: 129285,
                        fields: {
                            startRps: 0,
                            routeName: 'Go to',
                            list: [{ wpId: 2, wpName: 'Target', wpLatitude: 49.2, wpLongitude: -2.4 }],
                        },
                    },
                    204,
                ),
            ),
        ).fields;
        assert.equal(routeBack.routeName, 'Go to');
        assert.equal(routeBack.list[0].wpName, 'Target');
        const route = checkPgnRequest(
            {
                pgn: 129285,
                fields: {
                    startRps: 0,
                    routeName: 'Go to',
                    list: [
                        { wpId: 1, wpName: 'Start', wpLatitude: 49.1, wpLongitude: -2.5 },
                        { wpId: 2, wpName: 'Target', wpLatitude: 49.2, wpLongitude: -2.4 },
                    ],
                },
            },
            204,
        );
        assert.equal(route.fields.nitems, 2);
        assert.equal(route.fields.list.length, 2);
        assert.throws(() => checkPgnRequest({ pgn: 129285, fields: { list: [{ wpId: 1, evil: 2 }] } }, 204), /"evil"/);
    });

    it('refuses too many in a second', () => {
        const rate = new PgnRate();
        const now = 1_000_000;
        for (let i = 0; i < MAX_PER_SECOND; i++) {
            assert.equal(rate.take(now), true);
        }
        assert.equal(rate.take(now + 500), false);
        assert.equal(rate.take(now + 1000), true);
    });
});
