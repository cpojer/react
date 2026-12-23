/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The native binding identifies diagnostics by category. Keep ESLint's public
// names, descriptions and preset membership independent of the compiler.
export type CompilerRule = {
  category: string;
  name: string;
  description: string;
  preset: 'recommended' | 'recommended-latest' | 'off';
  severity: 'error' | 'warn' | 'off';
};

export const compilerRules: Array<CompilerRule> = [
  {
    category: 'Hooks',
    severity: 'error',
    name: 'hooks',
    description: 'Validates the rules of hooks',
    preset: 'off',
  },
  {
    category: 'CapitalizedCalls',
    severity: 'error',
    name: 'capitalized-calls',
    description:
      'Validates against calling capitalized functions/methods instead of using JSX',
    preset: 'off',
  },
  {
    category: 'StaticComponents',
    severity: 'error',
    name: 'static-components',
    description:
      'Validates that components are static, not recreated every render. Components that are recreated dynamically can reset state and trigger excessive re-rendering',
    preset: 'recommended',
  },
  {
    category: 'UseMemo',
    severity: 'error',
    name: 'use-memo',
    description:
      'Validates usage of the useMemo() hook against common mistakes. See [`useMemo()` docs](https://react.dev/reference/react/useMemo) for more information.',
    preset: 'recommended',
  },
  {
    category: 'VoidUseMemo',
    severity: 'error',
    name: 'void-use-memo',
    description:
      'Validates that useMemos always return a value and that the result of the useMemo is used by the component/hook. See [`useMemo()` docs](https://react.dev/reference/react/useMemo) for more information.',
    preset: 'recommended-latest',
  },
  {
    category: 'PreserveManualMemo',
    severity: 'error',
    name: 'preserve-manual-memoization',
    description:
      'Validates that existing manual memoized is preserved by the compiler. React Compiler will only compile components and hooks if its inference [matches or exceeds the existing manual memoization](https://react.dev/learn/react-compiler/introduction#what-should-i-do-about-usememo-usecallback-and-reactmemo)',
    preset: 'recommended',
  },
  {
    category: 'MemoDependencies',
    severity: 'error',
    name: 'memo-dependencies',
    description:
      'Validates that useMemo() and useCallback() specify comprehensive dependencies without extraneous values. See [`useMemo()` docs](https://react.dev/reference/react/useMemo) for more information.',
    preset: 'off',
  },
  {
    category: 'IncompatibleLibrary',
    severity: 'warn',
    name: 'incompatible-library',
    description:
      'Validates against usage of libraries which are incompatible with memoization (manual or automatic)',
    preset: 'recommended',
  },
  {
    category: 'Immutability',
    severity: 'error',
    name: 'immutability',
    description:
      'Validates against mutating props, state, and other values that [are immutable](https://react.dev/reference/rules/components-and-hooks-must-be-pure#props-and-state-are-immutable)',
    preset: 'recommended',
  },
  {
    category: 'Globals',
    severity: 'error',
    name: 'globals',
    description:
      'Validates against assignment/mutation of globals during render, part of ensuring that [side effects must render outside of render](https://react.dev/reference/rules/components-and-hooks-must-be-pure#side-effects-must-run-outside-of-render)',
    preset: 'recommended',
  },
  {
    category: 'Refs',
    severity: 'error',
    name: 'refs',
    description:
      'Validates correct usage of refs, not reading/writing during render. See the "pitfalls" section in [`useRef()` usage](https://react.dev/reference/react/useRef#usage)',
    preset: 'recommended',
  },
  {
    category: 'EffectDependencies',
    severity: 'error',
    name: 'memoized-effect-dependencies',
    description: 'Validates that effect dependencies are memoized',
    preset: 'off',
  },
  {
    category: 'EffectExhaustiveDependencies',
    severity: 'error',
    name: 'exhaustive-effect-dependencies',
    description:
      'Validates that effect dependencies are exhaustive and without extraneous values',
    preset: 'off',
  },
  {
    category: 'EffectSetState',
    severity: 'error',
    name: 'set-state-in-effect',
    description:
      'Validates against calling setState synchronously in an effect. This can indicate non-local derived data, a derived event pattern, or improper external data synchronization.',
    preset: 'recommended',
  },
  {
    category: 'EffectDerivationsOfState',
    severity: 'error',
    name: 'no-deriving-state-in-effects',
    description: 'Validates against deriving values from state in an effect',
    preset: 'off',
  },
  {
    category: 'ErrorBoundaries',
    severity: 'error',
    name: 'error-boundaries',
    description:
      'Validates usage of error boundaries instead of try/catch for errors in child components',
    preset: 'recommended',
  },
  {
    category: 'Purity',
    severity: 'error',
    name: 'purity',
    description:
      'Validates that [components/hooks are pure](https://react.dev/reference/rules/components-and-hooks-must-be-pure) by checking that they do not call known-impure functions',
    preset: 'recommended',
  },
  {
    category: 'RenderSetState',
    severity: 'error',
    name: 'set-state-in-render',
    description:
      'Validates against setting state during render, which can trigger additional renders and potential infinite render loops',
    preset: 'recommended',
  },
  {
    category: 'Invariant',
    severity: 'error',
    name: 'invariant',
    description: 'Internal invariants',
    preset: 'off',
  },
  {
    category: 'Todo',
    severity: 'off',
    name: 'todo',
    description: 'Unimplemented features',
    preset: 'off',
  },
  {
    category: 'Syntax',
    severity: 'error',
    name: 'syntax',
    description: 'Validates against invalid syntax',
    preset: 'off',
  },
  {
    category: 'UnsupportedSyntax',
    severity: 'warn',
    name: 'unsupported-syntax',
    description:
      'Validates against syntax that we do not plan to support in React Compiler',
    preset: 'recommended',
  },
  {
    category: 'Config',
    severity: 'error',
    name: 'config',
    description: 'Validates the compiler configuration options',
    preset: 'recommended',
  },
  {
    category: 'Gating',
    severity: 'error',
    name: 'gating',
    description:
      'Validates configuration of [gating mode](https://react.dev/reference/react-compiler/gating)',
    preset: 'recommended',
  },
  {
    category: 'Suppression',
    severity: 'error',
    name: 'rule-suppression',
    description: 'Validates against suppression of other rules',
    preset: 'off',
  },
  {
    category: 'FBT',
    severity: 'error',
    name: 'fbt',
    description: 'Validates usage of fbt',
    preset: 'off',
  },
];
