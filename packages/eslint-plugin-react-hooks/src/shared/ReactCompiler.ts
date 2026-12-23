/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {Rule} from 'eslint';
import {compilerRules, type CompilerRule} from './CompilerRules';
import {refDiagnostics} from './RefDiagnostics';
import runReactCompiler from './RunReactCompiler';

function makeRule(rule: CompilerRule): Rule.RuleModule {
  return {
    meta: {
      type: 'problem',
      docs: {
        description: rule.description,
        recommended: rule.preset === 'recommended',
        url: `https://react.dev/reference/eslint-plugin-react-hooks/lints/${rule.name}`,
      },
      schema: [{type: 'object', additionalProperties: true}],
    },
    create(context) {
      const source = context.sourceCode ?? context.getSourceCode();
      const filename = context.filename ?? context.getFilename();
      const result = runReactCompiler(
        source,
        filename,
        context.options[0] ?? {},
      );
      if (rule.category === 'Refs') {
        return refDiagnostics(context, result);
      }
      result.diagnostics.forEach(diagnostic => {
        if (diagnostic.category === rule.category) {
          context.report({message: diagnostic.message, loc: diagnostic.loc});
        }
      });
      return {};
    },
  };
}

export const allRules = Object.fromEntries(
  compilerRules.map(config => [
    config.name,
    {rule: makeRule(config), ...config},
  ]),
);
