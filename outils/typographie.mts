/**
 * French spacing: a line never starts with "?", "!", ":", ";" or "»", and a
 * number is never cut in two. Write normal spaces, then run `npm run typo`.
 *
 * Only visible text is touched: JSX text and strings, never the code around.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const NBSP = '\u00a0';
const NOT_TEXT = /\b(SELECT|INSERT|UPDATE|DELETE|CREATE|PRAGMA)\b/;

export function french(text: string): string {
  if (NOT_TEXT.test(text) || !/\p{L}{2}|[«»?!:;]/u.test(text)) return text;
  return text
    .replace(/(?<=^|[\p{L}\p{N}…»)’}%]) ([?!:;»])(?=$|[\s<.,)»…’])/gmu, `${NBSP}$1`)
    .replace(/« /g, `«${NBSP}`)
    .replace(/(?<![\d.,])(\d{1,3}) (\d{3})(?= \p{L}{2,}|[,.]|$)/gu, `$1${NBSP}$2`)
    .replace(/(^|\d) (cm|mm|DT|ans|heures|jours|briques|caractères|%)(?![\p{L}\p{N}])/gu, `$1${NBSP}$2`)
    .replace(/(\d) à (?=\d)/g, `$1${NBSP}à${NBSP}`)
    .replace(/n° (?=\S|$)/g, `n°${NBSP}`)
    .replace(/(^|\d) × (\d|$)/g, `$1${NBSP}×${NBSP}$2`);
}

const isText = (node: ts.Node) =>
  ts.isJsxText(node) ||
  ts.isStringLiteral(node) ||
  ts.isNoSubstitutionTemplateLiteral(node) ||
  ts.isTemplateHead(node) ||
  ts.isTemplateMiddle(node) ||
  ts.isTemplateTail(node);

/** The same source, with French spacing in its texts. */
export function fixSource(name: string, source: string): string {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
  const edits: [number, number, string][] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (isText(node)) {
      // JSX text keeps its full range; a quoted text is read between its quotes
      const quoted = !ts.isJsxText(node);
      const start = quoted ? node.getStart(file) + 1 : node.pos;
      const end = node.end - (!quoted ? 0 : ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? 2 : 1);
      const before = source.slice(start, end);
      const after = french(before);
      if (after !== before) edits.push([start, end, after]);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return edits.reduceRight((text, [start, end, after]) => text.slice(0, start) + after + text.slice(end), source);
}

export function* sources(folder: string): Generator<string> {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* sources(path);
    else if (/\.tsx?$/.test(entry.name)) yield path;
  }
}

if (process.argv[1]?.endsWith('typographie.mts')) {
  for (const path of sources('src')) {
    const before = readFileSync(path, 'utf8');
    const after = fixSource(path, before);
    if (after === before) continue;
    writeFileSync(path, after);
    console.log(path);
  }
}
