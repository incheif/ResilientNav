#!/usr/bin/env bash
set -e

WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "Starting ResilientNav Web Demo..."
python3 "$WS_DIR/scripts/run_web_demo.py"
