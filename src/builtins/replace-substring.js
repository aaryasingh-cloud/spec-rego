import './replace-substring/type-validation.js';
// L060-replace-substring: OPA v1.23.0 replace, strings.replace_n and substring.
import { toBigInt } from '../core/number.js';
import { operandError, operandOf, builtinError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isString } from '../core/value.js';
import { replaceBytes } from './replace-substring/utf8.js';

function replace([text, old, next]) {
  const name = 'replace';
  operandOf(name, 1, text, 'string');
  operandOf(name, 2, old, 'string');
  operandOf(name, 3, next, 'string');
  if (old !== '' && !text.includes(old)) return text;
  return replaceBytes(text, [[old, next]]);
}

function replaceN([patterns, text]) {
  const name = 'strings.replace_n';
  operandOf(name, 1, patterns, 'object');
  operandOf(name, 2, text, 'string');
  const pairs = [];
  for (const [key, value] of patterns.entries()) {
    if (!isString(key)) throw operandError(name, 1, 'non-string key found in pattern object');
    if (!isString(value)) throw operandError(name, 1, 'non-string value found in pattern object');
    pairs.push([key, value]);
  }
  if (pairs.length === 0) return text;
  return replaceBytes(text, pairs);
}

function indexOfNumber(name, position, value) {
  operandOf(name, position, value, 'number');
  const x = toBigInt(value);
  if (x === null || x < -9223372036854775808n || x > 9223372036854775807n) {
    throw operandError(name, position, 'must be integer number but got floating-point number');
  }
  return x;
}

function substring([text, startValue, lengthValue]) {
  const name = 'substring';
  operandOf(name, 1, text, 'string');
  const start = indexOfNumber(name, 2, startValue);
  const length = indexOfNumber(name, 3, lengthValue);
  if (start < 0n) throw builtinError(name, 'negative offset');
  const runes = [...text];
  if (start >= BigInt(runes.length)) return '';
  const first = Number(start);
  const end = length < 0n ? runes.length : first + Number(length > BigInt(runes.length) ? BigInt(runes.length) : length);
  return runes.slice(first, end).join('');
}

defineBuiltin('replace', { fn: replace });
defineBuiltin('strings.replace_n', { fn: replaceN });
defineBuiltin('substring', { fn: substring });
