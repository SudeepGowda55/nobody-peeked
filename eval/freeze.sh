#!/bin/bash
# Hashes the rules, the shipped stamp code, the test scripts and the notes. Run once, before the first scored session.
cd "$(dirname "$0")/.." || exit 1
[ -f eval/FREEZE.txt ] && { echo "already frozen"; exit 1; }
{ echo "Frozen $(date '+%Y-%m-%d %H:%M:%S %Z'), node $(node -v), Meko 1.20261215.0, sessions, Reader and rival on moonshotai.kimi-k2.5"; shasum -a 256 core/*.ts eval/*.ts eval/RULES.txt eval/stories.json eval/notes.json; } | tee eval/FREEZE.txt
