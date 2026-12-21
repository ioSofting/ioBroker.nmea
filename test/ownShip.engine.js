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
/** What is unknown about the boat, unless a test says something else */
const NOTHING = {
    name: '',
    mmsi: '',
    callSign: '',
    boatType: '',
    catamaran: null,
    length: null,
    beam: null,
    draft: null,
};
const partB = (userId, callsign, from = 'Channel B VDL transmission') => ({
    userId,
    callsign,
    aisTransceiverInformation: from,
});

describe('Own ship in AIS', () => {
    it('recognizes the own transponder without any settings and learns who it is', () => {
        const ship = new OwnShip({});
        assert.deepEqual(ship.info, NOTHING);
        assert.equal(ship.onAis(position(OTHER)), false);
        assert.equal(ship.onAis(position(OWN, 'Own information not broadcast')), true);
        assert.equal(ship.onAis(partA(OWN, 'TEST BOAT@@@')), true);
        assert.equal(ship.onAis(partB(OWN, 'DA1234')), true);
        // received again, e.g. from a repeater
        assert.equal(ship.onAis(position(OWN)), true);
        assert.equal(ship.onAis(position(OTHER)), false);
        assert.deepEqual(ship.info, { ...NOTHING, name: 'TEST BOAT', mmsi: String(OWN), callSign: 'DA1234' });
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

    it('learns the type and the size of the boat', () => {
        const ship = new OwnShip({ ownMmsi: String(OWN) });
        ship.onAis({ ...partB(OTHER, 'DB9999', 'Channel A VDL reception'), typeOfShip: 'Pleasure', length: 9, beam: 3 });
        assert.deepEqual(ship.info, { ...NOTHING, mmsi: String(OWN) });
        ship.onAis({ ...partB(OWN, 'DA1234'), typeOfShip: 'Sailing', length: 12, beam: 4 });
        // the other half of the static data says nothing about it, and 0 means unknown
        ship.onAis(partA(OWN, 'TEST BOAT'));
        ship.onAis({ ...partB(OWN, 'DA1234'), typeOfShip: 'Unavailable', length: 0, beam: 0 });
        const { boatType, catamaran, length, beam, draft } = ship.info;
        assert.deepEqual([boatType, catamaran, length, beam, draft], ['sail', false, 12, 4, null]);
        // class A sends the draft
        ship.onAis({ userId: OWN, typeOfShip: 'Pleasure', length: 15, beam: 7.5, draft: 1.3 });
        assert.deepEqual(ship.info, {
            name: 'TEST BOAT',
            mmsi: String(OWN),
            callSign: 'DA1234',
            boatType: 'motor',
            catamaran: true,
            length: 15,
            beam: 7.5,
            draft: 1.3,
        });
    });

    it('prefers the type and the size of the settings', () => {
        const ship = new OwnShip({
            ownMmsi: String(OWN),
            boatType: 'motor',
            boatHull: 'mono',
            boatLength: 11.4,
            boatBeam: 0,
            boatDraft: '2.1',
        });
        ship.onAis({ ...partB(OWN, 'DA1234'), typeOfShip: 'Sailing', length: 12, beam: 6 });
        const { boatType, catamaran, length, beam, draft } = ship.info;
        // it is as wide as a catamaran, but the settings know better
        assert.deepEqual([boatType, catamaran, length, beam, draft], ['motor', false, 11.4, 6, 2.1]);
        assert.equal(new OwnShip({ boatHull: 'catamaran' }).info.catamaran, true);
    });

    it('forgets the size as well if several ships are reported as the own one', () => {
        const ship = new OwnShip({});
        ship.onAis({ ...partB(OTHER, 'DB9999'), typeOfShip: 'Sailing', length: 9, beam: 3 });
        assert.equal(ship.info.length, 9);
        ship.onAis(position(OWN, 'Channel A VDL transmission'));
        assert.deepEqual(ship.info, NOTHING);
        // the constant of the unknown boat did not change
        assert.deepEqual(new OwnShip({}).info, NOTHING);
    });

    it('ignores messages without an MMSI and empty call signs', () => {
        const ship = new OwnShip({ ownCallSign: '' });
        assert.equal(ship.onAis({}), false);
        assert.equal(ship.onAis(partB(OTHER, '@@@@', 'Channel A VDL reception')), false);
    });

    it('tells Signal K who the boat is', () => {
        const server = new SignalKServer({ adapter: {}, config: {}, serverVersion: '1', writePgn: () => {} });
        server.setOwnShip({ ...NOTHING, name: 'TEST BOAT', mmsi: String(OWN) });
        server.setOwnShip({ ...NOTHING, name: 'TEST BOAT', mmsi: String(OWN), callSign: 'DA1234' });
        assert.deepEqual(server.tree.vessels.self, {
            name: 'TEST BOAT',
            mmsi: String(OWN),
            communication: { callsignVhf: 'DA1234' },
        });
        server.setOwnShip({ ...NOTHING, boatType: 'sail', catamaran: false, length: 12, beam: 4, draft: 2.1 });
        const { design } = server.tree.vessels.self;
        assert.deepEqual(design.aisShipType.value, { id: 36, name: 'Sailing' });
        assert.deepEqual(design.length.value, { overall: 12 });
        assert.equal(design.beam.value, 4);
        assert.deepEqual(design.draft.value, { maximum: 2.1 });
        assert.match(design.beam.timestamp, /^\d{4}-\d\d-\d\dT/);
    });
});
