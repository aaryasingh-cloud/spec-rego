// L044: sum/product, exact integer aggregates and Go big.Float for fractions.
import { defineBuiltin } from '../core/registry.js';
import { operandOf, operandElementError } from '../core/operands.js';
import { isNumber } from '../core/value.js';
import { num, toBigInt } from '../core/number.js';
import { parseFloat, add as floatAdd, mul as floatMul } from './arith/bigfloat.js';
import { floatText } from './arith/format.js';

function aggregate(name, [collection]) {
  operandOf(name, 1, collection, 'array', 'set');
  const values = [];
  let integerOnly = true;
  for (const value of collection) {
    if (!isNumber(value)) throw operandElementError(name, 1, collection, value, 'number');
    values.push(value);
    if (toBigInt(value) === null) integerOnly = false;
  }
  if (integerOnly) {
    let total = name === 'sum' ? 0n : 1n;
    for (const value of values) {
      const n = toBigInt(value);
      total = name === 'sum' ? total + n : total * n;
    }
    return num(total);
  }
  // Go builtinProduct uses big.NewFloat(1): receiver precision 53 bits.
  // builtinSum starts with new(big.Float): its precision becomes 64 on first Add.
  let total = parseFloat(name === 'sum' ? '0' : '1', name === 'sum' ? 64 : 53);
  for (const value of values) {
    const x = parseFloat(value.text);
    total = name === 'sum' ? floatAdd(total,x) : floatMul(total,x,53);
  }
  return num(floatText(total));
}
defineBuiltin('sum', {fn: args => aggregate('sum',args)});
defineBuiltin('product', {fn: args => aggregate('product',args)});
