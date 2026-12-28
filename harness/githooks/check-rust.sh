#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)/src-tauri"
cargo fmt --all -- --check
cargo clippy --locked --all-targets --all-features -- -D warnings
cargo test --locked --all-features
