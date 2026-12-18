import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { arrayOf, isArray } from '../core/value.js';

function flatten([a]) {
  operandOf('array.flatten', 1, a, 'array');
  const values = [];
  for (const v of a) {
    if (isArray(v)) {
      for (const x of v) values.push(x);
    } else values.push(v);
  }
  return arrayOf(values);
}
defineBuiltin('array.flatten', { fn: flatten });
defineBuiltin('array.reverse', { fn: ([a]) => arrayOf([...operandOf('array.reverse', 1, a, 'array')].reverse()) });
