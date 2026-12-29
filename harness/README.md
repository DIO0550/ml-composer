# ML Composer の開発ガイド

[仕様書](../docs/spec/index.html) を読むだけならセットアップは不要です。開発用のコードには共通型とそのテスト、Rust のライブラリの土台があります。Tauri の画面、トレーニング処理、完成した UI の Story はまだありません。

## セットアップ

Dev Container または Node.js 24、Corepack、Rust stable（1.100 以上）、Git、Bash、Python 3.11 以上、jq を用意します。GitHub CLI と OpenSSL は Issue 操作の回帰テストに使います。依存関係はロックファイルで固定し、pnpm は package.json の指定を使います。

```bash
corepack enable
pnpm install --frozen-lockfile
rustup component add clippy rustfmt
# Dev Container では作成時に両ツールを導入済み。手元で直接実行する場合のみ以下を実行
cargo install --locked cargo-audit --version 0.23.0
cargo install --locked cargo-deny --version 0.22.3
pnpm check
pnpm exec playwright install chromium
pnpm test:e2e
```

インストール時にこのリポジトリの Git フックを [harness/githooks](githooks) に設定します。既に Chromium があれば環境変数 `CHROME_BIN` に実行ファイルの絶対パスを指定できます。Dev Container はこの設定を含みます。Linux でブラウザの共有ライブラリも必要な場合は CI と同じく `pnpm exec playwright install --with-deps chromium` を使います。

## 変更の進め方

1. [Issue テンプレート](../.github/ISSUE_TEMPLATE) で機能追加、バグ修正、リファクタリング、性能改善、調査のいずれかを選び、受け入れ条件と確認方法を決めます。複数の Issue を束ねるときは Epic を使います。
2. [規約](../AGENTS.md) と [計画・実装・レビュー手順](../.claude/skills/implementation-flow/SKILL.md) を確認します。機能追加とバグ修正では最初に失敗を再現し、テストを保護するために [PR 手順](../.claude/skills/pull-request/SKILL.md) の red-tests 記録を残します。先行テストが成立しないときは理由と代替検証の前後を記録します。
3. ローカル検査に加え、[機能別の検証手順](../.claude/skills/verify-ml-composer/references/features.md) で実際の操作やデータを確認し、結果と未確認の範囲を分けて記録します。
4. 通常の PR は本文に `Closes #番号` を記載します。重複、閉じる対象、テストの弱体化を CI で確認します。マージ後の振り返りは [記録手順](records/README.md) に従い、別 PR に分けます。

## 検査の対応

| 目的 | ローカル | CI |
| --- | --- | --- |
| HTML の相互リンク、目次からの到達、画面 ID、Action の参照 | `pnpm check:spec` | frontend |
| TypeScript の依存方向、分岐、テスト規約、整形、型、Vitest | `pnpm check` | frontend でカバレッジを集計して PR へコメント |
| Rust の依存検査、整形、Clippy、テスト | `pnpm check:rust` | src-tauri |
| サンドボックス設定の 5 GB と 6 GB の表示 | `pnpm test:e2e` | frontend で Chromium を起動 |
| エージェント評価の回帰テスト | `python3 -m unittest discover -s harness/evals` | frontend |
| 画面の比較ツール | `node --test .github/scripts/*-browser-cases.mjs` | frontend でサンプルを比較 |

`pnpm check` は [pre-push](githooks/pre-push) と同じ入口です。末尾のスキップ数も確認してください。CI は別途、差分検査、フックの判定表、ブラウザ検査を実行します。CI Trace は実行時間を記録します。通常の CI は学習データ、GPU、モデルの取得や API キーを必要としません。

## Rust の依存パッケージを更新するとき

リポジトリ内で Cargo を実行してください。[Cargo の設定](../.cargo/config.toml) により、新規解決時は公開から 7 日未満のバージョンを候補から外します。直接依存と間接依存の両方が対象です。

更新後は `pnpm check:rust` を実行します。push 前と [Rust CI](../.github/workflows/src-tauri.yml) でも同じ検査をビルド前に行います。

1. [ロックファイルの検査](rust/cooldown.py) は既存の Cargo.lock も対象にします。crates.io のインデックスにある公開日時から UTC で 168 時間以上が経過し、チェックサムが一致することを確認します。ローカルのパス依存には公開日時がないため対象外です。公開日時を取得できない場合やチェックサムが一致しない場合は失敗します。
2. `cargo audit` は RustSec の既知の脆弱性と公開取り下げを検査します。
3. `cargo deny` は [許可ライセンス・バージョン指定・取得元](../src-tauri/deny.toml) を検査します。外部依存は crates.io のみ許可し、ワイルドカード指定を拒否します。異なるバージョンの重複は警告です。

検査には RustSec と crates.io への接続が必要です。通信エラーが出た場合は接続を確認し、同じコマンドを再実行してください。CI と Linux Dev Container では [導入スクリプト](rust/install-tools.sh) が各ツールの公式配布物を固定バージョンで取得し、SHA-256 を照合してから配置します。

## 外部への公開と自動マージ

初期設定では公開と自動マージを行いません。下記は GitHub のリポジトリ変数で、必要な機能だけを有効にできます。設定値に機密情報を入れません。

| 変数を true にした場合 | 前提と動作 |
| --- | --- |
| `ENABLE_PR_EXPLAIN` | gh-pages のルートを Pages の公開元に設定し、解説と一覧を公開。Storybook とは独立しています。無効時も同一リポジトリの通常 PR では変更の地図を Actions の成果物に保存します。 |
| `ENABLE_STORYBOOK_PAGES` | Story を追加し、同じ Pages 公開元を準備してから有効化。main のカタログ、PR プレビューと画像差分を扱い、承認は visual-approved ラベルと比較対象を照合します。 |
| `ENABLE_RECORD_AUTO_MERGE` | GitHub の自動マージと main の必須チェックを設定してから有効化。対象は振り返りの記録だけを変更する PR です。通常 PR は手動でマージします。 |

公開前に解説本文、コード例、画像、クイズに個人名・メールアドレス、端末のパス、実データ、秘密情報が入っていないか確認します。ラベルは初回の main 反映後に [Issue labels](../.github/workflows/issue-labels.yml) が不足分を作成します。ブランチ保護や Pages の設定は自動変更しません。

## 移植元

- [spec-composer](https://github.com/DIO0550/spec-composer/tree/536e8724070ba94c8b424d21ac1d2e8bccb8f7c3f3ce6f07a894b896cc21ec66) の開発手順、フック、CI、共通型、テストと規約を移植し、同リポジトリの #103、#105、#107 の実操作検証、infra、PR 解説の変更も取り込みました。[ライセンス](../LICENSE-spec-composer)
- [design-composer](https://github.com/DIO0550/design-composer/tree/caf5a7dd7e2d43d6f6fc025b2f64732ae6ab91ca) の Rust 検査、Gherkin 言語検査、先行テストの保護を移植しました。[ライセンス](../LICENSE-design-composer)

移植に伴い、各設定、規約、検査対象、評価の入力、検証手順を ML Composer に合わせて変更しました。移植元の判例や過去の番号は参考事例です。このリポジトリでの実測記録は新たに蓄積します。
