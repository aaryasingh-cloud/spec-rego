// Select or exclude top-level object keys using Rego value equality.
import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { isObject, isSet, objectOf, setOf } from '../core/value.js';

function select(name, [obj, keys], keep) {
  operandOf(name, 1, obj, 'object');
  operandOf(name, 2, keys, 'object', 'set', 'array');
  const selected = isSet(keys) ? keys : setOf(isObject(keys) ? keys.keys() : keys);
  return objectOf(obj.entries().filter(([key]) => selected.has(key) === keep));
}

defineBuiltin('object.remove', { fn: (args) => select('object.remove', args, false) });
defineBuiltin('object.filter', { fn: (args) => select('object.filter', args, true) });
