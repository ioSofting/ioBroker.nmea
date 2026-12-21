/* jshint -W097 */
/* jshint strict: false */
/* jslint node: true */
const expect = require('chai').expect;
const setup = require('@iobroker/legacy-testing');

let objects = null;
let states = null;
let onStateChanged = null;

const adapterShortName = setup.adapterName.substring(setup.adapterName.indexOf('.') + 1);
const runningMode = require('../io-package.json').common.mode;

// AIS data of a vessel whose object an older version deleted, and of a vessel with object
const ORPHAN_ID = `${adapterShortName}.0.aisClassAPositionReport.211000001`;
const VESSEL_ID = `${adapterShortName}.0.aisClassAPositionReport.211000002`;

// the wind speed as older versions created it, with the settings of a history adapter
const WIND_SPEED_ID = `${adapterShortName}.0.windData.windSpeed`;
const WIND_CUSTOM = { 'influxdb.0': { enabled: true, changesOnly: true } };

// the foreign states of the settings, which getStateUsages must name
const CHAIN_ID = '0_userdata.0.anchor.chain';
const TEMPERATURE_ID = '0_userdata.0.outside.temperature';

let sendToID = 1;

function sendTo(target, command, message, callback) {
    onStateChanged = (id, state) => {
        if (id === 'messagebox.system.adapter.test.0') {
            callback(state.message);
        }
    };

    states.pushMessage(`system.adapter.${target}`, {
        command,
        message,
        from: 'system.adapter.test.0',
        callback: {
            message,
            id: sendToID++,
            ack: false,
            time: Date.now(),
        },
    });
}

function checkConnectionOfAdapter(cb, counter) {
    counter = counter || 0;
    console.log(`Try check #${counter}`);
    if (counter > 30) {
        cb && cb('Cannot check connection');
        return;
    }

    states.getState(`system.adapter.${adapterShortName}.0.alive`, (err, state) => {
        err && console.error(err);
        if (state && state.val) {
            cb && cb();
        } else {
            setTimeout(() => checkConnectionOfAdapter(cb, counter + 1), 1000);
        }
    });
}

