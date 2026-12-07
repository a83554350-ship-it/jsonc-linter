import { json_parse, jsonc_parse } from './json_parse.js';
/**
 * 按行分割字符串并记录每行的起止位置
 * @param str 字符串
 */
export const splitLines = (str) => {
    const lines = [];
    let start = 0;
    for (const line of str.split('\n')) {
        const end = start + line.length;
        lines.push([line, start, end]);
        start = end + 1;
    }
    return lines;
};
const mt2num = (mt) => mt && Number(mt[1]);
const formatJsonError = (str, errors) => {
    var _a;
    let lines;
    const offsetToPosition = (offset) => {
        lines !== null && lines !== void 0 ? lines : (lines = splitLines(str));
        const line = lines.findIndex(([, , end]) => offset <= end) + 1;
        return {
            line,
            column: offset - lines[line - 1][1] + 1,
        };
    };
    for (const error of errors) {
        const { line, column, from, to } = error;
        if (from === null || from === undefined) {
            if (line) {
                lines !== null && lines !== void 0 ? lines : (lines = splitLines(str));
                (_a = error.column) !== null && _a !== void 0 ? _a : (error.column = 1);
                error.from = lines[line - 1][1] + (error.column - 1);
            }
            else {
                error.from = 0;
                error.line = 1;
                error.column = 1;
            }
        }
        else if (!line || !column) {
            Object.assign(error, offsetToPosition(from));
        }
        if (to !== undefined) {
            ({ line: error.endLine, column: error.endColumn } = offsetToPosition(to));
        }
    }
    return errors;
};
/**
 * 使用`JSON.parse()`诊断JSON字符串中的语法错误
 * @param str JSON字符串
 * @param force 是否强制诊断
 * @throws 非语法错误的异常
 */
export const lintJSONNative = (str, force) => {
    if (force || str.trim()) {
        try {
            JSON.parse(str);
        }
        catch (e) {
            if (e instanceof SyntaxError) {
                const { message } = e, line = mt2num(/\bline (\d+)/u.exec(message)), column = mt2num(/\bcolumn (\d+)/u.exec(message)), from = mt2num(/\bposition (\d+)/u.exec(message));
                return formatJsonError(str, [{ message, line, column, from, severity: 'error' }]);
            }
            throw e;
        }
    }
    return [];
};
const lintJSONBase = (str, parse) => {
    try {
        parse(str);
    }
    catch (e) {
        if (e instanceof Error) {
            throw e;
        }
        const { warnings, ...error } = e;
        if (error.message) {
            warnings.push(error);
        }
        return formatJsonError(str, warnings);
    }
    return [];
};
/**
 * 诊断JSON字符串中的语法错误
 * @param str JSON字符串
 */
export const lintJSON = (str) => {
    var _a;
    if (!str.trim()) {
        return [];
    }
    const errors = lintJSONBase(str, json_parse);
    return ((_a = errors[errors.length - 1]) === null || _a === void 0 ? void 0 : _a.severity) === 'error' ? errors : [...errors, ...lintJSONNative(str)];
};
/**
 * 诊断JSONC字符串中的语法错误
 * @param str JSONC字符串
 */
export const lintJSONC = (str) => str.trim() ? lintJSONBase(str, jsonc_parse) : [];
