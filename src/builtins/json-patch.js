// L064-json-patch: immutable RFC 6902 operations and JSON pointer escaping.
import { operandOf, builtinError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { equal, isObject, typeName } from '../core/value.js';
import { textOf } from '../core/text.js';
import { edit, findAt, pathOf } from './json-patch/engine.js';

function need(obj, name) {
  if (!obj.has(name)) throw new Error(`missing required attribute '${name}'`);
  return obj.get(name);
}

function apply(value, action) {
  if (!isObject(action)) throw new Error('must be an array of JSON-Patch objects, but at least one element is not an object');
  const path = pathOf(need(action, 'path'));
  const op = need(action, 'op');
  if (typeof op !== 'string') throw new Error(`attribute 'op' must be a string but found: ${typeName(op)}`);
  if (op === 'add') return edit(value, path, 'add', need(action, 'value'));
  if (op === 'remove') return edit(value, path, 'remove');
  if (op === 'replace') {
    need(action, 'value');
    findAt(value, path);
    return edit(value, path, 'replace', action.get('value'));
  }
  if (op === 'copy' || op === 'move') {
    const from = pathOf(need(action, 'from'));
    const child = findAt(value, from);
    const updated = op === 'move' ? edit(value, from, 'remove') : value;
    return edit(updated, path, 'add', child);
  }
  if (op === 'test') {
    const child = findAt(value, path);
    if (!equal(child, need(action, 'value'))) throw new Error(`value from EditTree != patch value.\n\nExpected: ${textOf(action.get('value'))}\n\nFound: ${textOf(child)}`);
    return value;
  }
  throw new Error(`unrecognized op: '${op}'`);
}

function patch([source, operations]) {
  operandOf('json.patch', 2, operations, 'array');
  let result = source;
  try {
    for (const action of operations) result = apply(result, action);
    return result;
  } catch (err) {
    throw builtinError('json.patch', err.message);
  }
}

defineBuiltin('json.patch', { fn: patch });
defineBuiltin('json.pointer_escape', {
  fn: ([text]) => {
    operandOf('json.pointer_escape', 1, text, 'string');
    return text.replace(/~/g, '~0').replace(/\//g, '~1');
  },
});
