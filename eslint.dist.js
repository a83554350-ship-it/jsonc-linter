import {distES10} from '@bhsd/code-standard';

export default {
	files: ['dist/*.js'],
	ignores: ['dist/cli.js'],
	...distES10,
};
