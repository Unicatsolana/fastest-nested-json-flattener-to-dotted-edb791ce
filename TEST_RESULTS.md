# Test results

Fix round 2026-12-15: `main.ts` shim rewritten as a dynamic
`import('./main.mjs')` with an explanatory comment, `main.mjs` gained a
header line and a named `FLUSH_AT` constant (no behavior change); all
five public kit examples re-run as `node main.ts` and still match the
reference output byte for byte.

## Correctness

All five public examples from the kit match the reference output byte for
byte (`cmp` clean), run as `node main.ts` with
`MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR` pointing at a temp dir:

- `ex1-brief` — the brief's example (nested `user.name`, missing field,
  comma quoting)
- `ex2-edges` — null field, empty object, arrays (empty, one number,
  objects/arrays inside), a dotted key sharing the `user.name` column
  with a nested key, padded field left unquoted, comma/quote/LF/CR/tab
  fields, sort order (capitals, `10` before `2`, é, emoji before
  U+E000), `1e+21` / `0.000001` / `1e-7` / `9007199254740991`, empty row,
  a key that is an object in one row and a number in another
- `ex3-empty` — `[]` gives one LF
- `ex4-no-columns` — rows with no fields give an empty header line and
  one empty line per row
- `p1-practice` — 812 KB practice input, 1,008 rows, 489 columns,
  byte-identical to the 1.46 MB reference output

Every candidate variant in `CANDIDATES.md` was also checked byte for
byte against the reference on all five examples and against each other
on ten synthetic tests modelled on the hidden-test descriptions (log,
wide sparse, arrays, deep nesting to 32 levels, key order with
`__proto__`/`constructor`/dotted/quoted/emoji keys, long values, mixed
shapes, numbers, API-like users, quoting-heavy text). All agreed.

Edge cases handled by construction:

- `__proto__`, `constructor`, `toString` keys: all registries are
  null-prototype objects, and cells are kept in flat arrays, never in a
  plain object.
- A dotted key (`"a.b"`) and a nested path (`a` → `b`) name the same
  column and merge, in either order.
- Empty objects name no column; null names its column and writes an
  empty cell; empty arrays write `[]`.
- Header sort is JavaScript's default `sort()` (UTF-16 code units).
- Quoting only for comma, double quote, LF or CR; inner quotes doubled;
  spaces/tabs at field ends never trigger quoting; LF after every line
  including the last; no BOM.

## Benchmarks

Local machine is a shared, throttled VM, so absolute numbers run slower
than the graders; variants were timed interleaved in one process so the
comparisons hold. Core time is `text -> csv` in-process (parse included,
file I/O and Node start excluded) unless stated.

Practice example (812 KB in, 1.46 MB out), interleaved, best of 40:

| variant | best | median |
| --- | ---: | ---: |
| reference-like (recursive walk into a Map per row, regex quoting) | 70.8 ms | 74.1 ms |
| null-prototype object map per row, output in pieces | 67.0 ms | 69.4 ms |
| flat index/cell arrays + name registry per leaf | 35.5 ms | 37.4 ms |
| shipped: path-cache tree + flat arrays + reusable row | 34.3 ms | 35.7 ms |

`JSON.parse` alone is about 12.6 ms of the practice core time, so the
walk/convert/emit part is roughly 22 ms against the reference-like
variant's roughly 58 ms.

Ten synthetic hidden-like tests plus practice (about 4.8 MB total),
suite totals, best of 12 interleaved rounds:

| variant | suite best |
| --- | ---: |
| reference-like Map per row | 308.8 ms |
| null-prototype object map per row | 275.3 ms |
| flat arrays + registry per leaf | 154.1 ms |
| shipped path-cache tree | 140.5 ms |

The path cache gains most where paths repeat or nest deep (deep-nesting
synthetic: 9.5 ms vs 14.4 ms for the registry-per-leaf variant and
23.7 ms reference-like; log synthetic: 12.9 vs 14.8 vs 15.0 ms).

Whole-process runs on the practice example (Node start, read, parse,
write included), interleaved, min/median of 12–15:

| entry form | min | median |
| --- | ---: | ---: |
| `node main.ts` with the program in `main.ts` | 232.5 ms | 251.9 ms |
| `node main.ts` shim importing `main.mjs` (shipped) | 214.0 ms | 233.9 ms |
| `node main.mjs` directly (not the graded form) | 169.1 ms | 183.4 ms |

Writing the output in 64 KB pieces vs one whole-string write was a wash
locally (min 169.1 vs 168.7 ms as `main.mjs`); pieces were kept because
they avoid flattening one large rope and one large UTF-8 encode, and
peak memory stays lower on the 2.7 MB deep-nesting test.
