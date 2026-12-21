// Verifies every runnable snippet of the course.
// Usage: node verify.mjs <courseDir> <workDir>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const [courseDir, work] = process.argv.slice(2);
globalThis.window = globalThis;
globalThis.J = String.raw;
for (const f of fs.readdirSync(courseDir).filter(f => /^(m\d\d-.*|examen)\.js$/.test(f)).sort()) {
  vm.runInThisContext(fs.readFileSync(path.join(courseDir, f), 'utf8'), { filename: f });
}
const C = globalThis.COURSE;
const norm = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();

// 1. single-file programs
const runs = [];
for (const m of C.modules) {
  for (const l of m.lessons) (l.code || []).forEach((b, i) => { if (b.run) runs.push({ id: `${m.id}/${l.id}/${i}`, code: b.code, out: b.out }); });
  m.ex.forEach((x, i) => {
    if (x.run === 'code') runs.push({ id: `${m.id}/ex${i}`, code: x.code, out: x.out });
    if (x.run === 'sol' && !x.chk) runs.push({ id: `${m.id}/ex${i}/sol`, code: x.solCode, out: x.out });
  });
}
let fails = 0;
const runDir = path.join(work, 'run');
fs.rmSync(runDir, { recursive: true, force: true });
runs.forEach((r, n) => {
  const d = path.join(runDir, String(n));
  fs.mkdirSync(d, { recursive: true });
  const file = path.join(d, 'Main.java');
  fs.writeFileSync(file, r.code);
  let got;
  try {
    got = execFileSync('java', [file], { cwd: d, timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  } catch (e) {
    got = 'ERROR ' + (e.stderr ? e.stderr.toString() : e.message);
  }
  const ok = norm(got) === norm(r.out);
  if (!ok) { fails++; console.log(`FAIL ${r.id}\n--- expected\n${r.out}\n--- got\n${got}`); }
  else console.log(`ok   ${r.id}`);
});

// 2. Spring / JUnit groups
const proj = path.join(work, 'spring');
for (const sub of ['src/main/java', 'src/test/java']) {
  for (const d of fs.readdirSync(path.join(proj, sub))) if (d.startsWith('v')) fs.rmSync(path.join(proj, sub, d), { recursive: true, force: true });
}
const writeGroup = (group, code, test) => {
  const chunks = code.split(/^\/\/ File: (\S+\.java)\s*$/m);
  const files = [];
  if (chunks.length === 1) {
    const name = (code.match(/public\s+(?:final\s+|abstract\s+)?(?:class|interface|record|enum)\s+(\w+)/) || code.match(/^(?:class|interface|record|enum)\s+(\w+)/m))[1] + '.java';
    files.push([name, code]);
  } else {
    for (let i = 1; i < chunks.length; i += 2) files.push([chunks[i], chunks[i + 1]]);
  }
  const dir = path.join(proj, test ? 'src/test/java' : 'src/main/java', 'v' + group);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, body] of files) {
    const target = path.join(dir, name);
    if (fs.existsSync(target)) throw new Error(`duplicate file ${group}/${name}`);
    fs.writeFileSync(target, `package v${group};\n\n` + body.trim() + '\n');
  }
};
let groups = 0;
for (const m of C.modules) {
  for (const l of m.lessons) (l.code || []).forEach(b => { if (b.chk) { writeGroup(b.chk, b.code, b.test); groups++; } });
  m.ex.forEach(x => { if (x.chk) { writeGroup(x.chk, x.solCode, x.test); groups++; } });
}
// hidden support files
const extra = path.join(courseDir, 'tools', 'extra');
const copyExtra = (rel) => {
  for (const f of fs.readdirSync(path.join(extra, rel))) {
    const [group] = f.split('__');
    const name = f.split('__')[1];
    const dir = path.join(proj, rel, 'v' + group);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), fs.readFileSync(path.join(extra, rel, f)));
  }
};
copyExtra('src/main/java');
copyExtra('src/test/java');
console.log(`\n${runs.length} programs run, ${fails} failed; ${groups} Spring/JUnit snippets written`);
