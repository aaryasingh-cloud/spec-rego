// L053-object-subset: OPA v1.23.0 structural subset semantics.
import { operandError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { equal, isObject, isSet } from '../core/value.js';

function setSubset(superSet, subSet) {
  for (const value of subSet.values()) if (!superSet.has(value)) return false;
  return true;
}

function arraySubset(superArray, subArray) {
  if (subArray.length === 0) return true;
  if (subArray.length > superArray.length) return false;
  for (let start = 0; start <= superArray.length - subArray.length; start += 1) {
    let matches = true;
    for (let i = 0; i < subArray.length; i += 1) {
      if (!equal(superArray[start + i], subArray[i])) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
}

function arraySetSubset(superArray, subSet) {
  // OPA does not treat two empty values of different collection kinds as subsets.
  if (superArray.length === 0 && subSet.size === 0) return false;
  let remaining = subSet.size;
  for (const value of superArray) if (subSet.has(value)) remaining -= 1;
  return remaining <= 0;
}

function objectSubset(superObj, subObj) {
  for (const [key, value] of subObj.entries()) {
    if (!superObj.has(key)) return false;
    const superValue = superObj.get(key);
    if (equal(superValue, value)) continue;
    if (!subset(superValue, value, false)) return false;
  }
  return true;
}

function subset(superValue, subValue, root) {
  if (isObject(superValue) && isObject(subValue)) return objectSubset(superValue, subValue);
  if (isSet(superValue) && isSet(subValue)) return setSubset(superValue, subValue);
  if (Array.isArray(superValue) && Array.isArray(subValue)) return arraySubset(superValue, subValue);
  if (Array.isArray(superValue) && isSet(subValue)) return arraySetSubset(superValue, subValue);
  if (root) throw operandError('object.subset', 1, 'must be of the same type or array and set');
  return false;
}

defineBuiltin('object.subset', {
  fn: ([superValue, subValue]) => subset(superValue, subValue, true),
});
