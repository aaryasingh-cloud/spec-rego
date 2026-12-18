import { defineBuiltin } from '../core/registry.js';
import { operandOf, builtinError, operandError } from '../core/operands.js';
import { num, toBigInt } from '../core/number.js';
import { arrayOf } from '../core/value.js';

const LIMIT = 1000000n;
function integer(name, pos, value) {
  operandOf(name, pos, value, 'number');
  const n = toBigInt(value);
  if (n === null) throw operandError(name, pos, 'must be integer number but got floating-point number');
  return n;
}
function range(name, [a, b, step]) {
  const start = integer(name, 1, a);
  const end = integer(name, 2, b);
  let stride = start <= end ? 1n : -1n;
  if (name === 'numbers.range_step') {
    const width = integer(name, 3, step);
    if (width <= 0n) throw builtinError(name, 'numbers.range_step: step must be a positive integer');
    stride = start <= end ? width : -width;
  }
  if (stride === 0n) return undefined;
  const count = (end - start) / stride + 1n;
  if (count > LIMIT) return undefined;
  const out = [];
  for (let x = start; stride > 0n ? x <= end : x >= end; x += stride) out.push(num(x));
  return arrayOf(out);
}
for (const name of ['numbers.range', 'numbers.range_step']) {
  defineBuiltin(name, { fn: (values) => range(name, values) });
}
