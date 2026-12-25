import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';

const rootDir = process.cwd();
const targets = ['server', 'client/src', 'vite.config.js', 'client/vite.config.js'];
const extensions = new Set(['.js', '.jsx', '.mjs']);
const failures = [];

function walk(entryPath) {
  if (!fs.existsSync(entryPath)) return [];
  const stat = fs.statSync(entryPath);
  if (stat.isFile()) return [entryPath];
  const out = [];
  for (const name of fs.readdirSync(entryPath)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
    out.push(...walk(path.join(entryPath, name)));
  }
  return out;
}

const files = targets.flatMap((t) => walk(path.resolve(rootDir, t))).filter((f) => extensions.has(path.extname(f)));

for (const file of files) {
  const rel = path.relative(rootDir, file);
  try {
    if (file.endsWith('.jsx')) {
      const source = fs.readFileSync(file, 'utf8');
      await esbuild.transform(source, { loader: 'jsx', sourcefile: rel });
    } else {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    }
  } catch (err) {
    failures.push({ file: rel, message: err.stderr?.toString() || err.message });
  }
}

if (failures.length > 0) {
  console.error(`Syntax check failed for ${failures.length} file(s):`);
  for (const fail of failures) {
    console.error(`\n[${fail.file}]\n${fail.message}`);
  }
  process.exit(1);
}

console.log(`JavaScript syntax check passed across ${files.length} files.`);
