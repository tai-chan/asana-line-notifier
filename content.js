// Content script for Asana Description to LINE
class AsanaDescriptionSender {
    constructor() {
        this.sendButton = null;
        this.lineToken = null;
        this.lineGroupId = null;
        
        this.init();
    }

    async init() {
        console.log('🚀 Asana Description to LINE が開始されました');
        
        // 設定を読み込み
        await this.loadSettings();
        
        // ページ変更時の再配置（ボタン作成は拡張機能ボタンクリック時のみ）
        this.setupPageChangeDetection();
        
        // メッセージリスナーを設定
        this.setupMessageListener();
    }

    async loadSettings() {
        try {
            const settings = await chrome.storage.sync.get([
                'lineToken',
                'lineGroupId'
            ]);
            
            this.lineToken = settings.lineToken;
            this.lineGroupId = settings.lineGroupId;
            
            console.log('📋 設定読み込み完了:', { 
                hasToken: !!this.lineToken,
                hasGroupId: !!this.lineGroupId 
            });
        } catch (error) {
            console.error('❌ 設定読み込みエラー:', error);
        }
    }

    createSendButton() {
        // 既存のボタンを削除
        const existingButton = document.getElementById('asana-description-sender-btn');
        if (existingButton) {
            existingButton.remove();
        }

        // 送信ボタンを作成
        this.sendButton = document.createElement('div');
        this.sendButton.id = 'asana-description-sender-btn';
        this.sendButton.className = 'asana-description-sender-button';
        this.sendButton.innerHTML = `
            <button class="sender-btn" id="sendDescriptionToLine">
                📱 説明をLINEに送信
            </button>
            <div class="sender-status">
                ${(this.lineToken && this.lineGroupId) ? '🟢 設定済み' : '🔴 設定が必要'}
            </div>
        `;

        // ボタンイベントを設定
        this.sendButton.addEventListener('click', (e) => {
            if (e.target.id === 'sendDescriptionToLine') {
                this.sendDescriptionToLine();
            }
        });

        // ページに追加
        this.insertSendButton();
    }

    insertSendButton() {
        // Asanaの説明欄周辺に配置
        const insertionPoints = [
            '.SingleTaskPane-body .TaskPane-description',
            '.TaskPane-body .TaskPane-description',
            '.SingleTaskPane-body',
            '.TaskPane-body',
            '.SingleTaskPaneToolbar',
            '.TaskPaneToolbar'
        ];

        let inserted = false;
        for (const selector of insertionPoints) {
            const target = document.querySelector(selector);
            if (target && !inserted) {
                // 説明欄の後に配置
                if (selector.includes('description')) {
                    target.parentNode.insertBefore(this.sendButton, target.nextSibling);
                } else {
                    target.appendChild(this.sendButton);
                }
                inserted = true;
                console.log('✅ 送信ボタンを配置:', selector);
                break;
            }
        }

        if (!inserted) {
            // フォールバック：右上に固定配置
            document.body.appendChild(this.sendButton);
            this.sendButton.style.position = 'fixed';
            this.sendButton.style.top = '20px';
            this.sendButton.style.right = '20px';
            this.sendButton.style.zIndex = '10000';
            console.log('⚠️ フォールバック配置を使用');
        }
    }

