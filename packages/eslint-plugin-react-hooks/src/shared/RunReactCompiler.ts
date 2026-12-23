/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
/* eslint-disable no-for-of-loops/no-for-of-loops */

import type {SourceCode} from 'eslint';
import type * as ESTree from 'estree';
import type {ReactCompilerOptions} from 'oxc-transform-react';
import {isDeepStrictEqual} from 'util';
import {
  eprh_enableUseKeyedStateCompilerLint,
  eprh_enableVerboseNoSetStateInEffectCompilerLint,
  eprh_enableExhaustiveEffectDependenciesCompilerLint,
} from 'shared/ReactFeatureFlags';

// Pattern for component names: starts with uppercase letter
const COMPONENT_NAME_PATTERN = /^[A-Z]/;
// Pattern for hook names: starts with 'use' followed by uppercase letter or digit
const HOOK_NAME_PATTERN = /^use[A-Z0-9]/;

/**
 * Quick heuristic using ESLint's already-parsed AST to detect if the file
 * may contain React components or hooks based on function naming patterns.
 * Only checks top-level declarations since components/hooks are declared at module scope.
 * Returns true if compilation should proceed, false to skip.
 */
function mayContainReactCode(sourceCode: SourceCode): boolean {
  const ast = sourceCode.ast;

  // Only check top-level statements - components/hooks are declared at module scope
  for (const node of ast.body) {
    if (checkTopLevelNode(node)) {
      return true;
    }
  }

  return false;
}

