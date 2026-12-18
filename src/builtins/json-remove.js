// L063-json-remove: immutable JSON path removal (OPA v1.23.0, including sets).
import { operandOf, operandError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isObject, isSet, keyOf, objectOf, setOf, typeName } from '../core/value.js';

function segments(path) {
  if (Array.isArray(path)) return path;
  if (typeof path !== 'string') {
    throw operandError('json.remove', 2,
      'must be one of {set, array} containing string paths or array of path segments but got ' + typeName(path));
  }
  if (path === '') return [];
  const parts = path.replace(/^\/+/, '').split('/');
  return parts.map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
}

function paths(value) {
  operandOf('json.remove', 2, value, 'set', 'array');
  const list = isSet(value) ? value.values() : value;
  return list.map(segments);
}

function treeOf(pathsList) {
  const root = new Map();
  for (const path of pathsList) {
    let tree = root;
    for (let i = 0; i < path.length; i += 1) {
      const key = keyOf(path[i]);
      if (!tree.has(key)) tree.set(key, i === path.length - 1 ? null : new Map());
      else if (i === path.length - 1) tree.set(key, null);
      const next = tree.get(key);
      if (next === null) break;
      tree = next;
    }
  }
  return root;
}

function without(value, tree) {
  if (tree === undefined) return value;
  if (tree === null) return undefined;
  if (isObject(value)) {
    const pairs = [];
    for (const [key, child] of value.entries()) {
      const result = without(child, tree.get(keyOf(key)));
      if (result !== undefined) pairs.push([key, result]);
    }
    return objectOf(pairs);
  }
  if (isSet(value)) {
    const items = [];
    for (const item of value.values()) {
      const result = without(item, tree.get(keyOf(item)));
      if (result !== undefined) items.push(result);
    }
    return setOf(items);
  }
  if (Array.isArray(value)) {
    const items = [];
    for (let i = 0; i < value.length; i += 1) {
      const result = without(value[i], tree.get(keyOf(String(i))));
      if (result !== undefined) items.push(result);
    }
    return arrayOf(items);
  }
  return value;
}

defineBuiltin('json.remove', { fn: ([obj, arg]) => {
  operandOf('json.remove', 1, obj, 'object');
  return without(obj, treeOf(paths(arg)));
} });