    async sendDescriptionToLine() {
        try {
            console.log('🚀 sendDescriptionToLine が呼び出されました');
            
            // ボタンが存在する場合のUI更新
            const button = document.getElementById('sendDescriptionToLine');
            if (button) {
                button.disabled = true;
                button.textContent = '📤 送信中...';
            }

            // 設定を再読み込み
            await this.loadSettings();
            console.log('📋 設定確認:', { hasToken: !!this.lineToken, hasGroupId: !!this.lineGroupId });

            if (!this.lineToken || !this.lineGroupId) {
                throw new Error('LINE設定が完了していません。拡張機能の設定画面で設定してください。');
            }

            // タスク情報を抽出
            const taskInfo = this.extractTaskInfo();
            console.log('📋 抽出されたタスク情報:', taskInfo);
            
            if (!taskInfo.description || !taskInfo.description.trim()) {
                throw new Error('説明欄が空です。送信する内容がありません。');
            }

            // メッセージを構築
            const message = this.buildMessage(taskInfo);
            console.log('📝 構築されたメッセージ:', message.substring(0, 100) + '...');
            console.log('📝 改行文字の詳細:', JSON.stringify(message.substring(0, 200)));

            // LINE APIに送信
            await this.sendLineMessage(message);
            console.log('✅ LINE送信完了');
            
            // 通知履歴を保存
            await this.saveNotificationHistory(taskInfo.title, message);
            
            if (button) {
                button.textContent = '✅ 送信完了';
                setTimeout(() => {
                    button.textContent = '📱 説明をLINEに送信';
                    button.disabled = false;
                }, 2000);
            }

        } catch (error) {
            console.error('❌ LINE送信エラー:', error);
            
            const button = document.getElementById('sendDescriptionToLine');
            if (button) {
                button.textContent = '❌ 送信失敗';
                button.disabled = false;
                
                setTimeout(() => {
                    button.textContent = '📱 説明をLINEに送信';
                }, 3000);
            }
            
            // エラーを再スローして上位でキャッチできるようにする
            throw error;
        }
    }

    extractTaskInfo() {
        const taskInfo = {
            title: '',
            description: '',
            assignee: '',
            dueDate: '',
            project: '',
            url: window.location.href
        };

        // タスクタイトル
        const titleSelectors = [
            '.SingleTaskPaneToolbar .TaskPaneToolbar-taskName textarea',
            '.TaskPaneToolbar-taskName textarea',
            'h1[data-testid="task-name"]',
            '.TaskPane-titleRow textarea',
            '.TaskPane-titleRow input'
        ];
        
        for (const selector of titleSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                taskInfo.title = element.value || element.textContent || element.innerText || '';
                if (taskInfo.title.trim()) break;
            }
        }

        // タスク説明（メイン機能） - より広範囲なセレクターで検索
        const descriptionSelectors = [
            // 新しいAsana UI用
            '[data-testid="task-description-content"]',
            '[data-testid="task-description"] .DraftEditor-root',
            '[data-testid="task-description"] div[contenteditable="true"]',
            
            // 従来のAsana UI用
            '.TaskPane-description .DraftEditor-root',
            '.TaskPane-description [data-testid="task-description"]',
            '.RichTextEditor-root',
            '.TaskPane-description .RichTextEditor-editor',
            '.TaskPane-description div[contenteditable="true"]',
            '.TaskPane-description textarea',
            
            // より汎用的なセレクター
            '.TaskPane-body .DraftEditor-root',
            '.SingleTaskPane-body .DraftEditor-root',
            'div[contenteditable="true"]',
            '.description-editor',
            '.description-content',
            
            // 最後の手段：説明セクション全体から抽出
            '.TaskPane-description',
            '.task-description'
        ];
        
        console.log('🔍 説明欄を検索中...');
        
