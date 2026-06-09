/**
 * IM客服助手 - 后台服务脚本
 * 处理消息转发、长连接管理等后台任务
 */

// 状态管理
let isConnected = false;
let messageQueue = [];
let reconnectTimer = null;
let heartbeatTimer = null;

// 配置
const CONFIG = {
    wsUrl: 'wss://im-api.ronghuiwl.com/ws',
    reconnectInterval: 5000,
    heartbeatInterval: 30000,
    maxReconnectAttempts: 5,
    apiBaseUrl: 'https://im-api.ronghuiwl.com'
};

// WebSocket连接
let ws = null;

/**
 * 初始化扩展
 */
chrome.runtime.onInstalled.addListener(() => {
    console.log('IM客服助手已安装');
    
    // 初始化存储
    chrome.storage.local.set({
        isLoggedIn: false,
        userInfo: null,
        settings: {
            notifications: true,
            sound: true,
            autoLogin: false
        }
    });

    // 创建右键菜单
    chrome.contextMenus.create({
        id: 'openIMChat',
        title: '打开IM客服',
        contexts: ['all']
    });

    // 定时检查连接状态
    setInterval(checkConnectionStatus, 10000);
});

/**
 * 右键菜单点击事件
 */
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'openIMChat') {
        // 向content script发送消息打开聊天窗口
        chrome.tabs.sendMessage(tab.id, { action: 'openChat' });
    }
});

/**
 * WebSocket连接管理
 */
function connectWebSocket() {
    if (ws && ws.readyState === WebSocket.OPEN) {
        console.log('WebSocket已连接');
        return;
    }

    try {
        ws = new WebSocket(CONFIG.wsUrl);

        ws.onopen = () => {
            console.log('WebSocket连接成功');
            isConnected = true;
            
            // 发送心跳
            startHeartbeat();
            
            // 处理离线消息
            processOfflineMessages();
            
            // 发送队列中的消息
            sendQueuedMessages();
            
            // 通知所有标签页连接状态
            broadcastStatus('online');
        };

        ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                handleMessage(message);
            } catch (error) {
                console.error('解析消息失败:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket错误:', error);
            isConnected = false;
            broadcastStatus('offline');
        };

        ws.onclose = () => {
            console.log('WebSocket连接关闭');
            isConnected = false;
            stopHeartbeat();
            scheduleReconnect();
            broadcastStatus('offline');
        };
    } catch (error) {
        console.error('创建WebSocket失败:', error);
        scheduleReconnect();
    }
}

/**
 * 消息处理
 */
function handleMessage(message) {
    console.log('收到消息:', message);

    switch (message.type) {
        case 'chat_message':
            // 处理聊天消息
            handleChatMessage(message);
            break;
            
        case 'system_notification':
            // 处理系统通知
            handleSystemNotification(message);
            break;
            
        case 'user_status':
            // 处理用户状态变化
            handleUserStatus(message);
            break;
            
        case 'ack':
            // 消息确认
            handleMessageAck(message);
            break;
            
        default:
            console.log('未知消息类型:', message.type);
    }
}

/**
 * 处理聊天消息
 */
function handleChatMessage(message) {
    // 存储消息
    storeMessage(message);

    // 向所有匹配的标签页发送消息（支持所有融辉物流域名）
    chrome.tabs.query({ url: 'https://*.ronghuiwl.com/*' }, (tabs) => {
        tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
                action: 'showNotification',
                notification: {
                    id: message.id,
                    from: message.from,
                    fromName: message.fromName,
                    content: message.content,
                    time: message.time,
                    type: message.msgType
                }
            }, (response) => {
                // 忽略 sendMessage 的错误（content script 可能未加载）
                if (chrome.runtime.lastError) {
                    console.debug('消息发送失败（可能content script未加载）:', chrome.runtime.lastError.message);
                }
            });
        });
    });

    // 显示桌面通知
    if (message.content) {
        showDesktopNotification(message);
    }
}

/**
 * 处理系统通知
 */
function handleSystemNotification(message) {
    chrome.tabs.query({ url: 'https://*.ronghuiwl.com/*' }, (tabs) => {
        tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
                action: 'systemNotification',
                notification: message
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.debug('消息发送失败:', chrome.runtime.lastError.message);
                }
            });
        });
    });
}

/**
 * 处理用户状态变化
 */
function handleUserStatus(message) {
    chrome.storage.local.set({
        contactStatus: message.status
    });
}

/**
 * 消息确认
 */
function handleMessageAck(message) {
    // 更新消息状态
    updateMessageStatus(message.msgId, 'delivered');
    
    // 通知发送方
    chrome.runtime.sendMessage({
        action: 'messageDelivered',
        msgId: message.msgId
    });
}

/**
 * 显示桌面通知
 */
function showDesktopNotification(message) {
    chrome.storage.local.get(['settings'], (result) => {
        const settings = result.settings || {};
        
        if (settings.notifications) {
            chrome.notifications.create({
                type: 'basic',
                iconUrl: 'icons/icon.svg',
                title: message.fromName || 'IM客服',
                message: message.content,
                priority: 2
            }, (notificationId) => {
                // 5秒后自动关闭通知
                setTimeout(() => {
                    chrome.notifications.clear(notificationId);
                }, 5000);
            });
        }
    });
}