describe(`Test ${adapterShortName} adapter`, function () {
    before(`Test ${adapterShortName} adapter: Start js-controller`, function (_done) {
        this.timeout(600000); // because of the first installation from npm

        setup.setupController(async () => {
            const config = await setup.getAdapterConfig();
            // enable adapter
            config.common.enabled = true;
            config.common.loglevel = 'debug';

            config.native.chainLength = CHAIN_ID;
            config.native.simulationEnabled = false;
            config.native.simulate = [{ oid: TEMPERATURE_ID, type: 'temperature', subType: 'Outside Temperature' }];

            await setup.setAdapterConfig(config.common, config.native);

            setup.startController(
                false,
                (id, obj) => {},
                (id, state) => onStateChanged && onStateChanged(id, state),
                (_objects, _states) => {
                    objects = _objects;
                    states = _states;
                    const vessel = {
                        type: 'state',
                        common: { name: 'Vessel', type: 'object', role: 'value', read: true, write: false },
                        native: {},
                    };
                    const windSpeed = {
                        type: 'state',
                        common: {
                            name: 'windSpeed',
                            type: 'mixed',
                            role: 'value.speed.wind',
                            unit: 'kn',
                            read: true,
                            write: false,
                            custom: WIND_CUSTOM,
                        },
                        native: {},
                    };
                    objects.setObject(WIND_SPEED_ID, windSpeed, () =>
                        objects.setObject(VESSEL_ID, vessel, () =>
                            states.setState(VESSEL_ID, { val: '{}', ack: true }, () =>
                                states.setState(ORPHAN_ID, { val: '{}', ack: true }, () =>
                                    setup.startAdapter(objects, states, () => _done()),
                                ),
                            ),
                        ),
                    );
                },
            );
        });
    });

    it(`Test ${adapterShortName} instance object: it must exists`, function (done) {
        objects.getObject(`system.adapter.${adapterShortName}.0`, (err, obj) => {
            expect(err).to.be.null;
            expect(obj).to.be.an('object');
            expect(obj).not.to.be.null;
            done();
        });
    });

    it(`Test ${adapterShortName} adapter: Check if adapter started`, function (done) {
        this.timeout(60000);
        checkConnectionOfAdapter(res => {
            if (res) console.log(res);
            if (runningMode === 'daemon') {
                expect(res).not.to.be.equal('Cannot check connection');
            } else {
                //??
            }
            done();
        });
    });
    /**/

    it(`Test ${adapterShortName} adapter: Deletes the states without object`, async function () {
        this.timeout(30000);
        const getState = id =>
            new Promise((resolve, reject) => states.getState(id, (err, state) => (err ? reject(err) : resolve(state))));
        // onReady() runs after the adapter is alive
        for (let i = 0; i < 40 && (await getState(ORPHAN_ID)); i++) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        expect(await getState(ORPHAN_ID)).to.be.null;
        expect(await getState(VESSEL_ID)).to.be.an('object');
    });

    it(`Test ${adapterShortName} adapter: Names the states of its settings (getStateUsages)`, function (done) {
        this.timeout(10000);
        states.subscribeMessage('system.adapter.test.0');
        sendTo(`${adapterShortName}.0`, 'getStateUsages', { lang: 'de' }, result => {
            expect(result.version).to.equal(1);
            expect(result.error).to.be.undefined;
            const byId = Object.fromEntries(result.usages.map(usage => [usage.id, usage]));
            expect(byId[CHAIN_ID].access).to.deep.equal(['read', 'write', 'trigger']);
            expect(byId[CHAIN_ID].where).to.deep.equal(['Anker', 'State der Kettenlänge']);
            expect(byId[CHAIN_ID].link).to.equal(`#tab-instances/config/system.adapter.${adapterShortName}.0`);
            expect(byId[TEMPERATURE_ID].active).to.equal(false);

            sendTo(`${adapterShortName}.0`, 'getStateUsages', { ids: [TEMPERATURE_ID] }, only => {
                expect(only.usages.map(usage => usage.id)).to.deep.equal([TEMPERATURE_ID]);
                expect(only.usages[0].where).to.deep.equal(['Simulation', 'Source 1 (Outside Temperature)']);
                done();
            });
        });
    });

    it(`Test ${adapterShortName} adapter: Gives the values of the bus their type, also in existing objects`, async function () {
        this.timeout(30000);
        const getObject = id =>
            new Promise((resolve, reject) => objects.getObject(id, (err, obj) => (err ? reject(err) : resolve(obj))));
        const getState = id =>
            new Promise((resolve, reject) => states.getState(id, (err, state) => (err ? reject(err) : resolve(state))));

        // PGN 130306: 6.53 m/s, 1.5625 rad, apparent, the reserved bits are not empty.
        // PGN 130816: a song of 201 seconds, its `length` is not the one of a vessel in meters
        const lines = [
            '2026-12-21T10:00:00.000Z,2,130306,105,255,8,01,8d,02,09,3d,02,ff,ff',
            '2026-12-21T10:00:01.000Z,2,130816,105,255,24,13,81,00,0d,00,00,00,00,00,00,00,00,00,00,00,28,11,03,00,00,00,00,00,00',
        ];
        const rawId = `${adapterShortName}.0.test.rawString`;
        await new Promise(resolve =>
            states.setState(rawId, { val: lines.join('\n'), ack: false }, resolve),
        );
        for (let i = 0; i < 40 && !(await getState(rawId))?.ack; i++) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        const speed = await getObject(WIND_SPEED_ID);
        expect(speed.common.type).to.equal('number');
        expect(speed.common.unit).to.equal('kn');
        expect(speed.common.custom).to.deep.equal(WIND_CUSTOM);
        expect((await getState(WIND_SPEED_ID)).val).to.equal(12.69);

        const channel = `${adapterShortName}.0.windData`;
        expect((await getObject(`${channel}.windAngle`)).common.type).to.equal('number');
        const reference = await getObject(`${channel}.reference`);
        expect(reference.common.type).to.equal('string');
        expect(reference.common.states.Apparent).to.equal('Apparent');
        expect((await getState(`${channel}.reference`)).val).to.equal('Apparent');
        expect(await getObject(`${channel}.reserved`)).to.be.not.ok;

        const lengths = await new Promise((resolve, reject) =>
            states.getKeys(`${adapterShortName}.0.*.length`, (err, keys) => (err ? reject(err) : resolve(keys))),
        );
        // `info.length` is the length of the own boat
        const songs = lengths.filter(id => id !== `${adapterShortName}.0.info.length`);
        expect(songs).to.have.length(1);
        expect((await getState(songs[0])).val).to.equal('00:03:21');
        expect((await getObject(songs[0])).common.type).to.equal('string');
        expect((await getObject(songs[0])).common.unit).to.be.undefined;
    });

    /*
    PUT YOUR OWN TESTS HERE USING
    it('Testname', function ( done) {
        ...
    });

    You can also use "sendTo" method to send messages to the started adapter
*/

    after(`Test ${adapterShortName} adapter: Stop js-controller`, function (done) {
        this.timeout(10000);

        setup.stopController(normalTerminated => {
            console.log(`Adapter normal terminated: ${normalTerminated}`);
            done();
        });
    });
});
