#!/usr/bin/env bash
# CI と Linux Dev Container で使う公式リリース。更新時はバージョンと配布物の SHA-256 を一緒に更新する。
set -euo pipefail
dest="${1:?インストール先を指定してください}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)
    audit_target=x86_64-unknown-linux-musl
    audit_sha=4f01c74ed84b2dffd0b1d37012a62cdf2a92c96e25bdf8eec7fcc0d4d3eb7811
    deny_target=x86_64-unknown-linux-musl
    deny_sha=f035cdae94653ba549241b4ef9e442b35649e9f7f5c1ee462381571763a9ff8c
    ;;
  Linux-aarch64)
    audit_target=aarch64-unknown-linux-gnu
    audit_sha=00eff3158429b9629abe8748e971f29f99ee53d4cff54a25072cbb15167bdda8
    deny_target=aarch64-unknown-linux-musl
    deny_sha=7058ed596d0c395c793f8b9da2a5f9c1701bcf80988bead0e3774b30fc15b68d
    ;;
  *) echo '対応環境は Linux x86_64 / aarch64 です。ほかの環境では開発ガイドを参照してください。' >&2; exit 1 ;;
esac

install_tool() {
  local tool="$1" url="$2" sha="$3"
  curl --proto '=https' -fsSL --retry 3 "$url" -o "$work/$tool.tar.gz"
  (cd "$work" && echo "$sha  $tool.tar.gz" | sha256sum --check -)
  tar -xOzf "$work/$tool.tar.gz" --wildcards "*/$tool" > "$work/$tool"
  install -m 755 "$work/$tool" "$dest/$tool"
}

mkdir -p "$dest"
install_tool cargo-audit "https://github.com/rustsec/rustsec/releases/download/cargo-audit/v0.23.0/cargo-audit-${audit_target}-v0.23.0.tgz" "$audit_sha"
install_tool cargo-deny "https://github.com/EmbarkStudios/cargo-deny/releases/download/0.22.3/cargo-deny-0.22.3-${deny_target}.tar.gz" "$deny_sha"