function checkTopLevelNode(node: ESTree.Node): boolean {
  // Handle: export function MyComponent() {} or export const useHook = () => {}
  if (node.type === 'ExportNamedDeclaration') {
    const decl = (node as ESTree.ExportNamedDeclaration).declaration;
    if (decl != null) {
      return checkTopLevelNode(decl);
    }
    return false;
  }

  // Handle: export default function MyComponent() {} or export default () => {}
  if (node.type === 'ExportDefaultDeclaration') {
    const decl = (node as ESTree.ExportDefaultDeclaration).declaration;
    // Anonymous default function export - compile conservatively
    if (
      decl.type === 'FunctionExpression' ||
      decl.type === 'ArrowFunctionExpression' ||
      (decl.type === 'FunctionDeclaration' &&
        (decl as ESTree.FunctionDeclaration).id == null)
    ) {
      return true;
    }
    return checkTopLevelNode(decl as ESTree.Node);
  }

  // Handle: function MyComponent() {}
  if (node.type === 'FunctionDeclaration') {
    const id = (node as ESTree.FunctionDeclaration).id;
    if (id != null) {
      const name = id.name;
      if (COMPONENT_NAME_PATTERN.test(name) || HOOK_NAME_PATTERN.test(name)) {
        return true;
      }
    }
  }

  // Handle: const MyComponent = () => {} or const useHook = function() {}
  if (node.type === 'VariableDeclaration') {
    for (const decl of (node as ESTree.VariableDeclaration).declarations) {
      if (decl.id.type === 'Identifier') {
        const init = decl.init;
        if (
          init != null &&
          (init.type === 'ArrowFunctionExpression' ||
            init.type === 'FunctionExpression')
        ) {
          const name = decl.id.name;
          if (
            COMPONENT_NAME_PATTERN.test(name) ||
            HOOK_NAME_PATTERN.test(name)
          ) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

const DEFAULT_ENVIRONMENT = {
  validateRefAccessDuringRender: true,
  validateNoSetStateInRender: true,
  validateNoSetStateInEffects: true,
  validateNoJsxInTryStatements: true,
  validateNoImpureFunctionsInRender: true,
  validateStaticComponents: true,
  validateNoFreezingKnownMutableFunctions: true,
  validateNoVoidUseMemo: true,
  validateNoCapitalizedCalls: [],
  validateHooksUsage: true,
  validateNoDerivedComputationsInEffects: true,
  enableUseKeyedState: eprh_enableUseKeyedStateCompilerLint,
  enableVerboseNoSetStateInEffect:
    eprh_enableVerboseNoSetStateInEffectCompilerLint,
  validateExhaustiveEffectDependencies:
    eprh_enableExhaustiveEffectDependenciesCompilerLint,
};

type Diagnostic = {
  category: string;
  loc: ESTree.SourceLocation;
  message: string;
};

export type LintResult = {
  diagnostics: Array<Diagnostic>;
  analyzed: Set<number>;
};

type Options = ReactCompilerOptions & {
  environment?: {validateNoJSXInTryStatements?: boolean};
};

function lint(
  source: SourceCode,
  filename: string,
  options: Options,
): LintResult {
  const diagnostics: Array<Diagnostic> = [];
  const analyzed = new Set<number>();
  if (!mayContainReactCode(source)) {
    return {diagnostics, analyzed};
  }

  // Load the native binding only when a compiler rule needs it.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const oxc: typeof import('oxc-transform-react') = require('oxc-transform-react');
  const {validateNoJSXInTryStatements, ...environment} =
    options.environment ?? {};
  const {errors, compilationOutcomes} = oxc.transformSync(
    filename,
    source.text,
    {
      lang: /\.tsx$/i.test(filename)
        ? 'tsx'
        : /\.[cm]?ts$/i.test(filename)
          ? 'ts'
          : 'jsx',
      sourceType: 'unambiguous',
      jsx: 'preserve',
      reactCompiler: {
        panicThreshold: 'none',
        flowSuppressions: false,
        ...options,
        environment: {
          ...DEFAULT_ENVIRONMENT,
          validateNoJsxInTryStatements:
            validateNoJSXInTryStatements ??
            DEFAULT_ENVIRONMENT.validateNoJsxInTryStatements,
          ...environment,
        },
        outputMode: 'lint',
        reportDiagnostics: true,
        reportCompilationOutcomes: true,
      },
    },
  );

  if (environment.validateRefAccessDuringRender !== false) {
    compilationOutcomes?.forEach(outcome => {
      if (outcome.kind === 'analyzed') {
        analyzed.add(outcome.start);
      }
    });
  }
  if (errors.length === 0) {
    return {diagnostics, analyzed};
  }

  // Oxc labels use UTF-8 bytes. ESLint indexes JS strings in UTF-16.
  const bytes =
    Buffer.byteLength(source.text) === source.text.length
      ? null
      : Buffer.from(source.text);
  const location = (offset: number) =>
    source.getLocFromIndex(
      bytes === null ? offset : bytes.toString('utf8', 0, offset).length,
    );
  for (const error of errors) {
    const category = error.code?.name;
    const label = error.labels[0];
    // ESLint's configured parser owns syntax errors, including unsupported Flow.
    if (error.code?.scope !== 'react-compiler' || !category || !label) {
      continue;
    }
    const message = '[ReactCompilerError] ' + error.message;
    diagnostics.push({
      category,
      loc: {start: location(label.start), end: location(label.end)},
      message: error.helpMessage
        ? message + '\n\n' + error.helpMessage
        : message,
    });
  }
  return {diagnostics, analyzed};
}

// All rules for one lint pass share the same SourceCode. Release the results
// when ESLint releases that file, including after a fix changes the source.
type Entry = {filename: string; options: Options; result: LintResult};
const cache = new WeakMap<SourceCode, Array<Entry>>();

export default function runReactCompiler(
  source: SourceCode,
  filename: string,
  options: Options,
): LintResult {
  let entries = cache.get(source);
  if (entries == null) {
    entries = [];
    cache.set(source, entries);
  }
  const cached = entries.find(
    entry =>
      entry.filename === filename && isDeepStrictEqual(entry.options, options),
  );
  if (cached != null) {
    return cached.result;
  }
  const result = lint(source, filename, options);
  entries.push({filename, options, result});
  return result;
}
