# Quick Translator

VRChat向けの常時最前面翻訳オーバーレイ。入力したテキストをClaude (Anthropic API) / ChatGPT (OpenAI API) / ローカルLLM (OpenAI互換API) のいずれかで翻訳し、VRChatのOSC ChatboxへUDPで送信します。

Electron + React + TypeScript + shadcn/ui + Framer Motion + Anthropic SDK + OpenAI SDK + node-osc で構築しています。

## セットアップ

```bash
npm install
npm run dev
```

`npm run dev` でウィジェットが画面右上に常時最前面表示されます。テキストを入力してEnter(または送信ボタン)を押すと、選択した翻訳エンジンで翻訳された結果がVRChatのChatboxに送信されます。

VRChat側で **Action Menu > Options > OSC > Enabled** を有効にしておく必要があります(受信ポート既定値: `9000`)。

歯車アイコンから設定パネルを開き、翻訳エンジン (Anthropic / ChatGPT / Local LLM) とAPIキー、モデル、翻訳元/翻訳先言語、カスタムプロンプトを設定してください。

## 翻訳エンジン

| エンジン | 説明 |
| --- | --- |
| Anthropic (Claude) | Anthropic APIキーとモデル (Claude Sonnet/Haiku/Opus) を指定 |
| OpenAI (ChatGPT) | OpenAI APIキーとモデル (GPT-5.1/GPT-4.1/GPT-4o系) を指定 |
| Local LLM | Ollama / LM Studio / vLLM などOpenAI互換APIを提供するローカルサーバーのエンドポイントURLとモデル名を指定 (APIキーはサーバー側の要件に応じて任意) |

## 設定ファイル

| ファイル | 用途 |
| --- | --- |
| `%APPDATA%\Harukoto Project\config.yml` | `anthropic_api_key` / `openai_api_key` / `local_api_key` (Harukoto Project配下の他アプリと共通) |
| `%APPDATA%\Harukoto Project\Quick Translator\config.yml` | `provider` / `source` / `target` / `prompt` / `model` / `localBaseUrl` / `localModel` (このアプリ専用) |

いずれも保存時は変更されたキーのみを上書きし、既存の他キーは保持されます。

対応言語: `ja` (日本語) / `en` (English) / `ko` (한국어) / `zh` (中文)

## スクリプト

| コマンド | 説明 |
| --- | --- |
| `npm run dev` | 開発モードで起動 |
| `npm run build` | 本番用にビルド (`out/`) |
| `npm run build:win` | アイコン生成 + ビルド + Windows用インストーラ (NSIS) を`release/`に出力 |
| `npm run release:win` | ビルド後、GitHub Releasesへ公開 (自動更新用。`GH_TOKEN` が必要) |
| `npm run typecheck` | 型チェック |

## 自動更新

パッケージ版では起動時に GitHub Releases を確認し、新しいバージョンがあればバックグラウンドでダウンロードします。

- ダウンロード完了時にデスクトップ通知が出ます (クリックで再起動して適用)
- トレイメニュー、または設定パネル下部から手動で「更新を確認」できます
- 終了時にもダウンロード済みの更新があれば自動でインストールされます

リリース手順:

1. `package.json` の `version` を上げる (例: `1.0.0`)
2. 環境変数 `GH_TOKEN` に GitHub Personal Access Token (`repo` 権限) を設定
3. `npm run release:win` を実行

公開リポジトリであれば、利用者側にトークンは不要です。

## 常駐について

ウィンドウを閉じてもタスクトレイに常駐します。完全に終了するには、トレイアイコンを右クリックして「終了」を選択してください。
