const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, dirname } = require('node:path');
const { FromPgn } = require('@canboat/canboatjs');
const { describeField } = require('../build/lib/fieldTypes');
const META_DATA = require('../build/lib/metaData').default;

const PGNS = JSON.parse(
    readFileSync(join(dirname(require.resolve('@canboat/ts-pgns')), '..', 'canboat.json'), 'utf8'),
);

function decode(pgn, bytes) {
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(',');
    const parser = new FromPgn({ includeRawData: true });
    parser.on('error', () => {});
    return parser.parseString(`2026-12-21T10:00:00.000Z,3,${pgn},35,255,${bytes.length},${hex}`);
}

describe('types of the states of decoded fields', () => {
    it('knows the fields of the wind by the names that canboatjs delivers', () => {
        const { fields } = decode(130306, [0x01, 0x8d, 0x02, 0x09, 0x3d, 0x02, 0xff, 0xff]);
        assert.equal(fields.windSpeed, 6.53);
        assert.equal(fields.reference, 'Apparent');

        assert.equal(describeField(PGNS, 130306, 'windSpeed').type, 'number');
        assert.equal(describeField(PGNS, 130306, 'windSpeed').field.Name, 'Wind Speed');
        assert.equal(describeField(PGNS, 130306, 'windAngle').type, 'number');

        const reference = describeField(PGNS, 130306, 'reference');
        assert.equal(reference.type, 'string');
        assert.equal(reference.states[2], 'Apparent');
    });

    it('creates no state for reserved bits', () => {
        assert.equal(describeField(PGNS, 130306, 'reserved').type, null);
    });

    it('stays with mixed for fields that canboat does not describe', () => {
        assert.deepEqual(describeField(PGNS, 130306, 'unknown1'), { type: 'mixed' });
        assert.deepEqual(describeField(PGNS, 1, 'windSpeed'), { type: 'mixed' });
    });

    it('stays with mixed if the definitions of a PGN contradict each other', () => {
        const field = (Id, FieldType, more) => ({ Id, Name: Id, FieldType, ...more });
        const pgns = {
            PGNs: [
                { PGN: 1, Fields: [field('a', 'NUMBER'), field('b', 'NUMBER'), field('c', 'LOOKUP', { LookupEnumeration: 'X' })] },
                { PGN: 1, Fields: [field('a', 'STRING_FIX'), field('b', 'FLOAT'), field('c', 'LOOKUP', { LookupEnumeration: 'Y' })] },
            ],
            LookupEnumerations: [{ Name: 'X', EnumValues: [{ Name: 'One', Value: 1 }] }],
        };
        assert.equal(describeField(pgns, 1, 'a').type, 'mixed');
        assert.equal(describeField(pgns, 1, 'b').type, 'number');
        // always a text, but it is not known which ones
        assert.equal(describeField(pgns, 1, 'c').type, 'string');
        assert.deepEqual(describeField(pgns, 1, 'c').states, {});
    });

    it('stays with mixed for a number with a fixed value, it arrives as text', () => {
        assert.equal(describeField(PGNS, 130842, 'messageId').type, 'mixed');
    });

    it('gives every field that is converted into another unit the type number', () => {
        const wrong = [];
        for (const pgn of new Set(PGNS.PGNs.map(p => p.PGN))) {
            for (const def of PGNS.PGNs.filter(p => p.PGN === pgn)) {
                for (const { Id } of def.Fields) {
                    // `length` is not only the one of a vessel, but also the duration of a song (a text)
                    if (META_DATA[`${def.Id}.${Id}`] || (META_DATA[Id] && Id !== 'length')) {
                        const { type } = describeField(PGNS, pgn, Id);
                        if (type !== 'number') {
                            wrong.push(`${pgn} ${def.Id}.${Id}: ${type}`);
                        }
                    }
                }
            }
        }
        assert.deepEqual(wrong, []);
    });

    it('fits to what canboatjs decodes, for every definition', function () {
        this.timeout(60000);
        let seed = 1;
        const randomByte = () => {
            seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
            return (seed >> 16) & 0xff;
        };
        const wrong = new Set();
        let checked = 0;
        for (const def of PGNS.PGNs) {
            const length = Math.min(def.Length || def.MinLength || 60, 220);
            for (let round = 0; round < 20; round++) {
                const bytes = Buffer.alloc(length);
                for (let i = 0; i < length; i++) {
                    bytes[i] = round ? randomByte() : 0;
                }
                // the fixed values select the definition
                for (const field of def.Fields) {
                    for (let i = 0; field.Match !== undefined && i < field.BitLength; i++) {
                        const bit = field.BitOffset + i;
                        if (bit >> 3 < length) {
                            const on = Math.floor(field.Match / 2 ** i) % 2;
                            bytes[bit >> 3] = (bytes[bit >> 3] & ~(1 << (bit & 7))) | (on << (bit & 7));
                        }
                    }
                }
                let data;
                try {
                    data = decode(def.PGN, bytes);
                } catch {
                    continue; // random bytes are not always a valid message
                }
                for (const [name, value] of Object.entries(data?.fields || {})) {
                    const { type, states } = describeField(PGNS, def.PGN, name);
                    if (!type || type === 'mixed' || value === null) {
                        continue;
                    }
                    checked++;
                    // with `states` the adapter writes unknown numbers as string
                    if (typeof value !== type && !(states && typeof value === 'number')) {
                        wrong.add(`${def.PGN}.${name}: ${type}, but ${JSON.stringify(value)}`);
                    }
                }
            }
        }
        assert.ok(checked > 10000, `only ${checked} values checked`);
        assert.deepEqual([...wrong], []);
    });
});
