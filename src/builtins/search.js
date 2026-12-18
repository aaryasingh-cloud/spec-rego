import { defineBuiltin } from '../core/registry.js';
import { operandOf, builtinError } from '../core/operands.js';
import { num } from '../core/number.js';
import { arrayOf } from '../core/value.js';

function strings(name, [a, b]) {
  return [operandOf(name, 1, a, 'string'), operandOf(name, 2, b, 'string')];
}
function indices(name, args, first) {
  const [a, b] = strings(name, args);
  if (b === '') throw builtinError(name, 'empty search character');
  const out = [];
  let offset = 0;
  for (;;) {
    const i = a.indexOf(b, offset);
    if (i < 0) break;
    out.push(num([...a.slice(0, i)].length));
    if (first) break;
    offset = i + 1;
  }
  return first ? out[0] ?? num(-1) : arrayOf(out);
}
function count(args) {
  const [a, b] = strings('strings.count', args);
  if (b === '') return num([...a].length + 1);
  let total = 0;
  let offset = 0;
  for (;;) {
    const i = a.indexOf(b, offset);
    if (i < 0) return num(total);
    total += 1;
    offset = i + b.length;
  }
}
defineBuiltin('contains', { fn: (args) => { const [a, b] = strings('contains', args); return a.includes(b); } });
defineBuiltin('indexof', { fn: (args) => indices('indexof', args, true) });
defineBuiltin('indexof_n', { fn: (args) => indices('indexof_n', args, false) });
defineBuiltin('strings.count', { fn: count });
