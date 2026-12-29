#!/bin/sh
# Runs every part side by side. Optional: a folder for screenshots.
cd "$(dirname "$0")/.." || exit 1
pids=; for p in food servings weekly plan groceries lists cookbook split missed lift body looks claude motion; do timeout 60 node tests/app.test.cjs $p "$1" > "/tmp/hd-$p.log" 2>&1 & pids="$pids $!"; done
bad=0; for i in $pids; do wait $i || bad=1; done
for p in food servings weekly plan groceries lists cookbook split missed lift body looks claude motion; do echo "== $p"; head -c 2500 "/tmp/hd-$p.log"; done; exit $bad
