import {json_parse, jsonc_parse} from './json_parse.js';
import type {JsonSyntaxError, ExtendedJsonSyntaxError, QuickFix} from './json_parse.js';
export type {QuickFix};

export interface JsonError {
	severity: 'error' | 'warning';
	message: string;
	line: number;
	column: number;
	endLine?: number;
	endColumn?: number;
	from: number;
	to?: number;
	suggestions?: QuickFix[];
}

/**
 * 按行分割字符串并记录每行的起止位置
 * @param str 字符串
 */
export const splitLines = (str: string): [string, number, number][] => {
	const lines: [string, number, number][] = [];
	let start = 0;
	for (const line of str.split('\n')) {
		const end = start + line.length;
		lines.push([line, start, end]);
		start = end + 1;
	}
	return lines;
};

const mt2num = (mt: RegExpExecArray | null): number | null => mt && Number(mt[1]);

const formatJsonError = (str: string, errors: ExtendedJsonSyntaxError[]): JsonError[] => {
	let lines: [string, number, number][] | undefined;
	const offsetToPosition = (offset: number): {line: number, column: number} => {
		lines ??= splitLines(str);
		const line = lines.findIndex(([,, end]) => offset <= end) + 1;
		return {
			line,
			column: offset - lines[line - 1]![1] + 1,
		};
	};
	for (const error of errors) {
		const {line, column, from, to} = error;
		if (from === null || from === undefined) {
			if (line) {
				lines ??= splitLines(str);
				error.column ??= 1;
				error.from = lines[line - 1]![1] + (error.column - 1);
			} else {
				error.from = 0;
				error.line = 1;
				error.column = 1;
			}
		} else if (!line || !column) {
			Object.assign(error, offsetToPosition(from));
		}
		if (to !== undefined) {
			({line: error.endLine, column: error.endColumn} = offsetToPosition(to));
		}
	}
	return errors as JsonError[];
};

/**
 * 使用`JSON.parse()`诊断JSON字符串中的语法错误
 * @param str JSON字符串
 * @param force 是否强制诊断
 * @throws 非语法错误的异常
 */
export const lintJSONNative = (str: string, force?: boolean): JsonError[] => {
	if (force || str.trim()) {
		try {
			JSON.parse(str);
		} catch (e) {
			if (e instanceof SyntaxError) {
				const {message} = e,
					line = mt2num(/\bline (\d+)/u.exec(message)),
					column = mt2num(/\bcolumn (\d+)/u.exec(message)),
					from = mt2num(/\bposition (\d+)/u.exec(message));
				return formatJsonError(str, [{message, line, column, from, severity: 'error'}]);
			}
			throw e;
		}
	}
	return [];
};

const lintJSONBase = (str: string, parse: (s: string) => void): JsonError[] => {
	try {
		parse(str);
	} catch (e) {
		if (e instanceof Error) {
			throw e;
		}
		const {warnings, ...error} = e as JsonSyntaxError;
		if (error.message) {
			warnings.push(error as ExtendedJsonSyntaxError);
		}
		return formatJsonError(str, warnings);
	}
	return [];
};

/**
 * 诊断JSON字符串中的语法错误
 * @param str JSON字符串
 */
export const lintJSON = (str: string): JsonError[] => {
	if (!str.trim()) {
		return [];
	}
	const errors = lintJSONBase(str, json_parse);
	return errors[errors.length - 1]?.severity === 'error' ? errors : [...errors, ...lintJSONNative(str)];
};

/**
 * 诊断JSONC字符串中的语法错误
 * @param str JSONC字符串
 */
export const lintJSONC = (str: string): JsonError[] => str.trim() ? lintJSONBase(str, jsonc_parse) : [];
