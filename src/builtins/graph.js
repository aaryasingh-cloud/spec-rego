// L069-graph: OPA v1.23.0 graph.reachable and graph.reachable_paths.
import { operandOf, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isSet, keyOf, setOf } from '../core/value.js';

function vertices(value) {
  return isSet(value) ? value.values() : Array.isArray(value) ? value : [];
}

function inputs(name, args) {
  const graph = operandOf(name, 1, args[0], 'object');
  const initial = args[1];
  if (!isSet(initial) && !Array.isArray(initial)) {
    throw operandTypeError(name, 2, initial, '{array, set}');
  }
  return [graph, vertices(initial)];
}

function reachable(args) {
  const [graph, initial] = inputs('graph.reachable', args);
  const queue = [...initial];
  const seen = new Set();
  const reached = [];
  for (let i = 0; i < queue.length; i += 1) {
    const node = queue[i];
    const key = keyOf(node);
    if (!graph.has(node)) continue;
    const adjacent = vertices(graph.get(node));
    for (const neighbor of adjacent) {
      if (!seen.has(keyOf(neighbor))) queue.push(neighbor);
    }
    if (!seen.has(key)) reached.push(node);
    seen.add(key);
  }
  return setOf(reached);
}

function trace(graph, node, path, known, output) {
  const edges = graph.get(node);
  if (edges === undefined) {
    output.push(arrayOf(path));
    return;
  }
  const current = [...path, node];
  const neighbors = vertices(edges);
  if (neighbors.length === 0) {
    output.push(arrayOf(current));
    return;
  }
  const nextKnown = new Set(known);
  nextKnown.add(keyOf(node));
  for (const neighbor of neighbors) {
    if (nextKnown.has(keyOf(neighbor))) {
      output.push(arrayOf(current));
    } else trace(graph, neighbor, current, nextKnown, output);
  }
}

function reachablePaths(args) {
  const [graph, roots] = inputs('graph.reachable_paths', args);
  const paths = [];
  for (const root of roots) {
    const edges = graph.get(root);
    if (edges === undefined) continue;
    const neighbors = vertices(edges);
    if (neighbors.length === 0) {
      paths.push(arrayOf([root]));
      continue;
    }
    for (const neighbor of neighbors) {
      trace(graph, neighbor, [root], new Set([keyOf(root)]), paths);
    }
  }
  return setOf(paths);
}

defineBuiltin('graph.reachable', { fn: reachable });
defineBuiltin('graph.reachable_paths', { fn: reachablePaths });