        for (let i = 0; i < descriptionSelectors.length; i++) {
            const selector = descriptionSelectors[i];
            const elements = document.querySelectorAll(selector);
            
            console.log(`セレクター ${i + 1}: ${selector} - ${elements.length}個の要素を発見`);
            
            for (let j = 0; j < elements.length; j++) {
                const element = elements[j];
                
                // 複数の方法でテキストを取得して最適なものを選択
                let texts = [];
                
                // 方法1: innerTextを使用（レンダリング結果に基づく、改行を保持）
                if (element.innerText) {
                    texts.push({
                        method: 'innerText',
                        text: element.innerText,
                        lineCount: (element.innerText.match(/\n/g) || []).length
                    });
                }
                
                // 方法2: textContentを使用（HTMLタグは除去）
                if (element.textContent) {
                    texts.push({
                        method: 'textContent',
                        text: element.textContent,
                        lineCount: (element.textContent.match(/\n/g) || []).length
                    });
                }
                
                // 方法3: HTMLから改行を手動変換
                if (element.innerHTML) {
                    let htmlText = element.innerHTML
                        .replace(/<br\s*\/?>/gi, '\n')  // <br>タグを改行に変換
                        .replace(/<div[^>]*>/gi, '\n')  // <div>の開始を改行に変換
                        .replace(/<\/div>/gi, '')       // </div>を削除
                        .replace(/<p[^>]*>/gi, '\n')    // <p>の開始を改行に変換
                        .replace(/<\/p>/gi, '')         // </p>を削除
                        .replace(/<[^>]*>/g, '')        // その他のHTMLタグを削除
                        .replace(/&nbsp;/g, ' ')        // &nbsp;をスペースに変換
                        .replace(/^\n+/, '')            // 先頭の改行を削除
                        .trim();
                    
                    texts.push({
                        method: 'innerHTML (converted)',
                        text: htmlText,
                        lineCount: (htmlText.match(/\n/g) || []).length
                    });
                }
                
                // 方法4: valueプロパティ（input/textarea用）
                if (element.value) {
                    texts.push({
                        method: 'value',
                        text: element.value,
                        lineCount: (element.value.match(/\n/g) || []).length
                    });
                }
                
                // 全ての方法を試行してログ出力
                console.log(`  要素 ${j + 1} の取得方法比較:`);
                texts.forEach((item, index) => {
                    console.log(`    ${index + 1}. ${item.method}: 文字数=${item.text.length}, 改行数=${item.lineCount}`);
                    console.log(`       内容: "${item.text.substring(0, 30)}${item.text.length > 30 ? '...' : ''}"`);
                });
                
                // 最も適切な方法を選択（改行数が適度で、内容が完全なもの）
                let bestText = texts.reduce((best, current) => {
                    // textContentは改行が失われるため除外
                    if (current.method === 'textContent' && current.lineCount === 0 && texts.some(t => t.lineCount > 0)) {
                        return best;
                    }
                    
                    // innerHTML (converted)を優先（HTMLから正確に変換）
                    if (current.method === 'innerHTML (converted)' && current.text.trim()) {
                        return current;
                    }
                    
                    // bestがinnerTextで改行が多すぎる場合、より適切なものを選択
                    if (best.method === 'innerText' && best.lineCount > current.lineCount * 2 && current.lineCount > 0) {
                        return current;
                    }
                    
                    // 従来のロジック：改行数が多い方を選択
                    if (current.lineCount > best.lineCount) return current;
                    if (current.lineCount === best.lineCount && current.text.length > best.text.length) return current;
                    return best;
                }, texts[0] || { text: '', method: 'none', lineCount: 0 });
                
                let text = bestText.text;
                console.log(`    ✅ 選択: ${bestText.method} (改行数: ${bestText.lineCount})`);
                
                // 最後の手段: 子要素を個別に処理して改行を復元
                if (text.trim() && (text.match(/\n/g) || []).length === 0 && element.children.length > 0) {
                    console.log(`    🔄 子要素から改行復元を試行...`);
                    let reconstructedText = '';
                    Array.from(element.children).forEach((child, index) => {
                        if (index > 0) reconstructedText += '\n'; // 要素間に改行を追加
                        reconstructedText += child.innerText || child.textContent || '';
                    });
                    if (reconstructedText.trim()) {
                        text = reconstructedText;
                        console.log(`    ✅ 子要素から復元: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`);
                    }
                }
                
                console.log(`  要素 ${j + 1} (生データ): "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`);
                console.log(`  生データ文字数: ${text.length}, 改行数: ${(text.match(/\n/g) || []).length}`);
                console.log(`  生データ文字コード: [${text.substring(0, 20).split('').map(c => c.charCodeAt(0)).join(', ')}]`);
                
                // テキストの前処理：Asanaの余分な改行を修正
                if (text) {
                    // Asanaエディタ特有の問題を修正
                    text = this.cleanAsanaText(text);
                }
                
                console.log(`  要素 ${j + 1} (処理後): "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`);
                console.log(`  処理後文字数: ${text.length}, 改行数: ${(text.match(/\n/g) || []).length}`);
                
                if (text.trim() && text.length > 5) { // 最低5文字以上
                    taskInfo.description = text.trim();
                    console.log(`✅ 説明欄を発見: ${selector}`);
                    break;
                }
            }
            
            if (taskInfo.description.trim()) break;
        }
        
