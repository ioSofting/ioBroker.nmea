// Which type a state of a decoded field gets.
//
// canboatjs names the fields by the `Id` of the definition ("windSpeed"), `Name` is only the text for
// humans ("Wind Speed"). Many proprietary PGNs have several definitions, and the same field can be a
// number in one of them and a text in another. All of them end up in the same state, so a type is only
// given if it is right for every definition; otherwise it is 'mixed'.

import type { PGNFieldEntry, PGNType } from '../types';

export interface FieldInfo {
    /** Definition of the field; undefined if canboat does not describe it (e.g. `unknownN`, `list`) */
    field?: PGNFieldEntry;
    /** `common.type` of the state; null if the field gets no state */
    type: ioBroker.CommonType | null;
    role?: string;
    /**
     * Only for fields that canboatjs translates into a text: the texts by raw value. Values without a
     * text arrive as numbers and must be written as string. Empty if the texts are not known for sure.
     */
    states?: Record<string, string>;
}

/**
 * Type and role of the values that canboatjs delivers for one definition of a field
 *
 * @param field definition from canboat.json
 */
function typeOfField(field: PGNFieldEntry): { type: ioBroker.CommonType | null; role?: string } {
    switch (field.FieldType) {
        case 'NUMBER':
            // a field with a fixed value is delivered as its description, e.g. "Msg 24 Part A"
            return { type: field.Match === undefined ? 'number' : 'mixed' };
        case 'FLOAT':
        case 'DECIMAL':
        case 'PGN':
            return { type: 'number' };
        case 'MMSI':
        case 'INDIRECT_LOOKUP':
            return { type: 'number', role: 'value' };
        case 'LOOKUP':
            return { type: field.LookupEnumeration ? 'string' : 'mixed' };
        case 'STRING_FIX':
        case 'STRING_LAU':
        case 'STRING_LZ':
        case 'DURATION': // hh:mm:ss
            return { type: 'string' };
        case 'DATE':
            return { type: 'string', role: 'value.date' };
        case 'TIME':
            return { type: 'string', role: 'value.time' };
        case 'BINARY': // a hex string ("0x1234") or a number, even in consecutive packets
        case 'SPARE':
            return { type: 'mixed', role: 'value' };
        case 'RESERVED':
            return { type: null };
        default:
            return { type: 'mixed' };
    }
}

/**
 * Finds out which state a decoded field needs
 *
 * @param pgns the definitions of canboat
 * @param pgn number of the PGN
 * @param name name of the field as canboatjs delivers it
 */
export function describeField(pgns: PGNType, pgn: number, name: string): FieldInfo {
    const fields = pgns.PGNs.filter(p => p.PGN === pgn).flatMap(p => p.Fields.filter(f => f.Id === name));
    if (!fields.length) {
        return { type: 'mixed' };
    }

    const field = fields[0];
    const { type, role } = typeOfField(field);
    if (fields.some(f => typeOfField(f).type !== type)) {
        return { field, type: 'mixed' };
    }

    const info: FieldInfo = { field, type, role };
    if (fields.some(f => f.FieldType === 'LOOKUP') && type === 'string') {
        info.states = {};
        // a fixed value is delivered as its description, which is not always one of the texts
        if (fields.every(f => f.LookupEnumeration === field.LookupEnumeration && f.Match === undefined)) {
            const lookup = pgns.LookupEnumerations.find(l => l.Name === field.LookupEnumeration);
            for (const value of lookup?.EnumValues || []) {
                info.states[value.Value] = value.Name;
            }
        }
    }
    return info;
}
