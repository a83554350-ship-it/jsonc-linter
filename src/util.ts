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
