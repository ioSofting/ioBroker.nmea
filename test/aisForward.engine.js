const assert = require('node:assert/strict');
const dgram = require('node:dgram');
const canboat = require('@canboat/canboatjs');
const { AisForward, checksum, encodeAis } = require('../build/lib/aisForward');

const DEG = Math.PI / 180;
const KN = 1852 / 3600;

/** The fields of a PGN as nmea gets them: written to NMEA 2000 and read again by canboat */
function viaBus(pgn, fields) {
    const parser = new canboat.FromPgn({});
    return parser.parseString(canboat.pgnToActisenseSerialFormat({ pgn, prio: 4, src: 1, dst: 255, fields })).fields;
}

/** The bits of the payload of one or more sentences, checked as a receiver checks them */
function payloadBits(sentences) {
    let payload = '';
    let fill = 0;
    sentences.forEach((sentence, i) => {
        const match = /^!(AIVDM,(\d),(\d),(\d?),([AB]),([0-9:;<=>?@A-W`a-w]+),(\d))\*([0-9A-F]{2})$/.exec(sentence);
        assert.ok(match, sentence);
        assert.equal(match[8], checksum(match[1]), 'checksum');
        assert.equal(Number(match[2]), sentences.length);
        assert.equal(Number(match[3]), i + 1);
        assert.ok(sentence.length <= 82, 'at most 82 characters');
        payload += match[6];
        fill = Number(match[7]);
    });
    let bits = '';
    for (const c of payload) {
        let v = c.charCodeAt(0) - 48;
        if (v > 40) {
            v -= 8;
        }
        bits += v.toString(2).padStart(6, '0');
    }
    return bits.slice(0, bits.length - fill);
}

/** Reads the fields of an AIS message one after the other */
function reader(bits) {
    let pos = 0;
    const r = {
        u(width) {
            const v = parseInt(bits.slice(pos, pos + width), 2);
            pos += width;
            return v;
        },
        i(width) {
            const v = r.u(width);
            return v >= 2 ** (width - 1) ? v - 2 ** width : v;
        },
        t(chars, isWhole = true) {
            let text = '';
            for (let k = 0; k < chars; k++) {
                const v = r.u(6);
                text += String.fromCharCode(v < 32 ? v + 64 : v);
            }
            return isWhole ? text.replace(/@+$/, '').trim() : text;
        },
        get rest() {
            return bits.length - pos;
        },
    };
    return r;
}

describe('AIS to the internet', () => {
    it('writes the checksum of a sentence', () => {
        // a sentence of the AIVDM description of gpsd
        assert.equal(checksum('AIVDM,1,1,,B,177KQJ5000G?tO`K>RA1wUbN0TKH,0'), '5C');
    });

    it('encodes a position of class A bit for bit as the transponder sent it', () => {
        const known = '177KQJ5000G?tO`K>RA1wUbN0TKH';
        const r = reader(payloadBits(['!AIVDM,1,1,,B,' + known + ',0*5C']));
        const type = r.u(6);
        const repeat = r.u(2);
        const mmsi = r.u(30);
        const status = r.u(4);
        const turn = r.i(8);
        const speed = r.u(10);
        const accuracy = r.u(1);
        const lon = r.i(28);
        const lat = r.i(27);
        const course = r.u(12);
        const heading = r.u(9);
        const second = r.u(6);
        const maneuver = r.u(2);
        r.u(3);
        const raim = r.u(1);
        const radio = r.u(19);
        assert.deepEqual([type, mmsi, status, speed, heading, second], [1, 477553000, 5, 0, 181, 15]);
        assert.ok(Math.abs(lon / 600000 + 122.345832) < 2e-6);
        assert.ok(Math.abs(lat / 600000 - 47.582833) < 2e-6);
        assert.equal(course, 510);

        const fields = viaBus(129038, {
            messageId: type,
            repeatIndicator: repeat,
            userId: mmsi,
            longitude: lon / 600000,
            latitude: lat / 600000,
            positionAccuracy: accuracy,
            raim,
            timeStamp: second,
            cog: (course / 10) * DEG,
            sog: (speed / 10) * KN,
            communicationState: radio,
            aisTransceiverInformation: 'Channel B VDL reception',
            heading: heading * DEG,
            rateOfTurn: turn === -128 ? undefined : ((Math.sign(turn) * (turn / 4.733) ** 2) / 60) * DEG,
            navStatus: status,
            specialManeuverIndicator: maneuver,
        });
        // canboat gives names, e.g. "Moored"
        assert.equal(fields.navStatus, 'Moored');
        assert.deepEqual(encodeAis(129038, fields), ['!AIVDM,1,1,,B,' + known + ',0*5C']);
    });

    it('encodes the static and voyage data of class A in two sentences', () => {
        const fields = viaBus(129794, {
            messageId: 'Static and voyage related data',
            repeatIndicator: 'Initial',
            userId: 244123456,
            imoNumber: 9123456,
            callsign: 'PABC',
            name: 'Test ship',
            typeOfShip: 70,
            length: 120.5,
            beam: 20.2,
            positionReferenceFromStarboard: 10,
            positionReferenceFromBow: 30,
            etaDate: '2026.12.31',
            etaTime: '14:30:00',
            draft: 7.2,
            destination: 'ROTTERDAM',
            aisVersionIndicator: 'ITU-R M.1371-5',
            gnssType: 'GPS',
            dte: 'Available',
            aisTransceiverInformation: 'Channel A VDL reception',
        });
        const sentences = encodeAis(129794, fields, 7);
        assert.equal(sentences.length, 2);
        assert.ok(sentences.every(s => s.startsWith('!AIVDM,2,') && s.includes(',7,A,')));
        const bits = payloadBits(sentences);
        assert.equal(bits.length, 424);
        const r = reader(bits);
        assert.deepEqual(
            {
                type: r.u(6),
                repeat: r.u(2),
                mmsi: r.u(30),
                version: r.u(2),
                imo: r.u(30),
                callsign: r.t(7),
                name: r.t(20),
                shipType: r.u(8),
                bow: r.u(9),
                stern: r.u(9),
                port: r.u(6),
                starboard: r.u(6),
                epfd: r.u(4),
                month: r.u(4),
                day: r.u(5),
                hour: r.u(5),
                minute: r.u(6),
                draught: r.u(8),
                destination: r.t(20),
                dte: r.u(1),
            },
            {
                type: 5,
                repeat: 0,
                mmsi: 244123456,
                version: 2,
                imo: 9123456,
                callsign: 'PABC',
                name: 'TEST SHIP',
                shipType: 70,
                bow: 30,
                stern: 91,
                port: 10,
                starboard: 10,
                epfd: 1,
                month: 12,
                day: 31,
                hour: 14,
                minute: 30,
                draught: 72,
                destination: 'ROTTERDAM',
                dte: 0,
            },
        );
    });

    it('encodes the position and the static data of class B', () => {
        const position = viaBus(129039, {
            messageId: 'Standard Class B position report',
            repeatIndicator: 'Initial',
            userId: 211000001,
            longitude: -9.1234567,
            latitude: 43.7654321,
            positionAccuracy: 'High',
            raim: 'in use',
            timeStamp: 42,
            cog: 225 * DEG,
            sog: 6.3 * KN,
            communicationState: 393222,
            aisTransceiverInformation: 'Channel B VDL reception',
            heading: undefined,
            unitType: 'CS',
            integratedDisplay: 'No',
            dsc: 'Yes',
            band: 'Entire marine band',
            canHandleMsg22: 'Yes',
            aisMode: 'Autonomous',
            aisCommunicationState: 'ITDMA',
        });
        const [sentence] = encodeAis(129039, position);
        assert.ok(sentence.includes(',,B,'));
        const bits = payloadBits([sentence]);
        assert.equal(bits.length, 168);
        const r = reader(bits);
        assert.equal(r.u(6), 18);
        r.u(2);
        assert.equal(r.u(30), 211000001);
        r.u(8);
        assert.equal(r.u(10), 63);
        assert.equal(r.u(1), 1);
        assert.equal(r.i(28), Math.round(-9.1234567 * 600000));
        assert.equal(r.i(27), Math.round(43.7654321 * 600000));
        assert.equal(r.u(12), 2250);
        assert.equal(r.u(9), 511, 'no heading');
        assert.equal(r.u(6), 42);
        r.u(2);
        assert.deepEqual([r.u(1), r.u(1), r.u(1), r.u(1), r.u(1), r.u(1), r.u(1), r.u(1)], [1, 0, 1, 1, 1, 0, 1, 1]);
        assert.equal(r.u(19), 393222);

        const partA = viaBus(129809, {
            messageId: 'Static data report',
            repeatIndicator: 'Initial',
            userId: 211000001,
            name: 'Sea Breeze',
            aisTransceiverInformation: 'Channel A VDL reception',
        });
        const a = reader(payloadBits(encodeAis(129809, partA)));
        assert.equal(a.rest, 160);
        assert.deepEqual([a.u(6), a.u(2), a.u(30), a.u(2), a.t(20)], [24, 0, 211000001, 0, 'SEA BREEZE']);

        const partB = viaBus(129810, {
            messageId: 'Static data report',
            repeatIndicator: 'Initial',
            userId: 211000001,
            typeOfShip: 'Sailing',
            vendorId: 'ABC1234',
            callsign: 'DA1234',
            length: 12.3,
            beam: 4.1,
            positionReferenceFromStarboard: 2,
            positionReferenceFromBow: 6,
            gnssType: 'GPS',
            aisTransceiverInformation: 'Channel A VDL reception',
        });
        const b = reader(payloadBits(encodeAis(129810, partB)));
        assert.equal(b.rest, 168);
        assert.deepEqual(
            [b.u(6), b.u(2), b.u(30), b.u(2), b.u(8), b.t(7), b.t(7), b.u(9), b.u(9), b.u(6), b.u(6), b.u(4)],
            [24, 0, 211000001, 1, 36, 'ABC1234', 'DA1234', 6, 6, 2, 2, 1],
        );
    });

    it('encodes the extended position of class B', () => {
        const fields = viaBus(129040, {
            messageId: 'Extended Class B position report',
            repeatIndicator: 'Initial',
            userId: 211000002,
            longitude: 10.5,
            latitude: 54.25,
            positionAccuracy: 'Low',
            raim: 'not in use',
            timeStamp: 'Not available',
            cog: 90 * DEG,
            sog: 4 * KN,
            typeOfShip: 'Pleasure',
            trueHeading: 92 * DEG,
            gnssType: 'GPS',
            length: 9,
            beam: 3,
            name: 'Kleine Moewe',
            dte: 'Not available',
            aisMode: 'Autonomous',
            aisTransceiverInformation: 'Channel A VDL reception',
        });
        const bits = payloadBits(encodeAis(129040, fields));
        assert.equal(bits.length, 312);
        const r = reader(bits);
        assert.equal(r.u(6), 19);
        r.u(2 + 30 + 8);
        assert.equal(r.u(10), 40);
        r.u(1 + 28 + 27);
        assert.equal(r.u(12), 900);
        assert.equal(r.u(9), 92);
        assert.equal(r.u(6), 60);
        r.u(4);
        assert.equal(r.t(20), 'KLEINE MOEWE');
        assert.equal(r.u(8), 37);
        // no reference point: all from the bow and from port
        assert.deepEqual([r.u(9), r.u(9), r.u(6), r.u(6)], [0, 9, 0, 3]);
    });

    it('encodes an aid to navigation with a long name', () => {
        const fields = viaBus(129041, {
            messageId: 'ATON report',
            repeatIndicator: 'Initial',
            userId: 992111111,
            longitude: 7.75,
            latitude: 53.5,
            positionAccuracy: 'High',
            raim: 'not in use',
            timeStamp: 10,
            atonType: 'Floating AtoN: cardinal N',
            offPositionIndicator: 'No',
            virtualAtonFlag: 'Yes',
            assignedModeFlag: 'Autonomous and continuous',
            positionFixingDeviceType: 'Surveyed',
            atonStatus: 0,
            aisTransceiverInformation: 'Channel B VDL reception',
        });
        // as a device sends it; canboat writes no more than 18 characters
        fields.atonName = 'NORTH CARDINAL MARK OF THE BANK';
        const bits = payloadBits(encodeAis(129041, fields));
        assert.equal(bits.length % 8, 0, 'whole bytes');
        const r = reader(bits);
        assert.deepEqual([r.u(6), r.u(2), r.u(30), r.u(5)], [21, 0, 992111111, 20]);
        const name = r.t(20, false);
        assert.equal(name, 'NORTH CARDINAL MARK ', 'the space before the rest of the name is kept');
        r.u(1);
        assert.equal(r.i(28), 7.75 * 600000);
        assert.equal(r.i(27), 53.5 * 600000);
        r.u(30);
        assert.equal(r.u(4), 7);
        assert.equal(r.u(6), 10);
        r.u(1 + 8 + 1);
        assert.equal(r.u(1), 1, 'virtual');
        r.u(2);
        assert.equal(name + r.t(Math.floor(r.rest / 6)), 'NORTH CARDINAL MARK OF THE BANK');
    });

    it('sends nothing of the own transponder and nothing that is no AIS of a ship', () => {
        assert.equal(
            encodeAis(129038, { userId: 211000009, aisTransceiverInformation: 'Own information not broadcast' }),
            null,
        );
        assert.equal(
            encodeAis(129038, { userId: 211000009, aisTransceiverInformation: 'Channel A VDL transmission' }),
            null,
        );
        assert.equal(encodeAis(129038, { aisTransceiverInformation: 'Channel A VDL reception' }), null);
        assert.equal(encodeAis(129025, { userId: 211000009, latitude: 1, longitude: 2 }), null);
        assert.ok(encodeAis(129038, { userId: 211000009 }));
    });

    it('writes what the 6 bits of AIS cannot hold as ?', () => {
        const r = reader(payloadBits(encodeAis(129809, { userId: 211000003, name: 'Möwe 2 ~' })));
        r.u(40);
        assert.equal(r.t(20), 'M?WE 2 ?');
    });

    it('sends the sentences over UDP and counts them', async () => {
        const server = dgram.createSocket('udp4');
        const received = [];
        await new Promise(resolve => server.bind(0, '127.0.0.1', resolve));
        server.on('message', msg => received.push(msg.toString()));
        const states = {};
        const objects = {};
        const intervals = [];
        const adapter = {
            log: { info: () => {}, warn: text => assert.fail(text) },
            setObjectNotExistsAsync: async (id, obj) => {
                objects[id] = obj;
            },
            setState: async (id, val) => {
                states[id] = val;
            },
            setInterval: cb => intervals.push(cb) && intervals.length,
            clearInterval: () => {},
        };
        const forward = new AisForward(adapter, { host: '127.0.0.1', port: server.address().port });
        await forward.start();
        assert.ok(objects['aisForward.sentences']);
        forward.onPGN({ pgn: 129038, fields: { userId: 244123456, latitude: 52.1, longitude: 4.2 } });
        forward.onPGN({ pgn: 129794, fields: { userId: 244123456, name: 'TEST' } });
        forward.onPGN({
            pgn: 129038,
            fields: { userId: 244123456, aisTransceiverInformation: 'Own information not broadcast' },
        });
        forward.onPGN({ pgn: 130306, fields: { windSpeed: 3 } });
        for (let i = 0; i < 50 && received.length < 3; i++) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        forward.stop();
        server.close();
        assert.equal(received.length, 3);
        assert.ok(received.every(line => line.startsWith('!AIVDM,') && line.endsWith('\r\n')));
        assert.ok(received[0].startsWith('!AIVDM,1,1,,A,1'));
        assert.ok(received[1].startsWith('!AIVDM,2,1,0,A,5'));
        await intervals[0]();
        assert.equal(states['aisForward.sentences'], 3);
        assert.ok(states['aisForward.lastSent'] > 0);
    });
});
