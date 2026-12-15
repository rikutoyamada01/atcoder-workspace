# Changelog

All notable changes to the AtCoder Workspace extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.9.0] - 2026-12-15

### Added
- **ダークモード機能（VS Code Dark+ ベース）**: AtCoder サイト全体（`https://atcoder.jp/*`）・Monaco エディタ（ツールバー・テスト結果コンソール含む）・設定画面を一貫した目に優しいダークパレットに対応（[#38](https://github.com/rikutoyamada01/atcoder-workspace/issues/38)）
- **テーマ設定 & 即時反映**: 設定画面「一般設定」タブにカラーテーマ選択（`ライト` / `ダーク` / `自動 (OS設定に連動)`）と「AtCoder ページのダークモード」個別ON/OFFトグルを追加し、リロードなしで即時反映
- **白画面フラッシュ（FOUC）防止 & 視認性配慮**: `document_start` でのテーマ適用、問題文の透過図表保護、提出ソースコード（`prettyprint`）・順位表・レーティング色の暗背景向け最適化を実装

## [1.8.2] - 2026-11-01

### Added
- feat(editor): Codonデフォルトテンプレートの簡略化とMonaco autoIndentのadvanced化 ([#35](https://github.com/rikutoyamada01/atcoder-workspace/pull/35))
- feat: add Codon language support ([#34](https://github.com/rikutoyamada01/atcoder-workspace/pull/34))

### Fixed
- refactor(editor): 言語判定とスニペットインポートの辞書ルックアップ化（部分一致誤爆の解消） ([#36](https://github.com/rikutoyamada01/atcoder-workspace/pull/36))

## [1.8.1] - 2026-10-18

### Added
- feat(seo): support OAuth 2.0 refresh token flow in seo-pdca-audit.js ([#26](https://github.com/rikutoyamada01/atcoder-workspace/pull/26))
- feat(seo): add automated GSC/SEO/AEO PDCA pipeline and Search Console verification ([#25](https://github.com/rikutoyamada01/atcoder-workspace/pull/25))

### Fixed
- fix(editor): エディタのカーソルが白くなり背景と同化して見えなくなる問題を修正 ([#32](https://github.com/rikutoyamada01/atcoder-workspace/pull/32))
- fix(security): エディタ・コンテンツ間のランタイムPort通信境界強化およびOptions画面の属性エスケープ修正 ([#30](https://github.com/rikutoyamada01/atcoder-workspace/pull/30))
- fix(editor): テスト実行時・結果画面でカスタムテストケースUIが消失する問題を修正 ([#28](https://github.com/rikutoyamada01/atcoder-workspace/pull/28))

## [1.8.0] - 2026-10-12

### Added
- **カスタムテストケース追加機能**: 問題ごとに自作テストケース（入力・期待出力）をローカル保存・編集・削除し、サンプルケースと一括テスト実行できる機能を追加
- **学習ダッシュボード＆エラー傾向分析**: 設定画面にタブUIを導入し、自力AC/解説AC比率、解法・原因タグ集計ランキング、コンテスト別進捗テーブルを追加
- **AtCoder 32言語サポートの拡張**: 設定画面のテンプレート・自作スニペット管理、Monaco エディタのシンタックスハイライト、提出コード自動取得を AtCoder 主要・人気の 32 言語へ全面拡張
- **拡張機能更新・切断検知と安全なリロード案内**: `Extension context invalidated` 検知時のリロード案内バナー表示および `localStorage` への自動コード退避・復元機能を追加
- **ライセンスおよびサードパーティ通知の明記**: `license-trace` による依存ライブラリのライセンス解析と `THIRD_PARTY_LICENSES.md` の同梱・配布設定

### Fixed
- **fix: エディタ格納時の問題領域背景色・シャドウ消失の修正 (#21)** ([#22](https://github.com/rikutoyamada01/atcoder-workspace/pull/22))
- **タグ選択時にタグ一覧が表示されない不具合の修正**: コンソール再生成時のタグチップ描画スキップ解消とフェイルセーフ処理の追加
- **リリースノート（Changelog）の非同期読み込み競合の修正**: `initChangelog` の Promise 管理化によりモーダル本文が空になる不具合を解消

### Changed
- **docs: Git-flowブランチ戦略・Issueライフサイクル規約・セキュリティポリシーの制定** ([#23](https://github.com/rikutoyamada01/atcoder-workspace/pull/23))
- **開発ロードマップ更新**: `customtest`（カスタムテストケース追加）および `dashboard`（学習ダッシュボード）を実装済（COMPLETED）に更新

## [1.7.2] - 2026-08-03

### Fixed
- **📦 リリースビルドの ZIP 空・破損問題の修正**: CI (Linux) 上での ZIP パッケージ作成コマンドを標準 `zip -r` へ置換し、Windows 展開ウィザードで空/破損と判定される問題を完全解消。
- **🚀 自動リリースワークフローのトリガー最適化**: `package.json` のバージョン変更時にもリリースが正しくトリガーされるよう CI 条件を更新。

## [1.7.1] - 2026-08-03

### Fixed
- **🏷️ タグ選択ボタンのイベントバインド修正**: テスト実行やコンソール再描画により DOM が再生成された際、「タグを選択」ボタンが反応しなくなる不具合を修正。DOM 再生成時にもイベントリスナーが確実に再バインドされる構造へ修正。

## [1.7.0] - 2026-07-31

### Added
- **📝 学習ノート & 🏷️ タグ機能**: コンソール領域で問題ごとの解法メモやタグ（`二分探索`, `DP`, `コーナーケース` 等）をローカル保存・管理できる機能を追加
- **↕️ ターミナルパネルのドラッグリサイズ機能**: コンソールヘッダー（「テスト結果」領域）を上下にドラッグすることでターミナルの高さを自在に調整・サイズを自動保存可能に改善
- **📐 補足メモテキストエリアの高さ自動伸縮**: 補足メモの入力内容・行数に応じてテキストエリアの高さを自動で最適なサイズへ伸縮する機能を追加
- **🏷️ タグのハイパーリンク機能**: `🏷️ タグ:` ラベルホバー時に下線が表示され、クリックで直感的に『競プロ用語解説ガイド』が開く連携を追加
- **🏷️ 新規プリセット原因タグ `#型キャスト・精度`**: 整数除算の切り捨てや double 型の精度誤差用のプリセット原因タグを追加
- **🚀 GitHub Actions 自動デプロイ**: master ブランチへのプッシュで `pages/` を自動デプロイする CI/CD パイプラインを統合

### Fixed
- **⚡ AtCoder テストランナーの HTTP 429 (Rate Limit) エラー回避**: リクエスト間隔の最適化、`Retry-After` ヘッダー対応および指数バックオフ付き自動再試行機能（最大3回）を導入し、テスト実行時のアクセス制限エラーを防止
- **📜 コンソールの自動スクロール制御の改善**: サンプルテスト判定時（AC/WA）にコンソール領域が毎回最下部へ強制自動スクロールされる挙動を解除し、選択中のスクロール位置を維持可能に修正
- **🌐 学習ノート領域の多言語 (i18n) サポート修正**: 動的 DOM 生成時のタグ名・説明キーの不一致を修正し、多言語表示を適正化

### Changed
- Web サイトの階層構造を `pages/` ディレクトリ配下に完全整理・一元化
- MathJax v3 を組み込み、数式 (LaTeX) の描画品質を向上

### 📚 New Articles & Guides (新着記事)
- 🔢 [「小数で解くな、整数で解け！」競プロにおける浮動小数点数・切り捨て罠の完全回避ガイド](https://rikutoyamada01.github.io/atcoder-workspace/article/integerization-tips.html)
- 🎯 [灰レーティング脱出！茶色になるまでに絶対に押さえるべき解法 & 実践Tips](https://rikutoyamada01.github.io/atcoder-workspace/article/gray-to-brown-tips.html)
- 📖 [競プロ初心者向け アルゴリズム & 用語解説ガイド](https://rikutoyamada01.github.io/atcoder-workspace/article/glossary.html)
- 🧮 [計算量・TLEシミュレーター & 10⁸の壁突破ガイド](https://rikutoyamada01.github.io/atcoder-workspace/article/complexity.html)

## [1.6.4] - 2026-07-21

### Changed
- Editor（問題ページ内ワークスペース）から不要な通知バナーおよび What's New ボタンを撤去して UI を本来のシンプルさに還元
- 拡張機能の設定画面（Options ページ）へ未読通知バナーを統合し、アップデート時に自動で設定画面が開き目立つバナーからリリースノートを確認できる仕様に変更

## [1.6.3] - 2026-07-21

### Fixed
- リリースノート切り出し用スクリプト (`scripts/get-release-notes.js`) および `CHANGELOG.md` がリポジトリ追跡対象に含まれていなかった不具合を修正

## [1.6.2] - 2026-07-21

### Added
- リリースノート表示機能（AtCoder Workspace ページおよび設定画面から最新情報と過去のバージョン履歴を閲覧可能）
- `CHANGELOG.md` から GitHub Release 本文を自動生成する CI パイプラインを統合

### Fixed
- CI のコードフォーマット（Prettier）不整合を修正

## [1.6.1] - 2026-07-21

### Fixed
- ページ遷移後に正しい問題に対して AC ステータスが割り当てられない不具合を修正
- 再提出時に解説 AC などのステータスが自己 AC で上書きされないよう保護を強化
- ページ遷移時にもコンソールのジャッジ結果が維持されるよう sessionStorage 保持機能を追加
- 高コントラストモードでのカーソル視認性向上と Monaco エディタ用カーソルセレクタの調整
- X (旧Twitter) 共有リンクの遷移先を Chrome ストアではなく提出詳細ページへ変更

### Added
- オプションページでの問題ステータスフィルタリング（すべて、Self AC、Editorial AC）機能
- ホバー時に下線が表示されるコンテスト/問題リンクのスタイル調整

## [1.6.0] - 2026-07-12

### Added
- AC ステータス管理機能（Self AC / Editorial AC の識別・記録機能）
- オプションページでの問題解決ステータスのリアルタイム同期と一覧表示
- 機能概要およびロードマップ/プレゼンテーション資料のアップデート

## [1.5.0] - 2026-06-27

### Added
- 言語別カスタムテンプレート＆コードスニペットのライブラリ機能
- テンプレート自動展開と設定同期処理の向上

## [1.4.3] - 2026-06-27

### Added
- Monaco エディタの多言語動的サポートおよびリアルタイム設定同期機能

## [1.4.0] - 2026-06-20

### Added
- Cloudflare Turnstile 判定回避機能と浮動 UI 連携
- テストランナー機能とサンプルケース並列実行の安定化
