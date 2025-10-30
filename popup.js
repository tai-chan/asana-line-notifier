// Popup script for Asana LINE Notifier
class AsanaLineNotifierPopup {
    constructor() {
        this.initializeElements();
        this.loadSettings();
        this.bindEvents();
        this.updateStatus();
    }

    initializeElements() {
        this.elements = {
            status: document.getElementById('status'),
            statusIndicator: document.getElementById('statusIndicator'),
            statusText: document.getElementById('statusText'),
            lineToken: document.getElementById('lineToken'),
            lineGroupId: document.getElementById('lineGroupId'),
            saveSettings: document.getElementById('saveSettings'),
            testNotification: document.getElementById('testNotification'),
            toggleSendButton: document.getElementById('toggleSendButton'),
            sendDescription: document.getElementById('sendDescription'),
            recentList: document.getElementById('recentList'),
            helpLink: document.getElementById('helpLink'),
            settingsLink: document.getElementById('settingsLink')
        };
    }

    bindEvents() {
        this.elements.saveSettings.addEventListener('click', () => this.saveSettings());
        this.elements.testNotification.addEventListener('click', () => this.sendTestNotification());
        this.elements.toggleSendButton.addEventListener('click', () => this.toggleSendButton());
        this.elements.sendDescription.addEventListener('click', () => this.sendDescription());
        this.elements.helpLink.addEventListener('click', () => this.showHelp());
        this.elements.settingsLink.addEventListener('click', () => this.showAdvancedSettings());

        // Auto-save on input change
        this.elements.lineToken.addEventListener('change', () => this.saveSettings());
        this.elements.lineGroupId.addEventListener('change', () => this.saveSettings());
    }

    async loadSettings() {
        try {
            const settings = await chrome.storage.sync.get([
                'lineToken',
                'lineGroupId',
                'recentNotifications'
            ]);

            if (settings.lineToken) {
                this.elements.lineToken.value = settings.lineToken;
            }
            if (settings.lineGroupId) {
                this.elements.lineGroupId.value = settings.lineGroupId;
            }

            if (settings.recentNotifications) {
                this.updateRecentNotifications(settings.recentNotifications);
            }
        } catch (error) {
            console.error('設定の読み込みエラー:', error);
            this.showError('設定の読み込みに失敗しました');
        }
    }

    async saveSettings() {
        try {
            const settings = {
                lineToken: this.elements.lineToken.value.trim(),
                lineGroupId: this.elements.lineGroupId.value.trim()
            };

            await chrome.storage.sync.set(settings);
            this.showSuccess('設定を保存しました');
            this.updateStatus();
        } catch (error) {
            console.error('設定の保存エラー:', error);
            this.showError('設定の保存に失敗しました');
        }
    }

    async sendTestNotification() {
        try {
            this.elements.testNotification.disabled = true;
            this.elements.testNotification.textContent = '📤 送信中...';

            const settings = await chrome.storage.sync.get(['lineToken', 'lineGroupId']);
            
            if (!settings.lineToken || !settings.lineGroupId) {
                throw new Error('LINE TokenまたはGroup IDが設定されていません');
            }

            const testMessage = `🧪 テスト通知\n\n時刻: ${new Date().toLocaleString('ja-JP')}\nAsana LINE Notifier が正常に動作しています！`;

            await this.sendLineMessage(settings.lineToken, settings.lineGroupId, testMessage);
            
            this.showSuccess('テスト通知を送信しました');
            this.addRecentNotification('テスト通知', testMessage);

        } catch (error) {
            console.error('テスト通知エラー:', error);
            this.showError(`テスト通知の送信に失敗: ${error.message}`);
        } finally {
            this.elements.testNotification.disabled = false;
            this.elements.testNotification.textContent = '📤 テスト通知送信';
        }
    }

    async sendLineMessage(token, groupId, message) {
        const response = await fetch('https://api.line.me/v2/bot/message/push', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                to: groupId,
                messages: [{
                    type: 'text',
                    text: message
                }]
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`LINE API エラー: ${errorData.message || response.statusText}`);
        }

