import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { compare, isArray } from '../core/value.js';

function extreme(name, [input], direction) {
  operandOf(name, 1, input, 'set', 'array');
  let best;
  for (const value of input) {
    if (best === undefined || compare(value, best) * direction > 0 ||
        (isArray(input) && direction === 1 && compare(value, best) === 0)) best = value;
  }
  return best;
}

defineBuiltin('min', { fn: (args) => extreme('min', args, -1) });
defineBuiltin('max', { fn: (args) => extreme('max', args, 1) });
