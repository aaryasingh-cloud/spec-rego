// Set operations use the immutable, value-keyed sets from the shared runtime.
import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { setOf } from '../core/value.js';

function intersect(a, b) {
  return setOf(a.values().filter((v) => b.has(v)));
}

function binary(name, [a, b]) {
  operandOf(name, 1, a, 'set');
  operandOf(name, 2, b, 'set');
  return name === 'and' ? intersect(a, b) : setOf([...a, ...b]);
}

function intersection([input]) {
  operandOf('intersection', 1, input, 'set');
  let result;
  for (const item of input) {
    const next = operandOf('intersection', 1, item, 'set');
    result = result === undefined ? next : intersect(result, next);
  }
  return result ?? setOf();
}

function union([input]) {
  operandOf('union', 1, input, 'set');
  const values = [];
  for (const item of input) {
    operandOf('union', 1, item, 'set');
    for (const value of item) values.push(value);
  }
  return setOf(values);
}

defineBuiltin('and', { fn: (args) => binary('and', args) });
defineBuiltin('or', { fn: (args) => binary('or', args) });
defineBuiltin('intersection', { fn: intersection });
defineBuiltin('union', { fn: union });
