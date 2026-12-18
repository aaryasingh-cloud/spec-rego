// L057-trim: Go strings.Trim family and Unicode White_Space semantics.
import { operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';

function check(name, values) {
  for (let i = 0; i < values.length; i += 1) operandOf(name, i + 1, values[i], 'string');
}

function trimSet(text, cutset, left, right) {
  if (cutset.length === 0) return text;
  const allowed = new Set([...cutset]);
  const runes = [...text];
  let start = 0;
  let end = runes.length;
  if (left) while (start < end && allowed.has(runes[start])) start += 1;
  if (right) while (end > start && allowed.has(runes[end - 1])) end -= 1;
  return runes.slice(start, end).join('');
}

function trimSpace(text) {
  const runes = [...text];
  let start = 0;
  let end = runes.length;
  const space = (ch) => /\p{White_Space}/u.test(ch);
  while (start < end && space(runes[start])) start += 1;
  while (end > start && space(runes[end - 1])) end -= 1;
  return runes.slice(start, end).join('');
}

function builtin(name, fn) {
  defineBuiltin(name, { fn: (values) => {
    check(name, values);
    return fn(...values);
  } });
}

builtin('trim', (s, cut) => trimSet(s, cut, true, true));
builtin('trim_left', (s, cut) => trimSet(s, cut, true, false));
builtin('trim_right', (s, cut) => trimSet(s, cut, false, true));
builtin('trim_prefix', (s, pre) => s.startsWith(pre) ? s.slice(pre.length) : s);
builtin('trim_suffix', (s, suf) => s.endsWith(suf) ? s.slice(0, s.length - suf.length) : s);
builtin('trim_space', (s) => trimSpace(s));
