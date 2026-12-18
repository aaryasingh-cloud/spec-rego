// L068: depth-first walk, including the root, object entries, array indices, and set elements.
import { defineBuiltin } from '../core/registry.js';
import { num } from '../core/number.js';
import { arrayOf, isArray, isObject, isSet } from '../core/value.js';

function* walk([root]) {
  const pending = [[[], root]];
  while (pending.length > 0) {
    const [path, value] = pending.pop();
    yield arrayOf([arrayOf(path), value]);
    let children = [];
    if (isArray(value)) children = value.map((item, index) => [num(index), item]);
    else if (isObject(value)) children = value.entries();
    else if (isSet(value)) children = value.values().map((item) => [item, item]);
    for (let i = children.length - 1; i >= 0; i -= 1) {
      const [key, item] = children[i];
      pending.push([[...path, key], item]);
    }
  }
}

defineBuiltin('walk', { relation: walk });
