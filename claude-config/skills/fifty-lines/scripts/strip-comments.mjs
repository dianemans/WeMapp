#!/usr/bin/env node
// Usage: node strip-comments.mjs <dir|file>...
// Deletes every comment from .js/.cjs/.mjs/.ts/.tsx/.css files, using the TypeScript scanner so
// nothing inside a string, template or regex is touched. Directive comments that change tool
// behaviour stay (@ts-*, eslint, nosec, prettier-ignore, triple-slash references). A line left
// blank is removed; a JSX expression left empty ({}) is removed with it.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const targets = process.argv.slice(2);
const SKIP = /node_modules|\/dist\/|\/build\/|\.d\.ts$|\.min\.|\.golden\./;
const EXT = /\.(c|m)?js$|\.tsx?$|\.css$/;
const KEEP = /^(\/\/\/\s*<reference|\/\/\s*@ts-|\/\*\s*@ts-|\/\/\s*eslint|\/\*\s*eslint|\/\/\s*nosec|\/\/\s*prettier-ignore|\/\/\s*biome-ignore|\/\*\s*webpackChunkName|\/\*\s*@vite-ignore)/;

function loadTs(candidates) {
  for (const from of candidates) {
    for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
      try { return createRequire(path.join(dir, "x.js"))("typescript"); } catch {}
      if (dir === path.dirname(dir)) break;
    }
  }
  throw new Error("typescript not found next to any target");
}
function files(t) {
  if (fs.statSync(t).isFile()) return [t];
  return fs.readdirSync(t, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(t, e.name);
    if (SKIP.test(p + "/")) return [];
    return e.isDirectory() ? files(p) : EXT.test(p) ? [p] : [];
  });
}

function commentRanges(ts, sf, text) {
  const seen = new Map();
  const add = (ranges) => { for (const r of ranges || []) if (!seen.has(r.pos)) seen.set(r.pos, r); };
  const visit = (node) => {
    add(ts.getLeadingCommentRanges(text, node.getFullStart()));
    add(ts.getTrailingCommentRanges(text, node.end));
    for (const c of node.getChildren(sf)) visit(c);
  };
  visit(sf);
  add(ts.getLeadingCommentRanges(text, 0));
  const eof = sf.endOfFileToken;
  add(ts.getLeadingCommentRanges(text, eof.getFullStart()));
  return [...seen.values()].filter((r) => !KEEP.test(text.slice(r.pos, r.end))).sort((a, b) => b.pos - a.pos);
}

function cssRanges(text) {
  const out = [];
  let i = 0, q = null;
  while (i < text.length) {
    const c = text[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? text.length : end + 2;
      out.push({ pos: i, end: stop });
      i = stop; continue;
    }
    i++;
  }
  return out.reverse();
}

function cut(text, r, tsx) {
  const lineStart = text.lastIndexOf("\n", r.pos - 1) + 1;
  let lineEnd = text.indexOf("\n", r.end); if (lineEnd < 0) lineEnd = text.length;
  const before = text.slice(lineStart, r.pos), after = text.slice(r.end, lineEnd);
  if (!before.trim() && !after.trim()) return text.slice(0, lineStart) + text.slice(Math.min(lineEnd + 1, text.length));
  if (tsx && before.trim() === "{" && after.trim() === "}") {
    const from = lineStart + before.lastIndexOf("{"), to = r.end + after.indexOf("}") + 1;
    const rest = text.slice(lineStart, from) + text.slice(to, lineEnd);
    return rest.trim() ? text.slice(0, from) + text.slice(to) : text.slice(0, lineStart) + text.slice(Math.min(lineEnd + 1, text.length));
  }
  const keepEnd = after.trim() ? r.end : r.end + (after.length - after.trimEnd().length);
  return text.slice(0, r.pos).replace(/[ \t]+$/, after.trim() ? "$&" : "") + text.slice(keepEnd);
}

const ts = loadTs([...targets, process.cwd()]);
let removed = 0, touched = 0;
for (const t of targets) for (const f of files(t)) {
  const text = fs.readFileSync(f, "utf8");
  let ranges;
  if (f.endsWith(".css")) ranges = cssRanges(text);
  else {
    const kind = f.endsWith("x") ? ts.ScriptKind.TSX : f.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS;
    ranges = commentRanges(ts, ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true, kind), text);
  }
  if (!ranges.length) continue;
  let out = text;
  for (const r of ranges) out = cut(out, r, f.endsWith(".tsx"));
  out = out.replace(/\n{3,}/g, "\n\n");
  fs.writeFileSync(f, out);
  removed += ranges.length; touched++;
}
console.log(`${removed} comments removed in ${touched} files`);
