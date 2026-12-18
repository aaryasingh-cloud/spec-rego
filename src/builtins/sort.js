import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { arrayOf, compare } from '../core/value.js';

function sort([v]) {
  operandOf('sort', 1, v, 'set', 'array');
  return arrayOf([...v].sort(compare));
}
defineBuiltin('sort', { fn: sort });
