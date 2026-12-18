// L050-object-get-keys: OPA v1.23.0 object.get and object.keys.
import { toBigInt } from '../core/number.js';
import { operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isNumber, isObject, isSet, setOf } from '../core/value.js';

function step(value, key) {
  if (isObject(value)) return value.get(key);
  if (Array.isArray(value) && isNumber(key)) {
    const index = toBigInt(key);
    return index !== null && index >= 0n && index < BigInt(value.length) ? value[Number(index)] : undefined;
  }
  if (isSet(value)) return value.has(key) ? key : undefined;
  return undefined;
}

function objectGet([obj, keyOrPath, fallback]) {
  operandOf('object.get', 1, obj, 'object');
  if (!Array.isArray(keyOrPath)) return obj.has(keyOrPath) ? obj.get(keyOrPath) : fallback;
  let current = obj;
  for (const key of keyOrPath) {
    current = step(current, key);
    if (current === undefined) return fallback;
  }
  return current;
}

function objectKeys([obj]) {
  operandOf('object.keys', 1, obj, 'object');
  return setOf(obj.keys());
}

defineBuiltin('object.get', { fn: objectGet });
defineBuiltin('object.keys', { fn: objectKeys });
