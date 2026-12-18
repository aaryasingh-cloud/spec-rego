// Object comprehensions have runtime-generated keys. The builtin, not the
// static declaration, checks those keys. Rerun the type stage with only those
// keys known-string, leaving every surrounding expression and type unchanged.
import { walk } from '../../core/ast-walk.js';
import { onStageError, onReviewError, afterStages } from '../../core/compile.js';
import { CODES, regoError } from '../../core/errors.js';
import { stageOf } from '../../core/registry.js';

function dynamicObjectKeys(program) {
  const saved = [];
  const visit = (node) => {
    if (node.kind !== 'Call' || node.target?.name !== 'strings.replace_n') return;
    const first = node.args[0];
    if (first?.kind === 'ObjectCompr') {
      saved.push({ node: first, key: first.key, property: 'key' });
      return;
    }
    if (first?.kind !== 'ObjectTerm') return;
    const fixedBad = first.entries.some(([key, value]) =>
      (key.kind === 'Scalar' && typeof key.value !== 'string') ||
      (value.kind === 'Scalar' && typeof value.value !== 'string') ||
      key.kind === 'SetTerm' || key.kind === 'ArrayTerm' || key.kind === 'ObjectTerm');
    if (fixedBad) return;
    for (const [key] of first.entries) {
      if (key.kind === 'Call' || key.kind === 'Ref' || key.kind === 'Var') {
        saved.push({ node: key, kind: key.kind, original: { ...key }, property: null });
      }
    }
  };
  const roots = [...program.query];
  for (const mod of program.modules) roots.push(...mod.rules);
  walk(roots, visit);
  return saved;
}

// A temporary type-only call keeps the original key expression in the
// checker traversal, so an invalid nested call is not accidentally concealed.
function stringKeyType(key) {
  return { kind: 'Call', text: key.text, fn: { kind: 'Ref', head: { kind: 'Var', name: 'type_name', text: 'type_name' }, path: [] },
    args: [key], target: { kind: 'builtin', name: 'type_name' }, infix: null };
}

function reviewKeyTypes(error, program) {
  if (error?.code !== CODES.type || !error.errors?.every((e) => e.code === CODES.type)) return false;
  if (!error.errors?.some((e) => e.message === 'strings.replace_n: invalid argument(s)')) return false;
  const keys = dynamicObjectKeys(program);
  if (keys.length === 0) return false;
  for (const item of keys) {
    if (item.property === 'key') item.node.key = stringKeyType(item.key);
    else {
      const wrapped = stringKeyType(item.original);
      for (const field of Object.keys(item.node)) delete item.node[field];
      Object.assign(item.node, wrapped);
    }
  }
  try {
    stageOf('types')(program);
    return true;
  } finally {
    for (const item of keys) {
      if (item.property === 'key') item.node.key = item.key;
      else {
        for (const field of Object.keys(item.node)) delete item.node[field];
        Object.assign(item.node, item.original);
      }
    }
  }
}

onStageError((name, error, program) => name === 'types' && reviewKeyTypes(error, program));
onReviewError((name, error, program) => name === 'modules' && reviewKeyTypes(error, program));

// The settled type checker can incorrectly accept an object literal containing
// a statically invalid set/array/object key when another entry has a dynamic key.
// Preserve the documented declaration error for the statically impossible key.
afterStages((program) => {
  const roots = [...program.query];
  for (const mod of program.modules) roots.push(...mod.rules);
  walk(roots, (node) => {
    if (node.kind !== 'Call' || node.target?.name !== 'strings.replace_n') return;
    const first = node.args[0];
    if (first?.kind !== 'ObjectTerm') return;
    const hasDynamicKey = first.entries.some(([key]) =>
      key.kind === 'Ref' || key.kind === 'Var' || key.kind === 'Call');
    const hasInvalidStaticKey = first.entries.some(([key]) =>
      key.kind === 'SetTerm' || key.kind === 'ArrayTerm' || key.kind === 'ObjectTerm');
    if (hasDynamicKey && hasInvalidStaticKey) {
      throw regoError(CODES.type, 'strings.replace_n: invalid argument(s)');
    }
  });
});
