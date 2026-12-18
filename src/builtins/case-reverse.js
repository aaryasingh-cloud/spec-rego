// L058-case-reverse: Go per-rune case conversion and Unicode code-point reversal.
import { operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';

function simpleCase(text, upper) {
  let result = '';
  for (const ch of text) {
    const mapped = upper ? ch.toUpperCase() : ch.toLowerCase();
    if ([...mapped].length === 1) result += mapped;
    else if (!upper && ch === '\u0130') result += 'i';
    else result += ch;
  }
  return result;
}

function define(name, fn) {
  defineBuiltin(name, { fn: ([text]) => {
    operandOf(name, 1, text, 'string');
    return fn(text);
  } });
}

define('lower', (text) => simpleCase(text, false));
define('upper', (text) => simpleCase(text, true));
define('strings.reverse', (text) => [...text].reverse().join(''));
