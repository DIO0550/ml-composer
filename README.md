# ML Composer

入力データ、タスク、前処理、モデル、学習方法、評価指標、出力形式を組み合わせて実験するデスクトップアプリの仕様書です。Rustでの学習処理と、Tauri・Reactによる画面を計画しています。

## 仕様書の読み方

[自由に構成する](docs/spec/01-experiments.html#compose)場合も、[テンプレート](docs/spec/01-experiments.html#templates)から始める場合も同じ設定を編集します。例えば問い合わせ分類を選び、本文列やラベルを変えると、レビューの感情分類にも使えます。使える組み合わせはデータの型や手法、実行環境から判定します。

リポジトリを取得し、[目次](docs/spec/index.html) をブラウザで開いてください。ビルドやサーバーの起動は不要です。HTMLを同じフォルダに置くと、ページ間を移動できます。

| 用途 | 確認できること |
| --- | --- |
| [実験管理](docs/spec/01-experiments.html) | データ、履歴、保存と再開 |
| [Whisper](docs/spec/02-whisper.html) | 録音、正解文、追加学習と誤り分析 |
| [LLM](docs/spec/03-llm.html) | 小型GPTの学習、LoRAと生成結果の比較 |
| [表データ](docs/spec/04-tabular.html) | パラメーター探索と結果比較 |
| [画像分類](docs/spec/05-image-classification.html) | 任意のクラスと分割単位、対象クラスの見落としと誤検出 |
| [文章分類](docs/spec/06-text-classification.html) | 任意のラベルへの分類、人が確認する条件 |
| [時系列予測](docs/spec/07-time-series.html) | 対象と間隔の指定、欠測、過去だけを使った検証 |
| [サンドボックス](docs/spec/08-sandbox.html) | 権限分離、実行前の検査とリソース管理 |
| [システム設計](docs/spec/09-architecture.html) | 技術候補と実装の範囲 |
| [Rust実測結果](docs/spec/10-rust-results.html) | 小規模なCPU検証の条件と結果 |
| [受け入れ条件](docs/spec/11-acceptance.html) | 11分類64件の条件と組み合わせの検証 |
| [モデルの書き出し](docs/spec/12-model-export.html) | 出力可否と再読込、Swift での検証、商品名候補を扱う例 |

現在は仕様書と操作見本の段階です。HTML内の値は説明用で、ブラウザ上での学習やファイル保存は行いません。画像分類・文章分類・時系列予測の学習と、macOS上での隔離・Metalによる実行は未検証です。

## 開発環境

[開発ガイド](harness/README.md) にセットアップ、検査の実行方法、CI と公開設定をまとめています。[実装規約](AGENTS.md) は TypeScript と Rust の両方に適用します。

### シナリオとステップ定義の規約

- `e2e/features/` に機能ごとのシナリオを置きます。Gherkin のキーワードは英語、シナリオ名と各ステップの文は日本語で書きます。
- 前提、操作、観測を `e2e/steps/given/`、`e2e/steps/when/`、`e2e/steps/then/` に分け、ブラウザはシナリオごとに新しいページで開きます。
- [サンドボックスの例](e2e/features/sandbox.feature) は HTML 操作見本の境界値を検査します。実際の OS の隔離や学習器は別途検証します。
