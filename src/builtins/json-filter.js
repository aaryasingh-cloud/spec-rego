// L062-json-filter: OPA v1.23.0 path-based selection with immutable nested values.
import { operandOf, operandError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isSet, isObject, keyOf, objectOf, arrayOf, setOf, typeName } from '../core/value.js';

function parseSelection(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') {
    throw operandError('json.filter', 2,
      'must be one of {set, array} containing string paths or array of path segments but got ' + typeName(value));
  }
  if (value.length === 0) return [];
  return value.replace(/^\/+/, '').split('/').map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
}

function selectedPaths(value) {
  operandOf('json.filter', 2, value, 'set', 'array');
  return (isSet(value) ? value.values() : value).map(parseSelection);
}

function selectionTree(pathList) {
  const head = new Map();
  for (const segments of pathList) {
    let part = head;
    for (let n = 0; n < segments.length; n += 1) {
      const id = keyOf(segments[n]);
      if (part.get(id) === null) break;
      if (n === segments.length - 1) {
        part.set(id, null);
        break;
      }
      if (!part.has(id)) part.set(id, new Map());
      part = part.get(id);
    }
  }
  return head;
}

function retain(value, selection) {
  if (selection === null) return value;
  if (isObject(value)) {
    return objectOf(value.entries().filter(([k]) => selection.has(keyOf(k)))
      .map(([key, child]) => [key, retain(child, selection.get(keyOf(key)))]));
  }
  if (Array.isArray(value)) {
    const out = [];
    for (let i = 0; i < value.length; i += 1) {
      const id = keyOf(String(i));
      if (selection.has(id)) out.push(retain(value[i], selection.get(id)));
    }
    return arrayOf(out);
  }
  if (isSet(value)) {
    return setOf(value.values().filter((v) => selection.has(keyOf(v)))
      .map((v) => retain(v, selection.get(keyOf(v)))));
  }
  return value;
}

defineBuiltin('json.filter', {
  fn: ([obj, options]) => {
    operandOf('json.filter', 1, obj, 'object');
    return retain(obj, selectionTree(selectedPaths(options)));
  },
});
