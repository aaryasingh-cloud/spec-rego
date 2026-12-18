// L039: rounding semantics use the accepted L038 64-bit big.Float API.
import { defineBuiltin } from '../core/registry.js';
import { operandOf } from '../core/operands.js';
import { num, toBigInt } from '../core/number.js';
import { parseFloat } from './arith/bigfloat.js';
import { floatText } from './arith/format.js';

// big.Float stores a nonnegative significand and a separate sign.
function integerPart(value, mode) {
  const x = parseFloat(value.text);
  if (x.m === 0n) return num(0);
  const divisor = x.e < 0 ? 1n << BigInt(-x.e) : 1n;
  const magnitude = x.e >= 0 ? x.m << BigInt(x.e) : x.m / divisor;
  const rem = x.e < 0 ? x.m % divisor : 0n;
  let absolute = magnitude;
  if (mode === 'round' && rem * 2n >= divisor) absolute += 1n;
  if (mode === 'ceil' && !x.neg && rem !== 0n) absolute += 1n;
  if (mode === 'floor' && x.neg && rem !== 0n) absolute += 1n;
  return num(x.neg ? -absolute : absolute);
}
function abs([value]) {
  operandOf('abs', 1, value, 'number');
  const exact = toBigInt(value);
  if (exact !== null) return num(exact < 0n ? -exact : exact);
  const x = parseFloat(value.text);
  return num(floatText({...x,neg:false}));
}
for (const name of ['ceil','floor','round']) {
  defineBuiltin(name, {fn: ([value]) => {
    operandOf(name, 1, value, 'number');
    return integerPart(value, name);
  }});
}
defineBuiltin('abs', {fn: abs});
