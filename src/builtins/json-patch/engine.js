// Immutable nested edit-tree for RFC 6902 operations over Rego object, array and set values.
import { isNumber, isObject, isSet, keyOf, equal, arrayOf, objectOf, setOf } from '../../core/value.js';
import { toBigInt } from '../../core/number.js';
import { textOf } from '../../core/text.js';

export function pathOf(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') throw new Error('invalid JSON path');
  if (value.length === 0) return [];
  return value.replace(/^\/+/, '').split('/').map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
}

function arrayIndex(key, size, add) {
  if (key === '-' && add) return size;
  const value = isNumber(key) ? toBigInt(key) : typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key) ? BigInt(key) : null;
  if (value === null || value > BigInt(size) || value < 0n || (!add && value === BigInt(size))) {
    throw new Error(add ? 'index for array insertion out of bounds' : 'index for array deletion out of bounds');
  }
  return Number(value);
}

function findChild(value, key) {
  if (isObject(value)) return value.get(key);
  if (Array.isArray(value)) return value[arrayIndex(key, value.length, false)];
  if (isSet(value)) return value.has(key) ? key : undefined;
  throw new Error('cannot traverse scalar');
}

export function findAt(value, path) {
  let current = value;
  for (const segment of path) {
    if (current === undefined) throw new Error('path does not exist');
    current = findChild(current, segment);
  }
  if (current === undefined) throw new Error('path does not exist');
  return current;
}

function editObject(value, key, rest, mode, payload) {
  const old = value.get(key);
  if ((mode !== 'add' || rest.length > 0) && old === undefined) throw new Error(`cannot delete child key ${textOf(key)} that does not exist`);
  const result = rest.length === 0 ? (mode === 'remove' ? undefined : payload) : edit(old, rest, mode, payload);
  const pairs = value.entries().filter(([k]) => keyOf(k) !== keyOf(key));
  if (result !== undefined) pairs.push([key, result]);
  return objectOf(pairs);
}

function editArray(value, key, rest, mode, payload) {
  const leaf = rest.length === 0;
  const index = arrayIndex(key, value.length, leaf && mode === 'add');
  const out = [...value];
  if (leaf) {
    if (mode === 'add') out.splice(index, 0, payload);
    else if (mode === 'remove') out.splice(index, 1);
    else out[index] = payload;
  } else out[index] = edit(out[index], rest, mode, payload);
  return arrayOf(out);
}

function editSet(value, key, rest, mode, payload) {
  const old = value.has(key) ? key : undefined;
  if ((mode !== 'add' || rest.length !== 0) && old === undefined) throw new Error('set element does not exist');
  const updated = rest.length ? edit(old, rest, mode, payload) : mode === 'remove' ? undefined : payload;
  if (rest.length === 0 && mode === 'add' && !equal(key, updated)) throw new Error('set insert value does not match key');
  const values = value.values().filter((v) => !equal(v, key));
  if (updated !== undefined) values.push(updated);
  return setOf(values);
}

export function edit(value, path, mode, payload) {
  if (path.length === 0) return mode === 'remove' ? undefined : payload;
  const [key, ...rest] = path;
  if (isObject(value)) return editObject(value, key, rest, mode, payload);
  if (Array.isArray(value)) return editArray(value, key, rest, mode, payload);
  if (isSet(value)) return editSet(value, key, rest, mode, payload);
  throw new Error('cannot modify scalar');
}
