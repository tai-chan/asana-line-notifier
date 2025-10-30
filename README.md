# 📋 Asana Description to LINE

Asanaのタスク説明欄をワンクリックでLINEグループに送信するシンプルなChrome拡張機能です。

## 🚀 機能

- **ワンクリック送信**: Asanaの説明欄をワンクリックでLINEに送信
- **タスク情報付き**: タスクタイトル、担当者、期限も一緒に送信
- **シンプル設計**: 必要最小限の機能で使いやすい
- **リアルタイム配置**: Asanaページの変更に合わせてボタンを自動配置

## 📱 使用例

あなたの想定している使用フローに完全対応：

1. **書類スキャン** → Google Drive自動アップ
2. **Gemini要約** → Asanaタスクの説明欄に貼り付け
3. **Chrome拡張** → 「📱 説明をLINEに送信」ボタンクリック ✨
4. **チーム連携** → LINEグループで即座に共有

## 🔧 セットアップ

### 1. LINE Bot設定

1. [LINE Developer Console](https://developers.line.biz/) にアクセス
2. 新しいProviderとChannelを作成（Messaging API）
3. **Channel Access Token**を取得 ✅（設定済み）
4. BotをLINEグループに招待
5. **Group ID**を取得 → 📋 [詳細手順](GROUP_ID_SETUP.md)を参照

### 2. Chrome拡張機能インストール

1. Chromeで `chrome://extensions/` を開く
2. 「デベロッパーモード」を有効化
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. このフォルダを選択

### 3. 設定

1. Chrome拡張機能のアイコンをクリック
2. LINE Bot TokenとGroup IDを入力
3. 「設定保存」をクリック
4. 「テスト通知送信」で動作確認

## 🎯 使い方

### 説明欄をLINEに送信

1. Asanaでタスクページを開く
2. タスクの説明欄に内容を記入
3. 「📱 説明をLINEに送信」ボタンをクリック
4. LINEグループに説明内容が送信されます

### ボタンの位置

- 説明欄の下に自動配置
- ページ構造によっては右上に固定表示

## 📋 送信される内容

```
（Asanaの説明欄に記入した内容がそのまま送信されます）
```

**例：**
```
会議の準備をお願いします。
資料の確認と会議室の予約をしてください。
```

**特徴：**
- 説明欄の内容のみをシンプルに送信
- 余計な情報は含まれません

## 🛠️ 技術仕様

- **Manifest Version**: 3
- **対応ブラウザ**: Chrome, Edge (Chromium版)
- **権限**: activeTab, storage
- **API**: LINE Messaging API

## 📁 ファイル構成

```
asana-line-notifier/
├── manifest.json          # 拡張機能設定
├── popup.html             # 設定UI
├── popup.css              # 設定UIスタイル
├── popup.js               # 設定UIロジック
├── content.js             # Asanaページ操作
├── styles.css             # ボタンスタイル
├── line-config.json       # LINE API設定（機密情報）
├── line-config.json.sample # 設定ファイルサンプル
├── webhook-server.js      # Group ID取得用Webhookサーバー
├── update-config.js       # 設定更新スクリプト
├── package.json           # Node.js依存関係
├── .gitignore             # Git除外設定
├── GROUP_ID_SETUP.md      # Group ID取得手順
├── SETUP_GUIDE.md         # 詳細セットアップ手順
└── README.md             # このファイル
```

## 🔒 セキュリティ

- LINE Tokenは暗号化されてChrome同期ストレージに保存
- HTTPS通信のみ使用
- 最小限の権限で動作
- **重要**: `line-config.json`は機密情報のためGit管理対象外
- Channel SecretとAccess Tokenは安全に管理してください

## 🐛 トラブルシューティング

### 送信が失敗する場合
1. LINE Bot TokenとGroup IDが正しく設定されているか確認
2. BotがLINEグループのメンバーになっているか確認
3. 説明欄に内容が記入されているか確認

### ボタンが表示されない場合
1. Asanaページを再読み込み
2. 拡張機能を一度無効化→有効化
3. 別のAsanaタスクページで確認

### 「説明欄が空です」エラー
- Asanaのタスク説明欄に内容を記入してからボタンをクリック
- 説明欄がフォーカスされていることを確認

## 💡 使用のコツ

### 効果的な説明の書き方
- **要点を明確に**: 重要な情報を最初に記載
- **箇条書き活用**: 読みやすい形式で整理
- **期限や担当を明記**: チームで共有しやすく

### チーム連携のベストプラクティス
- 定期的にタスクの進捗を共有
- 重要な決定事項や変更点をLINEで通知
- プロジェクトのマイルストーン達成時に報告

## 🔄 アップデート履歴

### v1.0.0 (2025-09-17)
- 初回リリース
- 説明欄のワンクリック送信機能
- シンプルな設定UI
- Asanaページ自動対応

## 📞 サポート

問題が発生した場合は、以下を確認してください：

1. Chrome DevToolsのConsoleでエラーメッセージを確認
2. 拡張機能の「テスト通知」で基本動作を確認
3. LINE Developer Consoleでアクセストークンの有効性を確認

## 🎉 今後の予定

- [ ] 複数のLINEグループ対応
- [ ] メッセージテンプレート機能
- [ ] 添付ファイル対応
- [ ] Slack連携オプション

---

**シンプルで効率的なAsana → LINE連携をお楽しみください！ 📋➡️📱**