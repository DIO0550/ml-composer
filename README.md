# ML Composer

手元のデータでモデルを学習し、設定の違いと評価結果を比較するデスクトップアプリの仕様書です。Rustでの学習処理と、Tauri・Reactによる画面を計画しています。

## 仕様書の読み方

リポジトリを取得し、[目次](docs/spec/index.html) をブラウザで開いてください。ビルドやサーバーの起動は不要です。HTMLを同じフォルダに置くと、ページ間を移動できます。

| 用途 | 確認できること |
| --- | --- |
| [実験管理](docs/spec/01-experiments.html) | データ、履歴、保存と再開 |
| [Whisper](docs/spec/02-whisper.html) | 録音、正解文、追加学習と誤り分析 |
| [LLM](docs/spec/03-llm.html) | 小型GPTの学習、LoRAと生成結果の比較 |
| [表データ](docs/spec/04-tabular.html) | パラメーター探索と結果比較 |
| [画像分類](docs/spec/05a-image-classification.html) | 部品ごとの分割、傷の見落としと誤検出 |
| [文章分類](docs/spec/05b-text-classification.html) | 問い合わせの分類、人が確認する条件 |
| [時系列予測](docs/spec/05c-time-series.html) | 欠測、過去だけを使った検証、予測の比較 |
| [サンドボックス](docs/spec/06-sandbox.html) | 権限分離、実行前の検査とリソース管理 |
| [システム設計](docs/spec/07-architecture.html) | 技術候補と実装の範囲 |
| [Rust実測結果](docs/spec/08-rust-results.html) | 小規模なCPU検証の条件と結果 |
| [受け入れ条件](docs/spec/09-acceptance.html) | 製品で確認する52件の条件 |

現在は仕様書と操作見本の段階です。HTML内の値は説明用で、ブラウザ上での学習やファイル保存は行いません。画像分類・文章分類・時系列予測の学習と、macOS上での隔離・Metalによる実行は未検証です。
