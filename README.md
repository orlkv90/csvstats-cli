# csvstats-cli

A small TypeScript CLI that profiles a CSV file: column count, null counts and
the numeric range of each column. Handy for exported nginx access logs before
you load them into anything heavier.

## Quick start

node --experimental-strip-types src/cli.ts access.csv

## Flags

| flag | value | default | notes |
| --- | --- | --- | --- |
| `--delimiter` | single character | `,` | use `--delimiter $'\t'` for tab exports |
| `--null-token` | string | see below | repeatable; extends the default null list |
| `--json` | none | off | prints the stats object instead of the table |
| `-h`, `--help` | none | | prints usage and exits 0 |

Fields counted as null by default: empty, `null`, `NULL`, `na`, `n/a`, `-`.

## Sample input

`access.csv`

```
status,bytes,upstream
200,512,
404,0,-
200,1024,10.0.0.7
```

## Sample output

```
column    nulls  numeric  min .. max
status    0      3        200 .. 404
bytes     0      3        0 .. 1024
upstream  2      0        -
rows: 3  columns: 3
```

The first row is always read as the header. Blank headers become `column_N`,
duplicate names get a numeric suffix.

## Exit codes

| code | meaning |
| --- | --- |
| 0 | stats printed, also for `--help` |
| 1 | input file could not be read |
| 2 | unknown flag or missing file argument |

## Development

npm test

Tests use `node:test` and run against the TypeScript sources directly.
