// Right-biased recursive merge. A scalar on the right replaces a whole subtree.
import { defineBuiltin } from '../core/registry.js';
import { operandOf, operandElementError } from '../core/operands.js';
import { equal, isObject, objectOf } from '../core/value.js';

function merge(a, b) {
  if (a.size === 0) return b;
  if (b.size === 0 || equal(a, b)) return a;
  const entries = [...a.entries()];
  for (const [key, right] of b) {
    const left = a.get(key);
    entries.push([key, isObject(left) && isObject(right) ? merge(left, right) : right]);
  }
  return objectOf(entries);
}

function union([a, b]) {
  return merge(operandOf('object.union', 1, a, 'object'),
    operandOf('object.union', 2, b, 'object'));
}

function unionN([items]) {
  operandOf('object.union_n', 1, items, 'array');
  let result = objectOf();
  for (const item of items) {
    if (!isObject(item)) throw operandElementError('object.union_n', 1, items, item, 'object');
    result = merge(result, item);
  }
  return result;
}

defineBuiltin('object.union', { fn: union });
defineBuiltin('object.union_n', { fn: unionN });
