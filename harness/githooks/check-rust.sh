#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)/src-tauri"
python3 -m unittest discover -s ../harness/rust
python3 ../harness/rust/cooldown.py
cargo audit --deny yanked
# 依存が少ない段階でも未使用の許可ライセンスだけは警告しない。
cargo deny --locked check --allow license-not-encountered bans licenses sources
cargo fmt --all -- --check
cargo clippy --locked --all-targets --all-features -- -D warnings
cargo test --locked --all-features
