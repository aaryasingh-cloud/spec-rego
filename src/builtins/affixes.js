// L056-affixes: OPA v1.23.0 string affix predicates, including array/set inputs.
import { operandOf, operandTypeError, operandElementError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isSet, isString } from '../core/value.js';

function checkedString(name, value, index) {
  return operandOf(name, index, value, 'string');
}

function strings(name, index, value) {
  if (isString(value)) return [value];
  if (!isArray(value) && !isSet(value)) {
    throw operandTypeError(name, index, value, 'string', 'set', 'array');
  }
  const items = isSet(value) ? value.values() : value;
  for (const item of items) {
    if (!isString(item)) throw operandElementError(name, index, value, item, 'string');
  }
  return items;
}

function anyMatch(name, a, b, suffix) {
  const left = strings(name, 1, a);
  const right = strings(name, 2, b);
  for (const s of left) {
    for (const affix of right) {
      if (suffix ? s.endsWith(affix) : s.startsWith(affix)) return true;
    }
  }
  return false;
}

defineBuiltin('startswith', { fn: ([a, b]) => {
  checkedString('startswith', a, 1);
  checkedString('startswith', b, 2);
  return a.startsWith(b);
} });
defineBuiltin('endswith', { fn: ([a, b]) => {
  checkedString('endswith', a, 1);
  checkedString('endswith', b, 2);
  return a.endsWith(b);
} });
defineBuiltin('strings.any_prefix_match', {
  fn: ([a, b]) => anyMatch('strings.any_prefix_match', a, b, false),
});
defineBuiltin('strings.any_suffix_match', {
  fn: ([a, b]) => anyMatch('strings.any_suffix_match', a, b, true),
});
