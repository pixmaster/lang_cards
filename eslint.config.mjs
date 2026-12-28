import js from '@eslint/js';
import globals from 'globals';
import preactConfig from 'eslint-config-preact';
import eslintPluginJsonc from 'eslint-plugin-jsonc';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
	...preactConfig,
	...eslintPluginJsonc.configs['recommended-with-json'],
	globalIgnores(['dist', 'dist-check', 'release', 'site']),
	{
		files: ['**/*.json'],
		rules: {
			'jsonc/indent': ['error', 2]
		}
	},
	{
		files: ['**/*.{js,mjs,cjs,jsx}'],
		plugins: { js, preactConfig },
		extends: [js.configs.recommended],
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: { ecmaFeatures: { jsx: true } }
		},
		rules: {
			'no-case-declarations': 0,
			'indent': ['error', 'tab'],
			'react/jsx-indent': ['error', 'tab'],
			'react-hooks/exhaustive-deps': 0,
			'arrow-body-style': [2, 'as-needed'],
			'arrow-parens': [2, 'as-needed', { 'requireForBlockBody': true }],
			'arrow-spacing': [2, { 'before': true, 'after': true }],
			'block-scoped-var': 2,
			'brace-style': [2, '1tbs'],
			'comma-dangle': [2, 'never'],
			'comma-spacing': [2, { 'before': false, 'after': true }],
			'comma-style': [2, 'last'],
			'computed-property-spacing': [2, 'never'],
			'consistent-return': 0,
			'constructor-super': 2,
			'curly': [2, 'all'],
			'eol-last': 2,
			'func-style': 0,
			'guard-for-in': 2,
			'no-duplicate-imports': 1,
			'keyword-spacing': 2,
			'no-class-assign': 2,
			'no-confusing-arrow': [2, { 'allowParens': true }],
			'no-console': 1,
			'no-const-assign': 2,
			'no-dupe-keys': 2,
			'no-else-return': 2,
			'no-extra-semi': 2,
			'no-fallthrough': 0,
			'no-floating-decimal': 2,
			'no-irregular-whitespace': 2,
			'no-mixed-requires': 2,
			'no-mixed-spaces-and-tabs': 2,
			'no-multiple-empty-lines': [2, { 'max': 1 }],
			'no-multi-spaces': 2,
			'no-param-reassign': 2,
			'no-spaced-func': 2,
			'no-this-before-super': 2,
			'no-trailing-spaces': 2,
			'no-undef': 2,
			'no-underscore-dangle': 0,
			'no-unexpected-multiline': 2,
			'no-unused-expressions': [2, { 'allowShortCircuit': true, 'allowTernary': true }],
			'no-unused-vars': [2, { 'vars': 'all', 'args': 'after-used', 'argsIgnorePattern': '^_', 'caughtErrors': 'none' }],
			'no-unreachable': 2,
			'no-useless-computed-key': 2,
			'no-useless-concat': 2,
			'no-useless-constructor': 2,
			'no-useless-rename': [2, { 'ignoreDestructuring': false, 'ignoreImport': false, 'ignoreExport': false }],
			'one-var': [2, 'never'],
			'object-curly-spacing': [2, 'always', { 'objectsInObjects': true, 'arraysInObjects': true }],
			'object-shorthand': [2, 'always', { 'ignoreConstructors': false, 'avoidQuotes': true }],
			'operator-linebreak': [2, 'after'],
			'padding-line-between-statements': [
				2,
				{ 'blankLine': 'always', 'prev': '*', 'next': 'return' }, { 'blankLine': 'always', 'prev': ['const', 'let', 'var'], 'next': '*' },
				{ 'blankLine': 'any', 'prev': ['const', 'let', 'var'], 'next': ['const', 'let', 'var'] }
			],
			'prefer-arrow-callback': 2,
			'prefer-const': 2,
			'prefer-destructuring': [0, { 'array': true, 'object': true }, { 'enforceForRenamedProperties': false }],
			'prefer-rest-params': 2,
			'prefer-spread': 2,
			'prefer-template': 2,
			'quotes': [2, 'single', { 'avoidEscape': true, 'allowTemplateLiterals': true }],
			'radix': 2,
			'semi': [2, 'always'],
			'semi-spacing': [2, { 'before': false, 'after': true }],
			'space-before-blocks': 2,
			'space-before-function-paren': [2, { 'anonymous': 'always', 'named': 'never' }],
			'spaced-comment': [2, 'always', { 'exceptions': ['-'] }],
			'space-in-parens': [2, 'never'],
			'strict': 0,
			'vars-on-top': 2,
			'wrap-iife': [2, 'inside'],
			'max-len': ['error', {
				'code': 150,
				'tabWidth': 1,
				'ignoreComments': true,
				'ignoreUrls': true,
				'ignoreStrings': true,
				'ignoreTemplateLiterals': true
			}]
		}
	}
]);
