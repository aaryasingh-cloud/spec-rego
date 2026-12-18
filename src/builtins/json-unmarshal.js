// L067-json-unmarshal: OPA JSON decoding and exact Rego numeric representation.
import { defineBuiltin } from '../core/registry.js';
import { operandOf, builtinError } from '../core/operands.js';
import { parseJSON } from '../core/json.js';
import { RegoNumber } from '../core/number.js';
import { isObject } from '../core/value.js';

function unsupportedExponent(value) {
  const pending = [value];
  while (pending.length > 0) {
    const current = pending.pop();
    if (current instanceof RegoNumber) {
      const match = /[eE]([+-]?\d+)$/.exec(current.text);
      if (match) {
        const exponent = BigInt(match[1]);
        // Empirical OPA 1.23.0 decoding bounds: large positive powers cannot
        // materialize; extremely negative exponents have different reference bounds.
        if (exponent >= 2147483648n) return 'invalid number: invalid float';
        if (exponent > 30102n || (exponent < -30103n && exponent > -2147483646n)) {
          return 'invalid number: number too big';
        }
      }
    } else if (Array.isArray(current)) pending.push(...current);
    else if (isObject(current)) {
      for (const [, child] of current.entries()) pending.push(child);
    }
  }
  return false;
}

function valid([text]) {
  if (typeof text !== 'string') return false;
  try { parseJSON(text); return true; } catch { return false; }
}

function literalDiagnostic(trimmed) {
  if (trimmed === '') return 'EOF';
  const badEscape = /\\([^"\\/bfnrtu])/.exec(trimmed);
  if (badEscape) return 'invalid escape sequence `\\' + badEscape[1] + '` in string';
  if (/^0\d/.test(trimmed)) return `error: invalid character '${trimmed[1]}' after top-level value`;
  const badTrue = /\btru([^e])/.exec(trimmed);
  if (badTrue) return `invalid character '${badTrue[1]}' in literal true (expecting 'e')`;
  const badFalse = /\bf([^a])/.exec(trimmed);
  if (badFalse) return `invalid character '${badFalse[1]}' in literal false (expecting 'a')`;
  const badTrueMiddle = /\btr([^u])/.exec(trimmed);
  if (badTrueMiddle) return `invalid character '${badTrueMiddle[1]}' in literal true (expecting 'u')`;
  return null;
}

function jsonDiagnostic(text) {
  const trimmed = text.trim();
  const literal = literalDiagnostic(trimmed);
  if (literal !== null) return literal;
  const badKey = /(?:\{|,)\s*([^\s"{}:,])/.exec(trimmed);
  if (badKey && !trimmed.startsWith('[')) {
    return `invalid character '${badKey[1]}' looking for beginning of object key string`;
  }
  if (/\{[^}]*,\s*\}$/.test(trimmed)) return "invalid character '}' looking for beginning of object key string";
  const badValue = /:\s*([}\],])|\[\s*([}\],])|,\s*([}\]])/.exec(trimmed);
  if (badValue) {
    return `invalid character '${badValue[1] ?? badValue[2] ?? badValue[3]}' looking for beginning of value`;
  }
  const noColon = /"\s+([^\s:,}\]])/.exec(trimmed);
  if (noColon) return `invalid character '${noColon[1]}' after object key`;
  const badArray = /\[\s*([^\s\]"[{0123456789tfn-])/.exec(trimmed);
  if (badArray) return `invalid character '${badArray[1]}' looking for beginning of value`;
  if (trimmed === '{' || trimmed === '[' || (trimmed.startsWith('"') && !trimmed.endsWith('"'))) {
    return 'unexpected EOF';
  }
  if ((trimmed[0] === '[' && !trimmed.endsWith(']')) ||
      (trimmed[0] === '{' && !trimmed.endsWith('}'))) return 'unexpected EOF';
  const trailing = /^null\s+(\S)/.exec(trimmed);
  if (trailing) return `invalid character '${trailing[1]}' looking for beginning of value`;
  const first = trimmed[0];
  if (!'"{[-0123456789tfn'.includes(first)) return `invalid character '${first}' looking for beginning of value`;
  return 'invalid JSON';
}

function decode([text]) {
  operandOf('json.unmarshal', 1, text, 'string');
  let value;
  try { value = parseJSON(text); }
  catch { throw builtinError('json.unmarshal', jsonDiagnostic(text)); }
  const problem = unsupportedExponent(value);
  if (problem) throw builtinError('json.unmarshal', problem);
  return value;
}
defineBuiltin('json.is_valid', { fn: valid });
defineBuiltin('json.unmarshal', { fn: decode });
