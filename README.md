[![make.fun](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/DarkNightNya4/project-zero-diff-20261129/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/DarkNightNya4/project-zero-diff-20261129/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)

# Project Zero line diff

An AI-assisted entry for make.fun Diff two texts faster, 27 November 2026.
Competition: https://make.fun/bounty/diff-speed-01-run-20261126

The official main.ts driver is unchanged. solve.js implements the required
Myers line-diff path selection using numeric frontiers and kept-segment history.
Every input is processed independently; no cross-case cache or network access.
Derived from the supplied makefun-diff baseline. See LICENSE, NOTICE and SOURCE.txt
for the upstream MIT and BSD-3-Clause notices, retained in full.

## Run

Use Node with TypeScript type stripping (the competition uses Node 22).
No npm install or external packages are needed. In the official environment:

    node /bot/main.ts

Locally, set MAKEFUN_INPUT_DIR to a folder containing cases.json and
MAKEFUN_OUTPUT_DIR to an existing output folder, then run node main.ts.

## Local validation

Before packaging, 4 published cases, 23 edge cases, 7000 fixed-seed short
cases and 18 medium cases matched the reference (7045 total).
Nine alternating process pairs on Windows x64 / Node 24.22.3 measured
median end-to-end CPU time of 858 ms versus 1702 ms for the supplied baseline.
These are local measurements, not official results or a prediction of rank.
The Linux/Node 22 judging environment and hidden cases may differ.
