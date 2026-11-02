#!/usr/bin/env node
// Usage: node measure.mjs [--max 50] [--comments] <dir|file>...
// Lists every function longer than --max lines, longest first, and with --comments
// the count of comment lines per file. Uses the typescript package found next to
// the target (or globally) so .ts/.tsx/.js/.cjs/.mjs all parse the same way.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const max = Number(args.includes("--max") ? args[args.indexOf("--max") + 1] : 50);
const wantComments = args.includes("--comments");
const targets = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--max");
const SKIP = /node_modules|\/dist\/|\/build\/|\.test\.|\.golden\.|\.d\.ts$|\.min\./;
const EXT = /\.(c|m)?js$|\.tsx?$/;

function loadTs(candidates) {
  for (const from of candidates) {
    for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
      try { return createRequire(path.join(dir, "x.js"))("typescript"); } catch {}
      if (dir === path.dirname(dir)) break;
    }
  }
  throw new Error("typescript not found next to any target; run from a repo that has it installed");
}

function files(t) {
  const st = fs.statSync(t);
  if (st.isFile()) return [t];
  return fs.readdirSync(t, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(t, e.name);
    if (SKIP.test(p + "/")) return [];
    return e.isDirectory() ? files(p) : EXT.test(p) ? [p] : [];
  });
}

function nameOf(ts, n) {
  if (n.name) return n.name.getText();
  const p = n.parent;
  if (ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p)) return p.name.getText();
  if (ts.isCallExpression(p)) return `${p.expression.getText().split("\n")[0].slice(0, 40)}(...)`;
  return "(anonymous)";
}

const long = [], comments = [];
const ts = loadTs([...targets, process.cwd(), ...fs.readdirSync(process.cwd()).map((d) => path.join(process.cwd(), d))]);
for (const t of targets) {
  for (const f of files(t)) {
    const text = fs.readFileSync(f, "utf8");
    const sf = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true,
      f.endsWith("x") ? ts.ScriptKind.TSX : f.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS);
    const walk = (n) => {
      if (ts.isFunctionLike(n) && n.body) {
        const a = sf.getLineAndCharacterOfPosition(n.getStart()).line;
        const b = sf.getLineAndCharacterOfPosition(n.end).line;
        if (b - a + 1 > max) long.push({ file: f, line: a + 1, lines: b - a + 1, name: nameOf(ts, n) });
      }
      ts.forEachChild(n, walk);
    };
    walk(sf);
    if (wantComments) {
      const seen = new Set();
      let n = 0;
      const count = (ranges) => { for (const r of ranges || []) if (!seen.has(r.pos)) { seen.add(r.pos); n += text.slice(r.pos, r.end).split("\n").length; } };
      const visit = (node) => {
        count(ts.getLeadingCommentRanges(text, node.getFullStart()));
        count(ts.getTrailingCommentRanges(text, node.end));
        for (const c of node.getChildren(sf)) visit(c);
      };
      visit(sf);
      count(ts.getLeadingCommentRanges(text, 0));
      comments.push({ file: f, comments: n, total: text.split("\n").length });
    }
  }
}
long.sort((x, y) => y.lines - x.lines);
for (const l of long) console.log(`${String(l.lines).padStart(4)}  ${l.file}:${l.line}  ${l.name}`);
console.log(`\n${long.length} functions over ${max} lines`);
if (wantComments) {
  comments.sort((x, y) => y.comments - x.comments);
  const sum = comments.reduce((s, c) => s + c.comments, 0);
  for (const c of comments.slice(0, 40)) console.log(`${String(c.comments).padStart(5)} / ${String(c.total).padStart(5)}  ${c.file}`);
  console.log(`\n${sum} comment lines in ${comments.length} files`);
}
