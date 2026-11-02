#!/usr/bin/env node
// Usage: node move-components.mjs <srcRoot> <moves.json>
// moves.json: { "old/relative/path.tsx": "new/relative/path.tsx", ... } relative to srcRoot.
// Moves each file with `git mv` and rewrites every relative import/export/require/vi.mock
// specifier under srcRoot so it resolves to the same file as before. Extensionless specifiers stay
// extensionless; ones with an extension (.css, .js) keep it.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [root, movesFile] = process.argv.slice(2).map((p) => path.resolve(p));
const moves = JSON.parse(fs.readFileSync(movesFile, "utf8"));
const abs = (p) => path.resolve(root, p);
const moved = new Map(Object.entries(moves).map(([a, b]) => [abs(a), abs(b)]));
const EXTS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs", ".css", ".json"];

function all(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.name === "node_modules" || e.name === "dist") return [];
    return e.isDirectory() ? all(p) : /\.(tsx?|jsx?|mjs|cjs)$/.test(p) ? [p] : [];
  });
}
// Resolve a relative specifier the way the bundler does, against the ORIGINAL tree.
function resolveSpec(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  if (path.extname(spec) && fs.existsSync(base)) return base;
  for (const e of EXTS) if (fs.existsSync(base + e)) return base + e;
  for (const e of EXTS) if (fs.existsSync(path.join(base, "index" + e))) return path.join(base, "index" + e);
  return null;
}
function specFor(fromNew, targetNew, hadExt) {
  let rel = path.relative(path.dirname(fromNew), targetNew).split(path.sep).join("/");
  if (!hadExt) rel = rel.replace(/\.(tsx|ts|jsx|js)$/, "");
  return rel.startsWith(".") ? rel : "./" + rel;
}

const SPEC = /((?:^|\n)\s*(?:import|export)[^'"`;]*?from\s*|(?:^|\n)\s*import\s*|\bimport\(\s*|\brequire\(\s*|\bvi\.mock\(\s*|\bvi\.importActual\(\s*|\bvi\.doMock\(\s*)(["'])(\.\.?\/[^"']+)\2/g;

const sources = all(root);
const edits = [];
for (const file of sources) {
  const text = fs.readFileSync(file, "utf8");
  const newFile = moved.get(file) || file;
  let changed = false;
  const out = text.replace(SPEC, (m, lead, q, spec) => {
    const target = resolveSpec(file, spec);
    if (!target) return m;
    const newTarget = moved.get(target) || target;
    if (newTarget === target && newFile === file) return m;
    const next = specFor(newFile, newTarget, !!path.extname(spec));
    if (next === spec) return m;
    changed = true;
    return `${lead}${q}${next}${q}`;
  });
  if (changed) edits.push([file, out]);
}
for (const [file, out] of edits) fs.writeFileSync(file, out);
for (const [from, to] of moved) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  execFileSync("git", ["mv", from, to], { stdio: "inherit" });
}
console.log(`${moved.size} files moved, ${edits.length} files re-pointed`);
