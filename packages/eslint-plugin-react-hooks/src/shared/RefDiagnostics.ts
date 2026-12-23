/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {Rule, Scope} from 'eslint';
import type {Node} from 'estree';
import type {LintResult} from './RunReactCompiler';

function binding(scope: Scope.Scope | null, name: string) {
  while (scope != null) {
    const variable = scope.set.get(name);
    if (variable != null) {
      return variable.defs[0];
    }
    scope = scope.upper;
  }
  return null;
}

const observers = new Set([
  'IntersectionObserver',
  'MutationObserver',
  'PerformanceObserver',
  'ResizeObserver',
]);

// Oxc 0.164 treats deferred callbacks as render-time calls, but misses
// direct ref arguments to constructors. Keep the ESLint rule's existing
// behavior until the native ref validator handles these signatures.
export function refDiagnostics(
  context: Rule.RuleContext,
  result: LintResult,
): Rule.RuleListener {
  if (
    result.analyzed.size === 0 &&
    !result.diagnostics.some(diagnostic => diagnostic.category === 'Refs')
  ) {
    return {};
  }
  const source = context.sourceCode ?? context.getSourceCode();
  const scopeAt = (node: Node) =>
    source.getScope ? source.getScope(node) : context.getScope();
  const deferred = new Set<Node>();

  return {
    NewExpression(node) {
      if (node.callee.type !== 'Identifier') {
        return;
      }
      const scope = scopeAt(node);
      const name = node.callee.name;
      const constructor = binding(scope, name);
      if (observers.has(name) && !constructor) {
        const callback = node.arguments[0];
        if (
          callback &&
          (callback.type === 'Identifier' ||
            callback.type === 'ArrowFunctionExpression' ||
            callback.type === 'FunctionExpression')
        ) {
          deferred.add(callback);
        }
        return;
      }

      // A constructor supplied by a caller can inspect the ref immediately.
      const fn = scope.variableScope.block;
      if (
        constructor?.type !== 'Parameter' ||
        !fn.range ||
        !result.analyzed.has(fn.range[0])
      ) {
        return;
      }
      node.arguments.forEach(arg => {
        if (arg.type !== 'Identifier') {
          return;
        }
        const def = binding(scope, arg.name);
        if (def?.type !== 'Variable' || def.parent.kind !== 'const') {
          return;
        }
        const init = def.node.init;
        if (
          init?.type === 'CallExpression' &&
          init.callee.type === 'Identifier' &&
          init.callee.name === 'useRef'
        ) {
          context.report({
            node: arg,
            message:
              '[ReactCompilerError] Cannot access refs during render. Passing a ref to a constructor may read its value during render.',
          });
        }
      });
    },
    CallExpression(node) {
      const callee = node.callee;
      if (
        callee.type !== 'MemberExpression' ||
        callee.computed ||
        callee.property.type !== 'Identifier' ||
        callee.property.name !== 'create' ||
        callee.object.type !== 'Identifier'
      ) {
        return;
      }
      const def = binding(scopeAt(node), callee.object.name);
      const config = node.arguments[0];
      if (
        def?.type === 'ImportBinding' &&
        def.parent.source.value === 'react-native' &&
        def.node.type === 'ImportSpecifier' &&
        def.node.imported.type === 'Identifier' &&
        def.node.imported.name === 'PanResponder' &&
        config &&
        (config.type === 'ObjectExpression' || config.type === 'Identifier')
      ) {
        deferred.add(config);
      }
    },
    'Program:exit'() {
      result.diagnostics.forEach(({category, message, loc}) => {
        if (category !== 'Refs') {
          return;
        }
        const node = source.getNodeByRangeIndex(
          source.getIndexFromLoc(loc.start),
        );
        if (
          node &&
          deferred.has(node) &&
          node.range?.[1] === source.getIndexFromLoc(loc.end)
        ) {
          return;
        }
        context.report({message, loc});
      });
    },
  };
}
