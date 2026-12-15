# Candidates measured

All candidates share the same exact output rules and were verified byte
for byte on the five public examples (and against each other on ten
synthetic hidden-like tests) before timing. Numbers are from
`TEST_RESULTS.md`: practice core best-of-40 interleaved, and suite best
over the ten synthetics plus practice.

1. **Reference-like** — recursive walk into a `Map` per row, regex
   quoting, header-order lookup per column per row at emit.
   Practice 70.8 ms, suite 308.8 ms. The per-row map plus
   columns×rows emit lookups are the cost, worst on wide tables.
2. **Null-prototype object maps** — same shape with
   `Object.create(null)` maps and output written in pieces.
   Practice 67.0 ms, suite 275.3 ms. Better than `Map`, same structural
   cost.
3. **Flat arrays + registry per leaf** — one walk; each leaf builds its
   dotted name, looks it up in a null-prototype registry, and pushes
   (column index, finished cell) onto flat arrays; emit through a
   reusable row array. Practice 35.5 ms, suite 154.1 ms. Removing the
   per-row maps and emit lookups halves the time.
4. **Two-pass** — first walk collects columns only, second walk places
   cells directly. Practice 37.2–38.6 ms. Walking and concatenating
   every path twice costs more than storing the cells once.
5. **Path-cache tree (shipped)** — like (3), but distinct key paths are
   cached in a tree keyed by single keys; a path's dotted name and
   column index are computed on first sight only, and a dotted key
   merges with the same nested path through the registry at that
   moment. Practice 34.3 ms, suite 140.5 ms. Biggest gains on deep
   nesting and repeated schemas, which is most of the hidden suite.

Micro-variants measured on top of (3)/(5), kept only where they won or
tied with a reason:

- Quoting check: one regex scan `/[",\n\r]/` plus a conditional
  `includes('"')` before doubling beat an `includes` chain and a
  regex-plus-unconditional-replace.
- `for...in` vs `Object.keys`: tied; `for...in` kept (no keys array).
- Kids cache as `Map` vs null-prototype object: tied; object kept.
- Lines array + `join('\n')` vs rope concatenation: join was slower;
  rope kept, flushed to disk in 64 KB pieces.
- Array cells: length ≥ 2 always contains a comma in JSON text, so the
  field is quoted without a scan, checking only for inner quotes;
  empty array is the literal `[]`. Small consistent gain on the
  arrays/numbers synthetics.
- Entry form: program in `main.ts` vs one-line `main.ts` shim importing
  `main.mjs`. The shim was faster in whole-process runs (type stripping
  the whole file costs more than the extra module load), so the shim
  ships.
- A hand-written scanner over the text/bytes (no `JSON.parse`) was not
  built: the kit's own timings put scanners at 0.34–0.35 s against
  0.20 s for the fastest `JSON.parse` variant on the grader-like
  machine, and `JSON.parse` is only about a third of this entry's core
  time on the practice input.

Known remaining costs, in order: `JSON.parse` itself, the walk's
per-key property loads, cell quoting scans on long text, and
`JSON.stringify` for array cells. None has a cheaper exact substitute
within the rules.
