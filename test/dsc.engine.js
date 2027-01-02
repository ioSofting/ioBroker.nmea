const assert = require('node:assert/strict');
const canboat = require('@canboat/canboatjs');
const { addressDigits, channelOf, decodeDsc, isDistressCall, mmsiOf } = require('../build/lib/dsc');

/** Ten digits as DSC sends them: each byte two digits; null: not given */
function digits(text) {
    if (text === null) {
        return [0xff, 0xff, 0xff, 0xff, 0xff];
    }
    return text.match(/../g).map(Number);
}

function int32(v) {
    const b = Buffer.alloc(4);
    b.writeInt32LE(v);
    return [...b];
}

function uint32(v) {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(v);
    return [...b];
}

function chars(text) {
    return [...Buffer.from(text.padEnd(6, ' '), 'ascii')];
}

/** The bytes of PGN 129808 */
function dscBytes({
    format,
    category,
    address,
    first,
    second = 126,
    rx = '900016',
    tx = '900016',
    phone = '',
    lat = null,
    lon = null,
    time = null,
    distress = null,
}) {
    return [
        format,
        category,
        ...digits(address),
        first,
        second,
        ...chars(rx),
        ...chars(tx),
        ...(phone ? [phone.length + 2, 1, ...Buffer.from(phone, 'ascii')] : [2, 1]),
        ...int32(lat === null ? 0x7fffffff : Math.round(lat * 1e7)),
        ...int32(lon === null ? 0x7fffffff : Math.round(lon * 1e7)),
        ...uint32(time === null ? 0xffffffff : time * 10_000),
        ...digits(distress),
        127,
        0xfc,
        ...chars(''),
        ...chars(''),
        ...uint32(0xffffffff),
        0xff,
        0xff,
        0xff,
        0xff,
    ];
}

describe('DSC calls', () => {
    it('reads the digits of the addresses, not the binary number', () => {
        assert.equal(addressDigits([0, 12, 34, 56, 70], 0), '0012345670');
        assert.equal(addressDigits([0xff, 0xff, 0xff, 0xff, 0xff], 0), '');
        assert.equal(addressDigits([0, 12, 34], 0), '', 'too short');
        assert.equal(mmsiOf('0012345670'), '001234567');
        assert.equal(mmsiOf('2350000105'), '', 'the tenth digit of a station is 0');
        assert.equal(mmsiOf('0000000000'), '');
        assert.equal(channelOf('900016'), '16');
        assert.equal(channelOf('900072'), '72');
        assert.equal(channelOf('021820'), '2182.0 kHz');
        assert.equal(channelOf(''), '');
    });

    it('decodes a relayed distress call with the position and the ship in distress', () => {
        const bytes = dscBytes({
            format: 116,
            category: 112,
            address: '0012345670',
            first: 105,
            second: 100,
            lat: 49.2,
            lon: -2.4,
            time: 14 * 3600 + 35 * 60,
            distress: '2350000100',
        });
        const call = decodeDsc(bytes, 1000);
        assert.deepEqual(call, {
            received: 1000,
            format: 'All ships',
            category: 'Distress',
            address: '0012345670',
            station: '001234567',
            nature: 'Sinking',
            telecommand: '',
            mode: 'F3E/G3E All modes TP',
            rxChannel: '16',
            txChannel: '16',
            phone: '',
            lat: 49.2,
            lon: -2.4,
            positionTime: '14:35',
            distressMmsi: '235000010',
        });
        assert.ok(isDistressCall(call));
    });

    it('decodes an alert of the ship itself, without the MMSI in distress', () => {
        const call = decodeDsc(
            dscBytes({ format: 112, category: 112, address: '2350000100', first: 112, lat: 45, lon: -10, time: 0 }),
        );
        assert.equal(call.format, 'Distress');
        assert.equal(call.station, '235000010');
        assert.equal(call.distressMmsi, '');
        assert.equal(call.nature, 'EPIRB emission');
        assert.equal(call.positionTime, '00:00');
        assert.ok(isDistressCall(call));
    });

    it('decodes a routine call without a position, and finds the position behind a telephone number', () => {
        const routine = decodeDsc(
            dscBytes({ format: 120, category: 100, address: '2350000100', first: 100, rx: '900072', tx: '900072' }),
        );
        assert.equal(routine.format, 'Individual stations');
        assert.equal(routine.category, 'Routine');
        assert.equal(routine.telecommand, 'F3E/G3E All modes TP');
        assert.equal(routine.mode, 'No information');
        assert.equal(routine.nature, '');
        assert.equal(routine.rxChannel, '72');
        assert.equal(routine.lat, null);
        assert.equal(routine.lon, null);
        assert.equal(routine.positionTime, '');
        assert.ok(!isDistressCall(routine));

        const withPhone = decodeDsc(
            dscBytes({
                format: 116,
                category: 110,
                address: '0012345670',
                first: 100,
                phone: '0123456',
                lat: 54.33,
                lon: 10.15,
                time: 600,
                distress: '2350000100',
            }),
        );
        assert.equal(withPhone.category, 'Urgency');
        assert.equal(withPhone.phone, '0123456');
        assert.equal(withPhone.lat, 54.33);
        assert.equal(withPhone.lon, 10.15);
        assert.equal(withPhone.positionTime, '00:10');
        assert.equal(withPhone.distressMmsi, '235000010');
        assert.equal(decodeDsc([116, 112]), null, 'too short');
    });

    it('gets the bytes from canboat, whose own address is another number', () => {
        const bytes = dscBytes({
            format: 116,
            category: 112,
            address: '0012345670',
            first: 102,
            lat: 36.1,
            lon: -5.35,
            time: 3600,
            distress: '2350000100',
        });
        const hex = bytes.map(b => b.toString(16).padStart(2, '0')).join(',');
        const line = `2027-01-02T10:00:00.000Z,3,129808,10,255,${bytes.length},${hex}`;
        const pgn = new canboat.FromPgn({ includeRawData: true }).parseString(line);
        assert.ok(pgn, 'canboat reads it');
        assert.deepEqual(pgn.rawData, bytes);
        assert.notEqual(String(pgn.fields.dscMessageAddress), '0012345670');
        const call = decodeDsc(pgn.rawData);
        assert.equal(call.station, '001234567');
        assert.equal(call.nature, 'Collision');
        assert.equal(call.lat, 36.1);
        assert.equal(call.lon, -5.35);
        assert.equal(call.distressMmsi, '235000010');
    });
});
