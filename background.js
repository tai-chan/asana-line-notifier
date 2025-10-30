// Background script for Asana Description to LINE - CORS対応版
class AsanaLineNotifierBackground {
    constructor() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // メッセージリスナー
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // 非同期レスポンスを示す
        });
    }

    async handleMessage(message, sender, sendResponse) {
        try {
            switch (message.action) {
                case 'sendLineMessage':
                    const result = await this.sendLineMessage(message.data);
                    sendResponse({ success: true, data: result });
                    break;

                case 'getSettings':
                    const settings = await this.getSettings();
                    sendResponse({ success: true, data: settings });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('❌ Background script エラー:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async sendLineMessage(data) {
        const { token, groupId, message } = data;

        console.log('📤 LINE API リクエスト送信中...');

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

        console.log('✅ LINE メッセージ送信完了');
        return await response.json();
    }

    async getSettings() {
        return await chrome.storage.sync.get([
            'lineToken',
            'lineGroupId'
        ]);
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
}

// Background script初期化
const notifierBackground = new AsanaLineNotifierBackground();
