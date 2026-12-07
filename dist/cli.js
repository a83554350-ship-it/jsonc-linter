#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { parseArgs, styleText } from 'util';
import { lintJSON, lintJSONC } from './index.js'; // Adjust to match your export
const helpText = `
Usage: jsonc-linter [options] <file...>

Options:
  --json          Force strict JSON mode (disallow comments & trailing commas)
  --jsonc         Force JSONC mode (allow comments & trailing commas)
  -h, --help      Print available options
  -q, --quiet     Report only errors (no warnings)
  -v, --version   Print package version
  --              End of options

By default, mode is inferred from file extension (.json vs .jsonc).
`;
let values, positionals;
try {
    ({ values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            json: { type: 'boolean' },
            jsonc: { type: 'boolean' },
            help: { type: 'boolean', short: 'h' },
            quiet: { type: 'boolean', short: 'q' },
            version: { type: 'boolean', short: 'v' },
        },
    }));
}
catch (e) {
    console.error(styleText('red', e.message));
    console.error(helpText);
    process.exit(1);
}
if (values.help) {
    console.log(helpText);
    process.exit(0);
}
if (values.version) {
    const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    console.log(version);
    process.exit(0);
}
if (values.json && values.jsonc) {
    console.error(styleText('red', 'Error: Cannot specify both --json and --jsonc.'));
    process.exit(1);
}
if (positionals.length === 0) {
    console.error(styleText('red', 'Error: No input files specified.'));
    console.error(helpText);
    process.exit(1);
}
/**
 * color the severity
 * @param severity problem severity
 */
const coloredSeverity = (severity) => styleText(severity === 'error' ? 'red' : 'yellow', severity.padEnd(7));
/**
 * generate plural form if necessary
 * @param n number of items
 * @param word item name
 */
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
let exiting = false, footer = '', nErr = 0, nWarn = 0;
for (const file of new Set(positionals.map(f => path.resolve(f)))) {
    if (!fs.existsSync(file)) {
        footer += `"${file}" does not exist.\n`;
        exiting = true;
        continue;
    }
    else if (fs.statSync(file).isDirectory()) {
        footer += `"${file}" is a directory.\n`;
        exiting = true;
        continue;
    }
    const content = fs.readFileSync(file, 'utf8');
    // Determine mode: explicit flag > file extension (.json = strict, otherwise jsonc)
    const lint = values.json || !values.jsonc && path.extname(file).toLowerCase() === '.json' ? lintJSON : lintJSONC;
    let problems = lint(content);
    if (values.quiet) {
        problems = problems.filter(({ severity }) => severity === 'error');
    }
    if (problems.length === 0) {
        continue;
    }
    exiting = true;
    console.error('\n%s', styleText('underline', file));
    let maxLineChars = 0, maxColChars = 0;
    for (const { line, column } of problems) {
        maxLineChars = Math.max(maxLineChars, String(line).length);
        maxColChars = Math.max(maxColChars, String(column).length);
    }
    for (const { message, severity, line, column } of problems) {
        if (severity === 'error') {
            nErr++;
        }
        else {
            nWarn++;
        }
        console.error(`  ${styleText('dim', '%s:%s')}  %s  %s`, String(line).padStart(maxLineChars), String(column).padEnd(maxColChars), coloredSeverity(severity), message);
    }
}
if (nErr || nWarn) {
    console.error(styleText(['red', 'bold'], '\n✖ %s (%s, %s)'), plural(nErr + nWarn, 'problem'), plural(nErr, 'error'), plural(nWarn, 'warning'));
    console.error();
}
if (footer) {
    console.error(footer);
}
process.exit(exiting ? 1 : 0);