/**
 * 存储消息
 */
function storeMessage(message) {
    chrome.storage.local.get(['messages'], (result) => {
        const messages = result.messages || [];
        messages.unshift(message);
        
        // 只保留最近100条消息
        if (messages.length > 100) {
            messages.pop();
        }
        
        chrome.storage.local.set({ messages });
    });
}

/**
 * 更新消息状态
 */
function updateMessageStatus(msgId, status) {
    chrome.storage.local.get(['messages'], (result) => {
        const messages = result.messages || [];
        const index = messages.findIndex(m => m.id === msgId);
        
        if (index !== -1) {
            messages[index].status = status;
            chrome.storage.local.set({ messages });
        }
    });
}

/**
 * 广播状态到所有标签页
 */
function broadcastStatus(status) {
    chrome.tabs.query({ url: 'https://tms.ronghuiwl.com/*' }, (tabs) => {
        tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
                action: 'updateStatus',
                status: status
            });
        });
    });
}

/**
 * 启动心跳
 */
function startHeartbeat() {
    stopHeartbeat();
    
    heartbeatTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'heartbeat',
                time: Date.now()
            }));
        }
    }, CONFIG.heartbeatInterval);
}

/**
 * 停止心跳
 */
function stopHeartbeat() {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
}

/**
 * 计划重连
 */
function scheduleReconnect() {
    if (reconnectTimer) {
        return;
    }

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectWebSocket();
    }, CONFIG.reconnectInterval);
}

/**
 * 处理离线消息
 */
function processOfflineMessages() {
    chrome.storage.local.get(['offlineMessages'], (result) => {
        const offlineMessages = result.offlineMessages || [];
        
        if (offlineMessages.length > 0) {
            offlineMessages.forEach(msg => {
                // 发送消息到服务器
                if (ws && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify(msg));
                }
            });
            
            // 清空离线消息
            chrome.storage.local.set({ offlineMessages: [] });
        }
    });
}

/**
 * 发送队列中的消息
 */
function sendQueuedMessages() {
    while (messageQueue.length > 0) {
        const message = messageQueue.shift();
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
        }
    }
}

/**
 * 检查连接状态
 */
function checkConnectionStatus() {
    if (!isConnected) {
        console.log('尝试重新连接...');
        connectWebSocket();
    }
}

/**
 * 发送消息（供popup和content script调用）
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
        case 'sendMessage':
            sendChatMessage(request.message, sendResponse);
            return true;
            
        case 'getMessages':
            getMessages(request.limit, sendResponse);
            return true;
            
        case 'getStatus':
            sendResponse({ connected: isConnected });
            return true;
            
        case 'login':
            login(request.credentials, sendResponse);
            return true;
            
        case 'logout':
            logout(sendResponse);
            return true;
            
        case 'connect':
            connectWebSocket();
            sendResponse({ success: true });
            return true;
            
        default:
            sendResponse({ error: 'Unknown action' });
            return false;
    }
});

/**
 * 发送聊天消息
 */
function sendChatMessage(message, sendResponse) {
    const msgData = {
        type: 'chat_message',
        id: generateMsgId(),
        from: message.from,
        to: message.to,
        content: message.content,
        msgType: message.msgType || 'text',
        time: Date.now()
    };

    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msgData));
        storeMessage({ ...msgData, status: 'sending' });
        sendResponse({ success: true, msgId: msgData.id });
    } else {
        // 加入队列，稍后发送
        messageQueue.push(msgData);
        storeMessage({ ...msgData, status: 'queued' });
        sendResponse({ success: true, msgId: msgData.id, queued: true });
    }
}

/**
 * 获取消息列表
 */
function getMessages(limit = 50, sendResponse) {
    chrome.storage.local.get(['messages'], (result) => {
        const messages = result.messages || [];
        sendResponse({
            messages: messages.slice(0, limit)
        });
    });
}

/**
 * 登录
 */
function login(credentials, sendResponse) {
    // 模拟登录逻辑
    const userInfo = {
        userId: credentials.userId || 'user_' + Date.now(),
        username: credentials.username,
        token: 'token_' + Date.now(),
        loginTime: Date.now()
    };

    chrome.storage.local.set({
        isLoggedIn: true,
        userInfo: userInfo
    });

    // 连接WebSocket
    connectWebSocket();

    sendResponse({ success: true, userInfo: userInfo });
}

/**
 * 登出
 */
function logout(sendResponse) {
    chrome.storage.local.set({
        isLoggedIn: false,
        userInfo: null
    });

    // 关闭WebSocket
    if (ws) {
        ws.close();
    }

    sendResponse({ success: true });
}

/**
 * 生成消息ID
 */
function generateMsgId() {
    return 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * API请求封装
 */
async function apiRequest(endpoint, method = 'GET', data = null) {
    const response = await fetch(`${CONFIG.apiBaseUrl}${endpoint}`, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: data ? JSON.stringify(data) : null
    });

    if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`);
    }

    return response.json();
}

// 初始化连接
console.log('IM客服助手后台服务已启动');
