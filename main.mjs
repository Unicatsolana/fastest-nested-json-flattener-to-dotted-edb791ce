import { readdirSync, readFileSync, openSync, writeSync, closeSync } from 'node:fs';

// main.mjs — nested JSON array in, dotted-column CSV out (see README.md).
// Flatten a JSON array of objects into a dotted-column CSV table.
// Fast path: JSON.parse, one walk that caches each distinct key path in a
// tree (so column names are built and hashed once per distinct path, not
// once per row), cells kept in flat arrays, then one emit pass through a
// reusable row array. A dotted key and the same nested path merge into one
// column through the name registry on first sight of each path.
const QRE = /[",\n\r]/;
const FLUSH_AT = 65536; // output buffer size before a writeSync flush

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const data = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const names = [];
const colIdx = Object.create(null);
const idxArr = [];
const cellArr = [];
const starts = [0];
const root = { name: '', idx: -1, kids: Object.create(null) };

function walk(o, node) {
  for (const k in o) {
    const v = o[k];
    let kid = node.kids[k];
    if (kid === undefined) {
      kid = { name: node === root ? k : node.name + '.' + k, idx: -1, kids: Object.create(null) };
      node.kids[k] = kid;
    }
    const t = typeof v;
    if (t === 'object' && v !== null && !Array.isArray(v)) { walk(v, kid); continue; }
    let i = kid.idx;
    if (i < 0) {
      i = colIdx[kid.name];
      if (i === undefined) { i = names.length; colIdx[kid.name] = i; names.push(kid.name); }
      kid.idx = i;
    }
    idxArr.push(i);
    if (t === 'string') {
      cellArr.push(QRE.test(v) ? (v.includes('"') ? '"' + v.replaceAll('"', '""') + '"' : '"' + v + '"') : v);
    } else if (t === 'object') {
      if (v === null) cellArr.push('');
      else if (v.length >= 2) {
        // Two or more elements: the JSON text holds a comma, so the field
        // is always quoted; only inner quotes need doubling.
        const s = JSON.stringify(v);
        cellArr.push(s.includes('"') ? '"' + s.replaceAll('"', '""') + '"' : '"' + s + '"');
      } else if (v.length === 0) cellArr.push('[]');
      else {
        const s = JSON.stringify(v);
        cellArr.push(QRE.test(s) ? (s.includes('"') ? '"' + s.replaceAll('"', '""') + '"' : '"' + s + '"') : s);
      }
    } else cellArr.push('' + v);
  }
}

for (let r = 0; r < data.length; r++) { walk(data[r], root); starts.push(idxArr.length); }

const sorted = names.slice().sort();
const posOf = new Int32Array(names.length);
for (let p = 0; p < sorted.length; p++) posOf[colIdx[sorted[p]]] = p;

function quote(s) {
  return QRE.test(s) ? (s.includes('"') ? '"' + s.replaceAll('"', '""') + '"' : '"' + s + '"') : s;
}

const cells = new Array(sorted.length).fill('');
const fd = openSync(outDir + '/' + file.replace(/\.in$/, '.out'), 'w');
let buf = sorted.map(quote).join(',') + '\n';
for (let r = 0; r < data.length; r++) {
  const s = starts[r], e = starts[r + 1];
  for (let j = s; j < e; j++) cells[posOf[idxArr[j]]] = cellArr[j];
  buf += cells.join(',') + '\n';
  for (let j = s; j < e; j++) cells[posOf[idxArr[j]]] = '';
  if (buf.length > FLUSH_AT) { writeSync(fd, buf); buf = ''; }
}
if (buf) writeSync(fd, buf);
closeSync(fd);