        return response.json();
    }


    async updateStatus() {
        try {
            const settings = await chrome.storage.sync.get(['lineToken', 'lineGroupId']);
            
            if (settings.lineToken && settings.lineGroupId) {
                this.showConnected('設定完了 - 通知可能');
            } else {
                this.showDisconnected('LINE設定が必要です');
            }
        } catch (error) {
            this.showError('ステータス確認エラー');
        }
    }

    showConnected(message) {
        this.elements.status.className = 'status connected';
        this.elements.statusIndicator.textContent = '🟢';
        this.elements.statusText.textContent = message;
    }

    showDisconnected(message) {
        this.elements.status.className = 'status';
        this.elements.statusIndicator.textContent = '🟡';
        this.elements.statusText.textContent = message;
    }

    showError(message) {
        this.elements.status.className = 'status error';
        this.elements.statusIndicator.textContent = '🔴';
        this.elements.statusText.textContent = message;
        
        setTimeout(() => this.updateStatus(), 3000);
    }

    showSuccess(message) {
        const originalStatus = this.elements.status.className;
        const originalIndicator = this.elements.statusIndicator.textContent;
        const originalText = this.elements.statusText.textContent;

        this.elements.status.className = 'status connected';
        this.elements.statusIndicator.textContent = '✅';
        this.elements.statusText.textContent = message;

        setTimeout(() => {
            this.elements.status.className = originalStatus;
            this.elements.statusIndicator.textContent = originalIndicator;
            this.elements.statusText.textContent = originalText;
        }, 2000);
    }

    async addRecentNotification(title, content) {
        try {
            const settings = await chrome.storage.sync.get(['recentNotifications']);
            const recent = settings.recentNotifications || [];
            
            const newNotification = {
                title,
                content: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
                timestamp: new Date().toLocaleString('ja-JP')
            };

            recent.unshift(newNotification);
            
            // Keep only last 5 notifications
            const trimmedRecent = recent.slice(0, 5);
            
            await chrome.storage.sync.set({ recentNotifications: trimmedRecent });
            this.updateRecentNotifications(trimmedRecent);
        } catch (error) {
            console.error('通知履歴更新エラー:', error);
        }
    }

    updateRecentNotifications(notifications) {
        if (!notifications || notifications.length === 0) {
            this.elements.recentList.innerHTML = '<p class="no-notifications">まだ通知がありません</p>';
            return;
        }

        this.elements.recentList.innerHTML = notifications.map(notif => `
            <div class="notification-item">
                <div class="time">${notif.timestamp}</div>
                <div><strong>${notif.title}</strong></div>
                <div>${notif.content}</div>
            </div>
        `).join('');
    }

    showHelp() {
        alert(`📋 Asana Description to LINE ヘルプ

🔧 設定方法:
1. LINE Developer Console でBot作成
2. Channel Access Token を取得
3. Bot をグループに招待
4. Group ID を取得して設定

🚀 使用方法:
1. Asanaのタスク説明欄に内容を記入
2. 「📱 説明をLINEに送信」ボタンをクリック
3. LINEグループに説明内容が送信されます

❓ トラブルシューティング:
- Group ID は 'C' で始まる文字列です
- Bot がグループのメンバーである必要があります
- 説明欄に内容が記入されているか確認してください`);
    }

    async toggleSendButton() {
        try {
            // アクティブなAsanaタブを取得
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true, url: '*://app.asana.com/*' });
            
            if (tabs.length === 0) {
                this.showError('Asanaページが開かれていません');
                return;
            }
            
            // Content scriptにメッセージ送信
            await chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleSendButton' });
            this.showSuccess('送信ボタンの表示を切り替えました');
            
        } catch (error) {
            console.error('❌ ボタン表示切替エラー:', error);
            this.showError('ボタンの表示切替に失敗しました');
        }
    }

    async sendDescription() {
        try {
            console.log('🚀 説明送信を開始');
            
            // アクティブなAsanaタブを取得
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true, url: '*://app.asana.com/*' });
            
            console.log('📋 Asanaタブ:', tabs);
            
            if (tabs.length === 0) {
                this.showError('Asanaページが開かれていません。Asanaのタスクページを開いてください。');
                return;
            }
            
            this.elements.sendDescription.disabled = true;
            this.elements.sendDescription.textContent = '📤 送信中...';
            
            // Content scriptにメッセージ送信
            const response = await new Promise((resolve, reject) => {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'sendDescription' }, (response) => {
                    if (chrome.runtime.lastError) {
                        console.error('❌ Chrome runtime error:', chrome.runtime.lastError);
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(response);
                    }
                });
            });
            
            console.log('📨 Content scriptからの応答:', response);
            
            if (response && response.success) {
                this.showSuccess('説明をLINEに送信しました');
                // 通知履歴を更新
                this.loadSettings();
            } else {
                throw new Error(response?.error || '送信に失敗しました');
            }
            
        } catch (error) {
            console.error('❌ 説明送信エラー:', error);
            this.showError(`説明の送信に失敗しました: ${error.message}`);
        } finally {
            this.elements.sendDescription.disabled = false;
            this.elements.sendDescription.textContent = '📤 説明をLINEに送信';
        }
    }

    showAdvancedSettings() {
        // 将来的な拡張用
        alert('詳細設定は今後のアップデートで追加予定です');
    }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AsanaLineNotifierPopup();
});
