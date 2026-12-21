const assert = require('node:assert/strict');
const { OwnShip } = require('../build/lib/ownShip');
const { SignalKServer } = require('../build/lib/signalK');

const OWN = 211000001;
const OTHER = 211000002;
const position = (userId, aisTransceiverInformation = 'Channel A VDL reception') => ({
    userId,
    latitude: 54.3,
    longitude: 10.1,
    aisTransceiverInformation,
});
const partA = (userId, name, from = 'Channel B VDL transmission') => ({
    userId,
    name,
    aisTransceiverInformation: from,
});
const partB = (userId, callsign, from = 'Channel B VDL transmission') => ({
    userId,
    callsign,
    aisTransceiverInformation: from,
});

describe('Own ship in AIS', () => {
    it('recognizes the own transponder without any settings and learns who it is', () => {
        const ship = new OwnShip({});
        assert.deepEqual(ship.info, { name: '', mmsi: '', callSign: '' });
        assert.equal(ship.onAis(position(OTHER)), false);
        assert.equal(ship.onAis(position(OWN, 'Own information not broadcast')), true);
        assert.equal(ship.onAis(partA(OWN, 'TEST BOAT@@@')), true);
        assert.equal(ship.onAis(partB(OWN, 'DA1234')), true);
        // received again, e.g. from a repeater
        assert.equal(ship.onAis(position(OWN)), true);
        assert.equal(ship.onAis(position(OTHER)), false);
        assert.deepEqual(ship.info, { name: 'TEST BOAT', mmsi: String(OWN), callSign: 'DA1234' });
    });

    it('uses the MMSI of the settings, as text or number', () => {
        for (const ownMmsi of [String(OWN), ` ${OWN} `, OWN]) {
            const ship = new OwnShip({ ownMmsi });
            assert.equal(ship.onAis(position(OWN)), true);
            assert.equal(ship.onAis(position(OTHER)), false);
            assert.equal(ship.info.mmsi, String(OWN));
        }
    });

    it('finds the MMSI by the call sign of the settings', () => {
        const ship = new OwnShip({ ownCallSign: 'da 1234' });
        assert.equal(ship.onAis(position(OWN)), false);
        assert.equal(ship.onAis(partB(OTHER, 'DB9999', 'Channel A VDL reception')), false);
        assert.equal(ship.onAis(partB(OWN, 'DA1234', 'Channel A VDL reception')), true);
        assert.equal(ship.onAis(position(OWN)), true);
        assert.equal(ship.info.mmsi, String(OWN));
    });

    it('prefers the name of the settings', () => {
        const ship = new OwnShip({ boatName: 'My boat' });
        ship.onAis(partA(OWN, 'TEST BOAT'));
        assert.equal(ship.info.name, 'My boat');
    });

    it('does not hide other ships if the gateway marks all of them as the own one', () => {
        const ship = new OwnShip({});
        assert.equal(ship.onAis(position(OTHER, 'Channel A VDL transmission')), true);
        assert.equal(ship.onAis(position(OWN, 'Channel A VDL transmission')), false);
        assert.equal(ship.isMarkUnreliable, true);
        assert.equal(ship.onAis(position(OTHER, 'Channel A VDL transmission')), false);
        assert.equal(ship.info.mmsi, '');
        // the settings still count
        const known = new OwnShip({ ownMmsi: String(OWN) });
        known.onAis(position(OTHER, 'Channel A VDL transmission'));
        assert.equal(known.onAis(position(OWN, 'Channel A VDL transmission')), true);
        assert.equal(known.onAis(position(OTHER, 'Channel A VDL transmission')), false);
    });

    it('ignores messages without an MMSI and empty call signs', () => {
        const ship = new OwnShip({ ownCallSign: '' });
        assert.equal(ship.onAis({}), false);
        assert.equal(ship.onAis(partB(OTHER, '@@@@', 'Channel A VDL reception')), false);
    });

    it('tells Signal K who the boat is', () => {
        const server = new SignalKServer({ adapter: {}, config: {}, serverVersion: '1', writePgn: () => {} });
        server.setOwnShip({ name: 'TEST BOAT', mmsi: String(OWN), callSign: '' });
        server.setOwnShip({ name: 'TEST BOAT', mmsi: String(OWN), callSign: 'DA1234' });
        assert.deepEqual(server.tree.vessels.self, {
            name: 'TEST BOAT',
            mmsi: String(OWN),
            communication: { callsignVhf: 'DA1234' },
        });
    });
});
