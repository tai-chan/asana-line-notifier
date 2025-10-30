# 📋 Asana Description to LINE - 導入マニュアル

**Asanaの説明欄をワンクリックでLINEに送信するChrome拡張機能**

---

## 📖 目次

1. [概要](#概要)
2. [事前準備](#事前準備)
3. [LINE Bot設定](#line-bot設定)
4. [LINEグループID取得](#lineグループid取得)
5. [Chrome拡張機能のインストール](#chrome拡張機能のインストール)
6. [拡張機能の設定](#拡張機能の設定)
7. [使用方法](#使用方法)
8. [トラブルシューティング](#トラブルシューティング)

---

## 概要

この拡張機能を使うと、Asanaのタスク説明欄に書いた内容を、ワンクリックでLINEグループに送信できます。

### できること
- ✅ Asanaの説明欄をLINEに自動送信
- ✅ タスク情報（タイトル、担当者、期限）も一緒に送信
- ✅ 必要な時だけボタンを表示する機能

---

## 事前準備

### 必要なもの
- **Google Chrome ブラウザ**
- **LINEアカウント**
- **Asanaアカウント**
- **Googleアカウント**（LINE Bot設定用）

### 所要時間
- 初回設定：約30分
- 慣れれば：約10分

---

## LINE Bot設定

### ステップ1: LINE公式アカウントの作成

1. **LINE Official Account Manager**にアクセス
   - URL: https://manager.line.biz/
   - 「LINEアカウントでログイン」をクリック

2. **新規アカウント作成**
   - 「アカウント作成」をクリック
   - 以下の情報を入力：
     - **アカウント名**: `Asana通知Bot`（お好みで変更可能）
     - **メールアドレス**: あなたのメールアドレス
     - **業種**: `個人`
     - **運用目的**: `その他`
   - 「同意」をクリックして作成完了

### ステップ2: Messaging APIの有効化

1. **設定画面を開く**
   - 作成したアカウントの右上「設定」をクリック

2. **Messaging APIを有効化**
   - 左メニュー「Messaging API」をクリック
   - 「Messaging APIを利用する」をクリック
   - プロバイダーを選択して「同意する」
   - プライバシーポリシー・利用規約は空欄のまま「OK」

### ステップ3: Channel Access Tokenの取得

1. **LINE Developers Console**にアクセス
   - URL: https://developers.line.biz/console/
   - 「コンソールにログイン」をクリック

2. **トークンを発行**
   - 作成したアカウントをクリック
   - 「Messaging API設定」タブを選択
   - 下部の「チャンネルアクセストークン」で「発行」をクリック
   - **⚠️ 重要**: 表示されたトークンをコピーして保存

---

## LINEグループID取得

LINEグループに通知を送るために、グループのIDを取得する必要があります。

> **参考**: [LINEのグループIDを取得する方法 - SANANEBLOG](https://sananeblog.com/line-group-id/)

### ステップ1: Google Apps Scriptの準備

1. **新しいGoogleスプレッドシートを作成**
   - https://sheets.google.com/ にアクセス
   - 「空白」をクリックして新規作成

2. **Apps Scriptを開く**
   - メニュー「拡張機能」→「Apps Script」をクリック

3. **コードを貼り付け**
   - 既存のコードを全て削除
   - 以下のコードをコピー＆ペースト：

```javascript
// 各自のアクセストークンを設定してください
const ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN';

function doPost(e) {
 try {
   Logger.log("Received event: " + JSON.stringify(e));
   var json = JSON.parse(e.postData.contents);
   
   if (json.events && json.events.length > 0) {
     for (var i = 0; i < json.events.length; i++) {
       var event = json.events[i];
       
       if (event.type === 'message' && event.source.type === 'group') {
         var groupId = event.source.groupId;
         var replyToken = event.replyToken;
         
         Logger.log("Group ID: " + groupId);
         
         var replyMessage = "グループID: " + groupId;
         
         var options = {
           'method': 'POST',
           'headers': {
             'Content-Type': 'application/json',
             'Authorization': 'Bearer ' + ACCESS_TOKEN
           },
           'payload': JSON.stringify({
             'replyToken': replyToken,
             'messages': [{
               'type': 'text',
               'text': replyMessage
             }]
           })
         };
         
         UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', options);
       }
     }
   }
 } catch (error) {
   Logger.log("doPost内でエラー発生: " + error);
   return ContentService.createTextOutput("Error: " + error);
 }
 return ContentService.createTextOutput("OK");
}
```

4. **アクセストークンを設定**
   - 2行目の `YOUR_ACCESS_TOKEN` を、先ほど取得したChannel Access Tokenに置き換え
   - 「保存」をクリック

### ステップ2: Webアプリとして公開

1. **デプロイの設定**
   - 右上「デプロイ」→「新しいデプロイ」をクリック
   - 歯車マーク→「ウェブアプリ」を選択
   - 「アクセスできるユーザー」を「全員」に変更
   - 「デプロイ」をクリック

2. **権限の許可**
   - 「アクセスを承認」→Googleアカウントを選択
   - 「Advanced」→「Go to 無題のプロジェクト(unsafe)」
   - 「Allow」をクリック

3. **WebアプリURLをコピー**
   - 表示される「ウェブアプリURL」をコピーして保存

### ステップ3: LINE Developersでの設定

1. **Webhook URLの設定**
   - LINE Developers Console → 作成したアカウント
   - 「Messaging API設定」タブ
   - 「Webhook設定」の「編集」をクリック
   - コピーしたWebアプリURLを貼り付けて「更新」

2. **グループ参加を許可**
   - 「LINE公式アカウント機能」→「グループトーク・複数人トークへの参加を許可する」の「編集」
   - 「グループ・複数人トークへの参加を許可する」を選択

3. **応答設定**
   - 「応答メッセージ」の「編集」をクリック
   - 「Webhook」をON、「応答メッセージ」をOFF

### ステップ4: グループIDの取得

1. **Botをグループに招待**
   - LINEアプリで通知したいグループを開く
   - 右上メニュー→「招待」
   - 作成したBotアカウントを検索して招待

2. **グループIDを取得**
   - グループで何かメッセージを送信（例：「テスト」）
   - BotからグループIDが返信される
   - **⚠️ 重要**: このIDをコピーして保存

3. **Webアプリの削除**（セキュリティのため）
   - Apps Scriptに戻る
   - 「デプロイを管理」→「デプロイメントをアーカイブ」
   - 「アーカイブ」をクリック

---

## Chrome拡張機能のインストール

### ステップ1: 拡張機能ファイルのダウンロード

配布された `asana-line-notifier` フォルダを任意の場所に保存してください。

### ステップ2: Chrome拡張機能の有効化

1. **Chrome拡張機能ページを開く**
   - Chromeで `chrome://extensions/` にアクセス

2. **デベロッパーモードを有効化**
   - 右上の「デベロッパーモード」をONにする

3. **拡張機能を読み込み**
   - 「パッケージ化されていない拡張機能を読み込む」をクリック
   - `asana-line-notifier` フォルダを選択
   - 「フォルダーを選択」をクリック

4. **インストール完了を確認**
   - 「📋 Asana Description to LINE」が表示されることを確認

---

## 拡張機能の設定

### ステップ1: 設定画面を開く

1. **拡張機能アイコンをクリック**
   - Chromeの右上にある拡張機能アイコン（📋）をクリック

### ステップ2: LINE情報を入力

1. **LINE Bot Token**
   - 先ほど取得したChannel Access Tokenを貼り付け

2. **LINE Group ID**
   - 先ほど取得したグループIDを貼り付け

3. **設定を保存**
   - 「💾 設定保存」をクリック

### ステップ3: 動作確認

1. **テスト通知**
   - 「📤 テスト通知送信」をクリック
   - LINEグループにテストメッセージが届くことを確認

2. **ステータス確認**
   - 「🟢 設定完了 - 通知可能」と表示されることを確認

---

## 使用方法

### 方法1: ポップアップから直接送信

1. **Asanaでタスクを開く**
   - 送信したいタスクの詳細ページを開く
   - 説明欄に内容を記入

2. **拡張機能から送信**
   - Chrome右上の拡張機能アイコン（📋）をクリック
   - 「📤 説明をLINEに送信」をクリック

### 方法2: 一時的にボタンを表示

1. **送信ボタンを表示**
   - 拡張機能アイコンをクリック
   - 「📱 送信ボタン表示/非表示」をクリック

2. **Asanaページで送信**
   - Asanaページに「📱 説明をLINEに送信」ボタンが表示される
   - ボタンをクリックして送信

3. **ボタンを非表示**
   - 再度「📱 送信ボタン表示/非表示」をクリックして非表示

### 送信される内容

```
（ここに説明欄の内容がそのまま表示されます）
```

**例：**
```
会議の議事録を作成してください。
以下の点を含めてください：
- 参加者一覧
- 決定事項
- 次回アクション
```

**特徴：**
- ✅ 説明欄の内容のみをシンプルに送信
- ✅ 余計な情報（日時、リンクなど）は含まれません
- ✅ 書いた内容がそのままLINEに届きます

---

## トラブルシューティング

### 「設定が完了していません」エラー

**原因**: LINE Bot TokenまたはGroup IDが正しく設定されていない

**解決方法**:
1. 拡張機能の設定画面を確認
2. TokenとGroup IDを再入力
3. 「設定保存」をクリック

### 「説明欄が空です」エラー

**原因**: Asanaの説明欄に内容が記入されていない

**解決方法**:
1. Asanaのタスク詳細ページを開く
2. 説明欄に送信したい内容を記入
3. 再度送信を試行

### 「LINE API エラー」

**原因**: Channel Access TokenまたはGroup IDが無効

**解決方法**:
1. LINE Developer Consoleでトークンの有効性を確認
2. グループにBotが招待されているか確認
3. Group IDを再取得

### ボタンが表示されない

**原因**: Asanaページの読み込みが完了していない

**解決方法**:
1. Asanaページを再読み込み
2. 拡張機能を一度無効化→有効化
3. 別のAsanaタスクページで確認

### Chrome拡張機能が動作しない

**原因**: 拡張機能の権限が不足している

**解決方法**:
1. `chrome://extensions/` を開く
2. 「Asana Description to LINE」の「詳細」をクリック
3. 「サイトアクセス」が「クリックされた場合」になっていることを確認

---

## サポート情報

### 動作環境
- **ブラウザ**: Google Chrome（最新版推奨）
- **対応サイト**: https://app.asana.com/*

### セキュリティについて
- LINE TokenとGroup IDはChromeの同期ストレージに暗号化されて保存されます
- 通信は全てHTTPS接続で行われます
- 最小限の権限のみで動作します

### よくある質問

**Q: 複数のLINEグループに送信できますか？**
A: 現在は1つのグループのみ対応しています。複数グループ対応は今後のアップデートで予定しています。

**Q: Slackにも送信できますか？**
A: 現在はLINEのみ対応していますが、今後Slack対応も検討しています。

**Q: 他の人と共有できますか？**
A: はい。このマニュアルと拡張機能ファイルを共有することで、他の方にも使用していただけます。

---

**🎉 設定完了！効率的なAsana→LINE連携をお楽しみください！**
