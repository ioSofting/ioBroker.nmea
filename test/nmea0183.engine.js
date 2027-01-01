const assert = require('node:assert/strict');
const dgram = require('node:dgram');
const net = require('node:net');
const canboat = require('@canboat/canboatjs');
const {
    makeSentence,
    Nmea0183Encoder,
    Nmea0183Reader,
    parseSentence,
    substitutePgns,
} = require('../build/lib/nmea0183');
const { Nmea0183Server } = require('../build/lib/nmea0183Server');
const { checkPgnRequest } = require('../build/lib/pgnsFromAdapters');

const DEG = Math.PI / 180;
const KN = 1852 / 3600;

/** The fields of a PGN as nmea gets them: written to NMEA 2000 and read again by canboat */
function viaBus(pgn, fields) {
    const parser = new canboat.FromPgn({});
    return parser.parseString(canboat.pgnToActisenseSerialFormat({ pgn, prio: 4, src: 1, dst: 255, fields })).fields;
}

/** The sentences of the PGNs, by their address */
function encodeAll(encoder, pgns, now) {
    const out = {};
    for (const [pgn, fields] of pgns) {
        for (const sentence of encoder.encode(pgn, viaBus(pgn, fields), now)) {
            const parsed = parseSentence(sentence);
            assert.ok(parsed, `a sentence with the right checksum: ${sentence}`);
            assert.ok(sentence.length <= 80, `at most 82 characters with CR LF: ${sentence}`);
            out[sentence.slice(1, sentence.indexOf(','))] = sentence.split('*')[0].split(',').slice(1);
        }
    }
    return out;
}

const NOW = Date.UTC(2026, 5, 1, 12, 34, 56, 500);

