import { defineBuiltin } from '../core/registry.js';
import { operandOf, builtinError, operandError, operandEnumError } from '../core/operands.js';
import { isNumber } from '../core/value.js';
import { num, toBigInt, toFloat, isNumberText } from '../core/number.js';

function toNumber([v]) {
  if (isNumber(v)) return v;
  if (v === null || v === false) return num(0);
  if (v === true) return num(1);
  if (typeof v !== 'string') return undefined;
  const value = v.trim();
  if (value !== v) throw builtinError('to_number', 'strconv.ParseFloat: parsing ' + JSON.stringify(v) + ': invalid syntax');
  if (/^[+-]?(?:nan|inf|infinity)$/i.test(value)) {
    throw operandError('to_number', 1, 'must be valid number string but got string');
  }
  if (isNumberText(value)) return num(value);
  throw builtinError('to_number', 'strconv.ParseFloat: parsing ' + JSON.stringify(v) + ': invalid syntax');
}
function formatInt([val, base]) {
  operandOf('format_int', 1, val, 'number');
  operandOf('format_int', 2, base, 'number');
  const b = toBigInt(base);
  if (![2n, 8n, 10n, 16n].includes(b)) {
    throw operandEnumError('format_int', 2, '2', '8', '10', '16');
  }
  let n = toBigInt(val);
  if (n === null) {
    const f = toFloat(val);
    if (!Number.isFinite(f)) return undefined;
    n = BigInt(Math.trunc(f));
  }
  return n.toString(Number(b));
}
defineBuiltin('to_number', { fn: toNumber });
defineBuiltin('format_int', { fn: formatInt });
