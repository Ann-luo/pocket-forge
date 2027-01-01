#!/usr/bin/env bash
set -euo pipefail
# Explicit formal build only; no fallback to a debug key.
export PF_BUILD_CHANNEL=release
exec bash "$(dirname "$0")/build-test-apk.sh"
