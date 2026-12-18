import { defineBuiltin } from '../core/registry.js';
import { operandOf, operandElementError, operandError } from '../core/operands.js';
import { toBigInt } from '../core/number.js';
import { arrayOf, isString } from '../core/value.js';

function concat([sep, input]) {
  operandOf('concat', 1, sep, 'string');
  operandOf('concat', 2, input, 'set', 'array');
  const values = [];
  for (const v of input) {
    if (!isString(v)) throw operandElementError('concat', 2, input, v, 'string');
    values.push(v);
  }
  return values.join(sep);
}
function parts(name, a, b) {
  operandOf(name, 1, a, 'string');
  operandOf(name, 2, b, 'string');
  return b === '' ? [...a] : a.split(b);
}
function splitN([a, b, limit]) {
  const result = parts('strings.split_n', a, b);
  operandOf('strings.split_n', 3, limit, 'number');
  const n = toBigInt(limit);
  if (n === null || n < -9223372036854775808n || n > 9223372036854775807n) {
    throw operandError('strings.split_n', 3, 'must be integer number but got floating-point number');
  }
  return arrayOf(n >= 0n ? result.slice(0, Number(n)) : result.slice(Number(n)));
}
defineBuiltin('concat', { fn: concat });
defineBuiltin('split', { fn: ([a,b]) => arrayOf(parts('split', a,b)) });
defineBuiltin('strings.split_n', { fn: splitN });