        console.log(`📋 最終的な説明欄: "${taskInfo.description.substring(0, 100)}${taskInfo.description.length > 100 ? '...' : ''}"`);
        console.log('🔍 改行文字の詳細分析:', {
            length: taskInfo.description.length,
            charCodes: taskInfo.description.substring(0, 50).split('').map(c => c.charCodeAt(0)),
            jsonString: JSON.stringify(taskInfo.description.substring(0, 100))
        });
        
        // デバッグ用：ページ上の全てのcontenteditable要素を確認
        if (!taskInfo.description.trim()) {
            console.log('🔍 デバッグ: 全てのcontenteditable要素を確認中...');
            const editableElements = document.querySelectorAll('[contenteditable="true"]');
            editableElements.forEach((el, index) => {
                const text = el.innerText || el.textContent || '';
                console.log(`  contenteditable ${index + 1}: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`);
            });
        }

        // アサイニー
        const assigneeSelectors = [
            '.TaskPaneAssigneeButton-name',
            '.TaskAssigneeButton-name',
            '[data-testid="task-assignee"] .TokenizerPillBase-name'
        ];
        
        for (const selector of assigneeSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                taskInfo.assignee = element.textContent || element.innerText || '';
                if (taskInfo.assignee.trim()) break;
            }
        }

        // 期限
        const dueDateSelectors = [
            '.TaskPaneDueDateButton-text',
            '.TaskDueDateButton-text',
            '[data-testid="task-due-date"] .TokenizerPillBase-name'
        ];
        
        for (const selector of dueDateSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                taskInfo.dueDate = element.textContent || element.innerText || '';
                if (taskInfo.dueDate.trim()) break;
            }
        }

        // プロジェクト
        const projectSelectors = [
            '.TaskPaneProjectButton-name',
            '.TaskProjectButton-name',
            '[data-testid="task-project"] .TokenizerPillBase-name'
        ];
        
        for (const selector of projectSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                taskInfo.project = element.textContent || element.innerText || '';
                if (taskInfo.project.trim()) break;
            }
        }

        return taskInfo;
    }

    cleanAsanaText(text) {
        console.log('🧹 Asanaテキスト清理前:', {
            length: text.length,
            lineCount: (text.match(/\n/g) || []).length,
            preview: JSON.stringify(text.substring(0, 50))
        });
        
        // Asanaのリッチテキストエディタ特有の問題を修正
        
        // 1. 4個以上の連続改行を2個に制限（段落区切り = 空行1つ）
        text = text.replace(/\n{4,}/g, '\n\n');
        
        // 2. 3個の連続改行を2個に制限
        text = text.replace(/\n{3}/g, '\n\n');
        
        // 3. 行末の余分な空白を削除
        text = text.replace(/[ \t]+$/gm, '');
        
        // 4. 空白のみの行を空行に変換
        text = text.replace(/^[ \t]+$/gm, '');
        
        // 5. 全体の前後の改行・空白を削除
        text = text.trim();
        
        console.log('🧹 Asanaテキスト清理後:', {
            length: text.length,
            lineCount: (text.match(/\n/g) || []).length,
            preview: JSON.stringify(text.substring(0, 50))
        });
        
        return text;
    }

    buildMessage(taskInfo) {
        // 説明欄の内容のみを送信（シンプル版）
        let message = taskInfo.description.trim();
        
        // 改行の正規化処理
        message = this.normalizeLineBreaks(message);
        
        return message;
    }

    normalizeLineBreaks(text) {
        console.log('🔧 改行正規化前:', {
            length: text.length,
            preview: JSON.stringify(text.substring(0, 100)),
            lineCount: text.split('\n').length
        });
        
        // Asanaから取得したテキストの詳細分析と修正
        
        // 1. Windows/Mac/Unix の改行文字を統一 (\r\n → \n, \r → \n)
        text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        
        // 2. 各行の行末の余分な空白・タブを削除
        text = text.replace(/[ \t]+$/gm, '');
        
        // 3. 空行（空白のみの行）を完全な空行に変換
        text = text.replace(/^[ \t]+$/gm, '');
        
        // 4. 行内の連続する空白・タブを単一のスペースに変換
        text = text.split('\n').map(line => {
            // タブをスペース2つに変換
            line = line.replace(/\t/g, '  ');
            // 連続する空白を1つに
            line = line.replace(/[ ]+/g, ' ');
            return line;
        }).join('\n');
        
        // 5. 全体の前後の改行・空白を削除
        text = text.trim();
        
        console.log('🔧 改行正規化後:', {
            length: text.length,
            preview: JSON.stringify(text.substring(0, 100)),
            lineCount: text.split('\n').length
        });
        
        return text;
    }

    async sendLineMessage(message) {
        // Background scriptを使用してCORS制限を回避
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                action: 'sendLineMessage',
                data: {
                    token: this.lineToken,
                    groupId: this.lineGroupId,
                    message: message
                }
            }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else if (response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response.error));
                }
            });
        });
    }

    async saveNotificationHistory(title, message) {
        try {
            const settings = await chrome.storage.sync.get(['recentNotifications']);
            const recent = settings.recentNotifications || [];
            
            const newNotification = {
                title: title || 'タスク説明',
                content: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
                timestamp: new Date().toLocaleString('ja-JP')
            };

            recent.unshift(newNotification);
            const trimmedRecent = recent.slice(0, 5);
            
            await chrome.storage.sync.set({ recentNotifications: trimmedRecent });
        } catch (error) {
            console.error('❌ 通知履歴保存エラー:', error);
        }
    }

    setupMessageListener() {
        // 拡張機能からのメッセージを受信
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            console.log('📨 メッセージを受信:', message);
            
            if (message.action === 'toggleSendButton') {
                this.toggleSendButton();
                sendResponse({ success: true });
            } else if (message.action === 'sendDescription') {
                // 非同期処理のため、Promiseを使用
                this.sendDescriptionToLine()
                    .then(() => {
                        sendResponse({ success: true });
                    })
                    .catch((error) => {
                        console.error('❌ 送信エラー:', error);
                        sendResponse({ success: false, error: error.message });
                    });
                return true; // 非同期レスポンスを示す
            }
        });
    }

    toggleSendButton() {
        const existingButton = document.getElementById('asana-description-sender-btn');
        
        if (existingButton) {
            // ボタンが存在する場合は削除
            existingButton.remove();
            console.log('📱 送信ボタンを非表示にしました');
        } else {
            // ボタンが存在しない場合は作成
            this.createSendButton();
            console.log('📱 送信ボタンを表示しました');
        }
    }

    setupPageChangeDetection() {
        // ページ遷移やDOM変更を監視（ボタンの自動再配置は無効化）
        let currentUrl = location.href;
        
        const observer = new MutationObserver(() => {
            // URL変更を検知
            if (location.href !== currentUrl) {
                currentUrl = location.href;
                console.log('🔄 ページ遷移を検知');
                // ボタンがあれば削除（新しいページでは非表示状態から開始）
                const existingButton = document.getElementById('asana-description-sender-btn');
                if (existingButton) {
                    existingButton.remove();
                }
            }
        });

        observer.observe(document, { 
            subtree: true, 
            childList: true 
        });
    }
}

// ページ読み込み完了後に初期化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new AsanaDescriptionSender();
    });
} else {
    new AsanaDescriptionSender();
}