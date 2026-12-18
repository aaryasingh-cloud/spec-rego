import { defineBuiltin } from '../core/registry.js';
import { operandOf, operandError } from '../core/operands.js';
import { toBigInt } from '../core/number.js';
import { arrayOf } from '../core/value.js';

function integer(v, pos) {
  operandOf('array.slice', pos, v, 'number');
  const n = toBigInt(v);
  if (n === null) throw operandError('array.slice', pos, 'must be integer number but got floating-point number');
  if (n < -9223372036854775808n || n > 9223372036854775807n) throw operandError('array.slice', pos, 'must be integer number but got floating-point number');
  return n;
}
function slice([a, start, stop]) {
  operandOf('array.slice', 1, a, 'array');
  const lo = integer(start, 2);
  if (lo >= BigInt(a.length)) return arrayOf([]);
  const hi = integer(stop, 3);
  const end = Math.min(a.length, Math.max(0, Number(hi)));
  return arrayOf(a.slice(Math.min(end, Math.max(0, Number(lo))), end));
}
function concat([a,b]) {
  return arrayOf([...operandOf('array.concat', 1, a, 'array'), ...operandOf('array.concat', 2, b, 'array')]);
}
defineBuiltin('array.concat', { fn: concat });
defineBuiltin('array.slice', { fn: slice });
