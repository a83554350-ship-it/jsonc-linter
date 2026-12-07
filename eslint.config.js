import config, {browser, browserES10, reDoS, getOxlintConfig} from '@bhsd/code-standard';

const oxlintConfig = getOxlintConfig([
	...config,
	...reDoS,
	browser,
	{
		ignores: ['test/**/*.json'],
	},
	{
		files: ['src/*.ts'],
		ignores: ['src/cli.ts'],
		rules: {
			...browserES10.rules,
			camelcase: [
				2,
				{
					allow: [
						'json_parse',
						'jsonc_parse',
					],
				},
			],
			'unicorn/prefer-string-replace-all': 0,
		},
	},
	{
		files: ['src/json_parse.ts'],
		rules: {
			'no-unmodified-loop-condition': 0,
			'@typescript-eslint/no-unnecessary-condition': 0,
			'@typescript-eslint/only-throw-error': 0,
		},
	},
]);

export default oxlintConfig;
