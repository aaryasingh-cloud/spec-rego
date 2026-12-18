import { defineBuiltin } from '../core/registry.js';
import { operandOf, operandError } from '../core/operands.js';
import { num, toBigInt } from '../core/number.js';

function integer(name, pos, value) {
  operandOf(name, pos, value, 'number');
  const n = toBigInt(value);
  if (n === null) throw operandError(name, pos, 'must be integer number but got floating-point number');
  return n;
}
function operate(name, values) {
  const a = integer(name, 1, values[0]);
  if (name === 'bits.negate') return num(~a);
  const b = integer(name, 2, values[1]);
  if (name === 'bits.and') return num(a & b);
  if (name === 'bits.or') return num(a | b);
  if (name === 'bits.xor') return num(a ^ b);
  if (b < 0n) throw operandError(name, 2, 'must be an unsigned integer number but got a negative integer');
  if (b > 100000n) return undefined;
  if (name === 'bits.lsh') return num(a << b);
  return num(a >> b);
}
for (const name of ['bits.and', 'bits.or', 'bits.xor', 'bits.negate', 'bits.lsh', 'bits.rsh']) {
  defineBuiltin(name, { fn: (values) => operate(name, values) });
}