describe('NMEA 0183 for the apps on board', () => {
    it('writes position, course, speed, heading, depth, wind and the rest as sentences', () => {
        const encoder = new Nmea0183Encoder();
        const s = encodeAll(
            encoder,
            [
                [127258, { sid: 1, source: 'WMM 2025', variation: -2.5 * DEG }],
                [129026, { sid: 1, cogReference: 'True', cog: 215 * DEG, sog: 6.2 * KN }],
                [
                    129029,
                    {
                        sid: 1,
                        date: '2026.06.01',
                        time: '12:34:56.5',
                        latitude: 49.2,
                        longitude: -2.4,
                        altitude: 12.3,
                        gnssType: 'GPS+GLONASS',
                        method: 'DGNSS fix',
                        integrity: 'No integrity checking',
                        numberOfSvs: 9,
                        hdop: 0.9,
                        pdop: 1.5,
                        geoidalSeparation: 47.1,
                        referenceStations: 0,
                    },
                ],
                [127250, { sid: 1, heading: 210 * DEG, reference: 'Magnetic' }],
                [128259, { sid: 1, speedWaterReferenced: 5.5 * KN }],
                [128267, { sid: 1, depth: 12.34, offset: -0.5 }],
                [128275, { log: 1852 * 1234.5, tripLog: 1852 * 12.25 }],
                [130306, { sid: 1, windSpeed: 14 * KN, windAngle: 320 * DEG, reference: 'Apparent' }],
                [
                    130306,
                    {
                        sid: 2,
                        windSpeed: 18 * KN,
                        windAngle: 190 * DEG,
                        reference: 'True (ground referenced to North)',
                    },
                ],
                [127245, { instance: 0, position: -5 * DEG }],
                [127251, { sid: 1, rate: (3 * DEG) / 60 }],
                [130312, { sid: 1, instance: 0, source: 'Sea Temperature', actualTemperature: 273.15 + 17.4 }],
                [130314, { sid: 1, instance: 0, source: 'Atmospheric', pressure: 101320 }],
            ],
            NOW,
        );
        assert.deepEqual(s.GPRMC, [
            '123456.50',
            'A',
            '4912.0000',
            'N',
            '00224.0000',
            'W',
            '6.20',
            '215.0',
            '010626',
            '2.5',
            'W',
            'D',
        ]);
        assert.deepEqual(s.GPGGA, [
            '123456.50',
            '4912.0000',
            'N',
            '00224.0000',
            'W',
            '2',
            '09',
            '0.9',
            '12.3',
            'M',
            '47.1',
            'M',
            '',
            '',
        ]);
        assert.deepEqual(s.GPGLL, ['4912.0000', 'N', '00224.0000', 'W', '123456.50', 'A', 'D']);
        assert.deepEqual(s.GPZDA, ['123456.50', '01', '06', '2026', '00', '00']);
        assert.deepEqual(s.GPVTG, ['215.0', 'T', '217.5', 'M', '6.20', 'N', '11.48', 'K', 'A']);
        assert.deepEqual(s.IIHDG, ['210.0', '', '', '2.5', 'W']);
        assert.deepEqual(s.IIHDT, ['207.5', 'T']);
        assert.deepEqual(s.IIVHW, ['207.5', 'T', '210.0', 'M', '5.50', 'N', '10.19', 'K']);
        assert.deepEqual(s.IIDBT, ['40.5', 'f', '12.34', 'M', '6.7', 'F']);
        assert.deepEqual(s.IIDPT, ['12.34', '-0.50', '']);
        assert.deepEqual(s.IIVLW, ['1234.5', 'N', '12.25', 'N']);
        assert.deepEqual(s.IIMWD, ['190.0', 'T', '192.5', 'M', '18.0', 'N', '9.3', 'M']);
        assert.deepEqual(s.IIRSA, ['-5.0', 'A', '', '']);
        assert.deepEqual(s.IIROT, ['3.0', 'A']);
        assert.deepEqual(s.IIMTW, ['17.4', 'C']);
        assert.deepEqual(s.IIXDR, ['P', '1.01320', 'B', 'Barometer']);
        // the apparent wind came first, the true wind over ground is MWD
        assert.ok(!('IIMWV' in s) || s.IIMWV[1] === 'R');
        assert.deepEqual(
            encoder
                .encode(
                    130306,
                    viaBus(130306, { windSpeed: 14 * KN, windAngle: 320 * DEG, reference: 'Apparent' }),
                    NOW + 300,
                )[0]
                .split('*')[0],
            '$IIMWV,320.0,R,14.0,N,A',
        );
    });

    it('sends each sentence not more often than an app needs it', () => {
        const encoder = new Nmea0183Encoder();
        const position = viaBus(129025, { latitude: 45, longitude: -10 });
        const heading = viaBus(127250, { heading: 1, reference: 'True' });
        assert.equal(encoder.encode(129025, position, NOW).length, 3);
        assert.equal(encoder.encode(129025, position, NOW + 100).length, 0);
        assert.equal(encoder.encode(129025, position, NOW + 1000).length, 3);
        assert.equal(encoder.encode(127250, heading, NOW).length, 1);
        assert.equal(encoder.encode(127250, heading, NOW + 100).length, 0);
        assert.equal(encoder.encode(127250, heading, NOW + 250).length, 1);
        // without the time of the GNSS: the clock of the system
        assert.match(
            encoder.encode(129025, position, Date.UTC(2027, 0, 1, 0, 0, 1))[0],
            /^\$GPRMC,000001\.00,A,4500\.0000,N,01000\.0000,W,,,010127,,,A\*/,
        );
    });

    it('writes the navigation to a waypoint and the AIS of the other ships', () => {
        const encoder = new Nmea0183Encoder();
        const s = encodeAll(
            encoder,
            [
                [129283, { sid: 1, xteMode: 'Autonomous', navigationTerminated: 'No', xte: 0.05 * 1852 }],
                [
                    129284,
                    {
                        sid: 1,
                        distanceToWaypoint: 3.2 * 1852,
                        courseBearingReference: 'True',
                        perpendicularCrossed: 'No',
                        arrivalCircleEntered: 'No',
                        calculationType: 'Rhumbline',
                        bearingOriginToDestinationWaypoint: 12 * DEG,
                        bearingPositionToDestinationWaypoint: 15 * DEG,
                        originWaypointNumber: 1,
                        destinationWaypointNumber: 2,
                        destinationLatitude: 49.43,
                        destinationLongitude: -2.36,
                        waypointClosingVelocity: 5.1 * KN,
                    },
                ],
                [
                    129038,
                    {
                        messageId: 'Scheduled Class A position report',
                        repeatIndicator: 'Initial',
                        userId: 235000001,
                        longitude: -2.3,
                        latitude: 49.3,
                        positionAccuracy: 'Low',
                        raim: 'not in use',
                        timeStamp: 30,
                        cog: 90 * DEG,
                        sog: 10 * KN,
                        aisTransceiverInformation: 'Channel A VDL reception',
                        heading: 92 * DEG,
                        rateOfTurn: 0,
                        navStatus: 'Under way using engine',
                    },
                ],
            ],
            NOW,
        );
        // right of the track: steer left
        assert.deepEqual(s.IIXTE, ['A', 'A', '0.050', 'L', 'N', 'A']);
        assert.deepEqual(s.IIRMB, [
            'A',
            '0.050',
            'L',
            '1',
            '2',
            '4925.8000',
            'N',
            '00221.6000',
            'W',
            '3.2',
            '15.0',
            '5.1',
            'V',
            'A',
        ]);
        assert.deepEqual(s.IIAPB, [
            'A',
            'A',
            '0.050',
            'L',
            'N',
            'V',
            'V',
            '12.0',
            'T',
            '2',
            '15.0',
            'T',
            '15.0',
            'T',
            'A',
        ]);
        assert.equal(s.AIVDM?.[0], '1');
    });

    it('sends the substitute values when the bus does not deliver them, once a second', () => {
        const encoder = new Nmea0183Encoder();
        // as Substitutes.resolve() gives them: kn, degrees, m
        const states = new Map([
            ['cogSogRapidUpdate.cogTrue', 215],
            ['cogSogRapidUpdate.sog', 6.2],
            ['vesselHeading.headingTrue', 207.5],
            ['windData.windSpeedTrue', 18],
            ['windData.windDirectionTrue', 190],
            ['windData.windAngleApparent', -30],
            ['windData.windSpeedApparent', 12],
            ['waterDepth.waterDepthTrue', 4.2],
            ['speed.speedWaterReferenced', null],
        ]);
        const sentences = tick => {
            const out = {};
            for (const { pgn, fields } of substitutePgns(states, { lat: 45, lon: -10 })) {
                for (const sentence of encoder.encode(pgn, fields, NOW + tick)) {
                    assert.ok(parseSentence(sentence), sentence);
                    out[sentence.slice(1, sentence.indexOf(','))] = sentence.split('*')[0].split(',').slice(1);
                }
            }
            return out;
        };
        const first = sentences(0);
        assert.deepEqual(first.GPRMC.slice(6, 8), ['6.20', '215.0']);
        assert.deepEqual(first.GPVTG.slice(0, 2), ['215.0', 'T']);
        assert.deepEqual(first.IIHDT, ['207.5', 'T']);
        assert.deepEqual(first.IIMWD.slice(0, 2), ['190.0', 'T']);
        assert.deepEqual(first.IIMWV, ['330.0', 'R', '12.0', 'N', 'A']);
        assert.deepEqual(first.IIDPT, ['4.20', '0.00', '']);
        assert.ok(!('IIVHW' in first), 'no speed through the water: unknown');
        // a timer a little early is still the next second
        assert.ok('GPRMC' in sentences(960));
        assert.deepEqual(Object.keys(sentences(1100)), []);
    });

    it('reads the navigation of an app that follows a route', () => {
        const reader = new Nmea0183Reader();
        const apb = makeSentence('ECAPB', [
            'A',
            'A',
            '0.10',
            'R',
            'N',
            'V',
            'V',
            '10.0',
            'M',
            '002',
            '11.0',
            'M',
            '11.0',
            'M',
            'A',
        ]);
        let pgns = reader.read(apb, -2 * DEG, NOW);
        assert.deepEqual(pgns, [
            { pgn: 129283, fields: { xteMode: 'Autonomous', navigationTerminated: 'No', xte: -185.2 } },
            {
                pgn: 129284,
                fields: {
                    courseBearingReference: 'Magnetic',
                    perpendicularCrossed: 'No',
                    arrivalCircleEntered: 'No',
                    bearingPositionToDestinationWaypoint: 0.192,
                    bearingOriginToDestinationWaypoint: 0.1745,
                    destinationWaypointNumber: 2,
                },
            },
        ]);
        const rmb = makeSentence('ECRMB', [
            'A',
            '0.10',
            'R',
            '001',
            '002',
            '4925.800',
            'N',
            '00221.600',
            'W',
            '3.2',
            '15.0',
            '5.1',
            'V',
            'A',
        ]);
        pgns = reader.read(rmb, -2 * DEG, NOW + 500);
        assert.equal(pgns[1].pgn, 129284);
        assert.deepEqual(pgns[1].fields, {
            courseBearingReference: 'True',
            perpendicularCrossed: 'No',
            arrivalCircleEntered: 'No',
            calculationType: 'Rhumbline',
            distanceToWaypoint: 5926.4,
            bearingPositionToDestinationWaypoint: 0.2618,
            // the magnetic bearing of APB, made true with the variation
            bearingOriginToDestinationWaypoint: 0.1396,
            originWaypointNumber: 1,
            destinationWaypointNumber: 2,
            destinationLatitude: 49.43,
            destinationLongitude: -2.36,
            waypointClosingVelocity: 2.62,
        });
        // nmea takes them, and they go on the bus as NMEA 2000
        for (const pgn of pgns) {
            const request = checkPgnRequest(pgn, 204);
            const back = viaBus(request.pgn, request.fields);
            for (const [name, value] of Object.entries(pgn.fields)) {
                if (typeof value === 'number') {
                    assert.ok(Math.abs(back[name] - value) < 0.01, `${name}: ${back[name]} for ${value}`);
                } else {
                    assert.equal(back[name], value, name);
                }
            }
        }
        assert.deepEqual(reader.read(makeSentence('GPXTE', ['A', 'A', '0.02', 'L', 'N', 'D']), null, NOW), [
            { pgn: 129283, fields: { xteMode: 'Differential enhanced', navigationTerminated: 'No', xte: 37.04 } },
        ]);
        // not valid, a wrong checksum, no navigation
        assert.deepEqual(reader.read(makeSentence('ECRMB', ['V', '0.10', 'R']), null, NOW), []);
        assert.deepEqual(reader.read(rmb.replace(/\*..$/, '*00'), null, NOW), []);
        assert.deepEqual(reader.read(makeSentence('GPRMC', ['123456', 'A']), null, NOW), []);
        assert.deepEqual(reader.read('$ECXTE,A,A,0.02,L,N,A', null, NOW), []);
    });

    describe('the server', () => {
        let server;
        let written;
        let states;
        let now;
        const adapter = {
            namespace: 'nmea.0',
            log: { info: () => {}, warn: () => {}, debug: () => {} },
            setObjectNotExistsAsync: async () => {},
            setState: async (id, value) => {
                states[id] = value;
            },
            setInterval: (f, ms) => setInterval(f, ms),
            clearInterval: timer => clearInterval(timer),
        };

        async function start(options) {
            server = new Nmea0183Server(
                adapter,
                {
                    port: 0,
                    udpHost: '',
                    udpPort: 10110,
                    acceptNavigation: true,
                    src: 204,
                    writePgn: pgn => written.push(pgn),
                    ...options,
                },
                () => now,
            );
            await server.start();
            while (!server.address) {
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        }

        async function connect() {
            const socket = net.connect(server.address.port, '127.0.0.1');
            socket.setEncoding('latin1');
            socket.lines = [];
            let rest = '';
            socket.on('data', chunk => {
                rest += chunk;
                const lines = rest.split('\r\n');
                rest = lines.pop();
                socket.lines.push(...lines);
            });
            await new Promise(resolve => socket.on('connect', resolve));
            // the server sees it
            await new Promise(resolve => setTimeout(resolve, 50));
            return socket;
        }

        const until = async (check, ms = 2000) => {
            const end = Date.now() + ms;
            while (!check()) {
                if (Date.now() > end) {
                    throw new Error('not in time');
                }
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        };

        beforeEach(() => {
            written = [];
            states = {};
            now = NOW;
        });

        afterEach(() => server?.stop());

        it('sends the sentences of the bus to every app and over UDP', async () => {
            const udp = dgram.createSocket('udp4');
            await new Promise(resolve => udp.bind(0, '127.0.0.1', resolve));
            const datagrams = [];
            udp.on('message', message => datagrams.push(message.toString('latin1')));
            await start({ udpHost: '127.0.0.1', udpPort: udp.address().port });
            const first = await connect();
            const second = await connect();
            assert.equal(states['nmea0183.clients'], 2);
            server.onPGN({ pgn: 129025, src: 3, fields: viaBus(129025, { latitude: 49.2, longitude: -2.4 }) });
            await until(() => first.lines.length === 3 && second.lines.length === 3 && datagrams.length === 1);
            assert.match(first.lines[0], /^\$GPRMC,123456\.50,A,4912\.0000,N,00224\.0000,W,/);
            assert.deepEqual(second.lines, first.lines);
            assert.equal(datagrams[0], `${first.lines.join('\r\n')}\r\n`);
            first.destroy();
            second.destroy();
            udp.close();
            await until(() => states['nmea0183.clients'] === 0);
        });

        it('puts the navigation of an app on the bus, but not while another device navigates', async () => {
            await start();
            const app = await connect();
            const rmb = makeSentence('ECRMB', [
                'A',
                '0.10',
                'R',
                '001',
                '002',
                '4925.800',
                'N',
                '00221.600',
                'W',
                '3.2',
                '15.0',
                '5.1',
                'V',
                'A',
            ]);
            app.write(`$GPGGA,ignored*00\r\n${rmb}\r\n${rmb}\r\n`);
            await until(() => written.length === 2);
            assert.deepEqual(
                written.map(p => p.pgn),
                [129283, 129284],
            );
            assert.equal(states['nmea0183.navigation'], NOW);
            // its own navigation does not come back to it, the rest does
            server.onPGN({
                pgn: 129283,
                src: 204,
                fields: viaBus(129283, { xteMode: 'Autonomous', navigationTerminated: 'No', xte: -185 }),
            });
            server.onPGN({ pgn: 128267, src: 5, fields: viaBus(128267, { depth: 5 }) });
            await until(() => app.lines.length === 2);
            assert.deepEqual(
                app.lines.map(line => line.slice(0, 6)),
                ['$IIDBT', '$IIDPT'],
            );

            // a chart plotter navigates: the app does not
            now += 1000;
            server.onPGN({ pgn: 129284, src: 7, fields: viaBus(129284, { distanceToWaypoint: 100 }) });
            app.write(`${rmb}\r\n`);
            await new Promise(resolve => setTimeout(resolve, 100));
            assert.equal(written.length, 2);
            // nor while marine-nav navigates through nmea
            now += 11_000;
            server.onAdapterPgn(129283, { xte: 3 });
            app.write(`${rmb}\r\n`);
            await new Promise(resolve => setTimeout(resolve, 100));
            assert.equal(written.length, 2);
            now += 11_000;
            app.write(`${rmb}\r\n`);
            await until(() => written.length === 4);
            app.destroy();
        });

        it('sends the substitute values to the apps', async () => {
            await start();
            const app = await connect();
            server.onSubstitutes(new Map([['vesselHeading.headingTrue', 90]]), { lat: 45, lon: -10 });
            await until(() => app.lines.length === 4);
            assert.deepEqual(app.lines.map(line => line.slice(0, 6)).sort(), ['$GPGGA', '$GPGLL', '$GPRMC', '$IIHDT']);
            app.destroy();
        });

        it('takes no navigation without the setting', async () => {
            await start({ acceptNavigation: false });
            const app = await connect();
            app.write(`${makeSentence('ECXTE', ['A', 'A', '0.02', 'L', 'N', 'A'])}\r\n`);
            await new Promise(resolve => setTimeout(resolve, 100));
            assert.deepEqual(written, []);
            app.destroy();
        });
    });
});
