/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

'use strict';

const oxc = require('oxc-transform-react');
const transformSync = jest.spyOn(oxc, 'transformSync');
const {allRules} = require('../src/shared/ReactCompiler');
const {Linter} = require('eslint-v8');

function lint(code, {parser, filename = 'Example.jsx', rules} = {}) {
  const linter = new Linter();
  if (parser) {
    linter.defineParser('test-parser', parser);
  }
  ['purity', 'immutability', 'refs'].forEach(name => {
    linter.defineRule(name, allRules[name].rule);
  });
  return linter.verify(
    code,
    {
      ...(parser ? {parser: 'test-parser'} : {}),
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: {jsx: true},
      },
      rules: rules || {purity: 'error', immutability: 'error', refs: 'warn'},
    },
    filename
  );
}

it('reports the original range after non-ASCII text', () => {
  const source =
    '/* 💛 café */ function Example() {return <b>{Date.now()}</b>}';
  const messages = lint(source);
  expect(messages).toHaveLength(1);
  expect(messages[0]).toMatchObject({
    ruleId: 'purity',
    column: source.indexOf('Date.now()') + 1,
    endColumn: source.indexOf('Date.now()') + 11,
  });
});

it('runs Oxc once across enabled rules and invalidates on a new lint pass', () => {
  const code = 'function Example(props) {props.x = 1; return <b>{props.x}</b>}';
  transformSync.mockClear();
  expect(lint(code)[0].ruleId).toBe('immutability');
  expect(transformSync).toHaveBeenCalledTimes(1);
  expect(lint(code.replace('props.x = 1;', ''))).toEqual([]);
  expect(transformSync).toHaveBeenCalledTimes(2);
});

it('reports refs at the configured severity and honors ESLint suppressions', () => {
  const source =
    'function Example(){const ref = useRef();return <b>{ref.current}</b>}';
  expect(lint(source)[0]).toMatchObject({ruleId: 'refs', severity: 1});
  expect(lint('// eslint-disable-next-line refs\n' + source)).toEqual([]);
});

it('passes TSX through the native lint API', () => {
  const code =
    'function Example(p: {n: number}) {return <b>{Date.now() + p.n}</b>}';
  const messages = lint(code, {
    filename: 'Example.tsx',
    parser: require('@typescript-eslint/parser-v5'),
  });
  expect(messages[0].ruleId).toBe('purity');
  expect(transformSync).toHaveBeenLastCalledWith(
    'Example.tsx',
    code,
    expect.objectContaining({
      lang: 'tsx',
      reactCompiler: expect.objectContaining({
        outputMode: 'lint',
        reportDiagnostics: true,
      }),
    })
  );
});

it('passes custom compiler options to the native backend', () => {
  transformSync.mockClear();
  const code = 'function Example() {return <b>{Date.now()}</b>}';
  const messages = lint(code, {
    rules: {
      purity: [
        'error',
        {environment: {validateNoImpureFunctionsInRender: false}},
      ],
    },
  });
  expect(messages).toEqual([]);
  expect(transformSync).toHaveBeenCalledTimes(1);
  expect(
    transformSync.mock.calls[0][2].reactCompiler.environment
      .validateNoImpureFunctionsInRender
  ).toBe(false);
});

it('keeps distinct compiler options separate for the same file', () => {
  const code = 'function Example() {return <b>{Date.now()}</b>}';
  transformSync.mockClear();
  const messages = lint(code, {
    rules: {
      refs: [
        'error',
        {environment: {validateNoImpureFunctionsInRender: false}},
      ],
      purity: 'error',
    },
  });
  expect(messages[0].ruleId).toBe('purity');
  expect(transformSync).toHaveBeenCalledTimes(2);
});

it('does not exempt a shadowed observer constructor', () => {
  const code =
    'function useExample(IntersectionObserver) { const ref = useRef(null); return new IntersectionObserver(() => ref.current); }';
  expect(lint(code)[0].ruleId).toBe('refs');
});

it('continues to report immediate reads in deferred callback arguments', () => {
  const code =
    'function useExample() { const ref = useRef(null); return new IntersectionObserver(ref.current); }';
  expect(lint(code)[0].ruleId).toBe('refs');
});
