import { defineBuiltin } from '../core/registry.js';
import { typeName } from '../core/value.js';

for (const type of ['array', 'boolean', 'null', 'number', 'object', 'set', 'string']) {
  defineBuiltin('is_' + type, { fn: ([v]) => typeName(v) === type });
}
defineBuiltin('type_name', { fn: ([v]) => typeName(v) });
