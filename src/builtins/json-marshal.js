// L065-json-marshal: OPA v1.23.0 JSON representation and Go encoding/json escaping.
import { defineBuiltin } from '../core/registry.js';
import { RegoNumber } from '../core/number.js';
import { isObject, isSet, isString, compareStrings } from '../core/value.js';

function goString(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (ch) =>
    '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
}

function encode(value) {
  if (value === null) return 'null';
  if (value === true || value === false) return String(value);
  if (isString(value)) return goString(value);
  if (value instanceof RegoNumber) return value.text;
  if (Array.isArray(value)) return '[' + value.map(encode).join(',') + ']';
  if (isSet(value)) return '[' + value.values().map(encode).join(',') + ']';
  if (isObject(value)) {
    const keys = new Map();
    for (const [k, v] of value.entries()) keys.set(isString(k) ? k : encode(k), v);
    const pairs = [...keys.entries()].sort(([a], [b]) => compareStrings(a, b));
    return '{' + pairs.map(([k, v]) => goString(k) + ':' + encode(v)).join(',') + '}';
  }
  return 'null';
}

defineBuiltin('json.marshal', { fn: ([value]) => encode(value) });
