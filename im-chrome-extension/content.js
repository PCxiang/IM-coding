/**
 * IM客服助手 - 优化版内容脚本
 * 性能优化，避免页面卡顿
 */

(function() {
    'use strict';

    // 防止重复注入
    if (window.IM_CHAT_INJECTED) {
        console.log('IM Chat already injected');
        return;
    }
    window.IM_CHAT_INJECTED = true;

    // 配置
    const CONFIG = {
        // 网点关键词
        branchKeywords: ['网点', '部', '站', '点', '营业厅', '分拨中心', '汕头', '贵屿'],
        // 排除关键词
        excludeKeywords: ['按钮', '操作', '功能', '菜单'],
        // 防抖延迟（毫秒）
        debounceDelay: 500,
        // 最大注入数量限制
        maxInjections: 50,
        // 检查次数限制
        maxChecks: 15
    };

    // 状态管理
    const state = {
        isMinimized: false,
        isDragging: false,
        offsetX: 0,
        offsetY: 0,
        currentBranch: null,
        unreadCount: 0,
        injectedCount: 0,
        checkCount: 0,
        debounceTimer: null,
        isPageReady: false
    };

    // 创建Shadow DOM容器
    const shadowHost = document.createElement('div');
    shadowHost.id = 'im-chat-root';
    shadowHost.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2147483647;';
    document.body.appendChild(shadowHost);

    let shadowRoot;
    try {
        shadowRoot = shadowHost.attachShadow({ mode: 'closed' });
    } catch (e) {
        console.error('Shadow DOM创建失败:', e);
        return;
    }

    // 创建样式
    const style = document.createElement('style');
    style.textContent = `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        .im-branch-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            margin-left: 6px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 50%;
            cursor: pointer;
            transition: all 0.3s ease;
            pointer-events: auto;
            position: relative;
            vertical-align: middle;
            flex-shrink: 0;
        }

        .im-branch-icon:hover {
            transform: scale(1.15);
            box-shadow: 0 2px 8px rgba(102, 126, 234, 0.5);
        }

        .im-branch-icon svg {
            width: 12px;
            height: 12px;
            fill: white;
        }

        .im-branch-icon-tooltip {
            position: absolute;
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.85);
            color: white;
            padding: 3px 6px;
            border-radius: 4px;
            font-size: 11px;
            white-space: nowrap;
            opacity: 0;
            transition: opacity 0.2s;
            pointer-events: none;
            margin-bottom: 3px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .im-branch-icon:hover .im-branch-icon-tooltip {
            opacity: 1;
        }

        .im-float-button {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 52px;
            height: 52px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
            pointer-events: auto;
            z-index: 10000;
            border: none;
            outline: none;
        }

        .im-float-button:hover {
            transform: scale(1.08);
            box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
        }

        .im-float-button svg {
            width: 24px;
            height: 24px;
            fill: white;
        }

        .im-badge {
            position: absolute;
            top: -4px;
            right: -4px;
            min-width: 18px;
            height: 18px;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
            border-radius: 9px;
            color: white;
            font-size: 11px;
            font-weight: bold;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0 5px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .im-chat-window {
            position: fixed;
            bottom: 85px;
            right: 20px;
            width: 360px;
            height: 480px;
            background: white;
            border-radius: 14px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            pointer-events: auto;
            transition: all 0.3s ease;
            z-index: 10001;
        }

        .im-chat-window.minimized {
            height: 56px;
        }

        .im-chat-window.hidden {
            display: none;
        }

        .im-chat-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 14px 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: move;
            user-select: none;
        }

        .im-chat-header-left {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .im-chat-avatar {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
        }

        .im-chat-info h3 {
            font-size: 15px;
            font-weight: 600;
            margin-bottom: 1px;
        }

        .im-chat-info p {
            font-size: 11px;
            opacity: 0.9;
        }

        .im-chat-actions {
            display: flex;
            gap: 6px;
        }

        .im-action-btn {
            width: 28px;
            height: 28px;
            border: none;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 6px;
            color: white;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .im-action-btn:hover {
            background: rgba(255, 255, 255, 0.3);
        }

        .im-action-btn svg {
            width: 14px;
            height: 14px;
            fill: currentColor;
        }

        .im-chat-body {
            flex: 1;
            overflow-y: auto;
            padding: 16px;
            background: #f8f9fa;
        }

        .im-message-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .im-message {
            max-width: 78%;
            padding: 10px 14px;
            border-radius: 14px;
            font-size: 13px;
            line-height: 1.4;
            position: relative;
        }

        .im-message.sent {
            align-self: flex-end;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-bottom-right-radius: 4px;
        }

        .im-message.received {
            align-self: flex-start;
            background: white;
            color: #333;
            border-bottom-left-radius: 4px;
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
        }

        .im-message-time {
            font-size: 9px;
            opacity: 0.7;
            margin-top: 3px;
            text-align: right;
        }

        .im-chat-footer {
            padding: 12px;
            background: white;
            border-top: 1px solid #e9ecef;
        }

        .im-input-container {
            display: flex;
            gap: 8px;
            align-items: flex-end;
        }

        .im-input {
            flex: 1;
            padding: 10px 14px;
            border: 2px solid #e9ecef;
            border-radius: 22px;
            font-size: 13px;
            outline: none;
            transition: border-color 0.2s;
            resize: none;
            max-height: 80px;
            min-height: 40px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .im-input:focus {
            border-color: #667eea;
        }

        .im-send-btn {
            width: 40px;
            height: 40px;
            border: none;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 50%;
            color: white;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
            flex-shrink: 0;
        }

        .im-send-btn:hover {
            transform: scale(1.05);
        }

        .im-send-btn svg {
            width: 18px;
            height: 18px;
            fill: currentColor;
        }

        .im-welcome {
            text-align: center;
            padding: 30px 16px;
        }

        .im-welcome-icon {
            width: 64px;
            height: 64px;
            margin: 0 auto 14px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
        }

        .im-welcome h3 {
            color: #333;
            font-size: 16px;
            margin-bottom: 6px;
        }

        .im-welcome p {
            color: #666;
            font-size: 12px;
            line-height: 1.5;
        }

        .im-chat-body::-webkit-scrollbar {
            width: 5px;
        }

        .im-chat-body::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 3px;
        }

        .im-chat-body::-webkit-scrollbar-thumb {
            background: #ccc;
            border-radius: 3px;
        }

        @keyframes im-pulse {
            0%, 100% {
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            }
            50% {
                box-shadow: 0 4px 20px rgba(102, 126, 234, 0.6);
            }
        }

        .im-float-button.pulse {
            animation: im-pulse 2s infinite;
        }

        .im-chat-window.dragging {
            opacity: 0.95;
            cursor: move;
        }
    `;
    shadowRoot.appendChild(style);

    // HTML结构
    const container = document.createElement('div');
    container.innerHTML = `
        <div class="im-float-button pulse" id="imFloatBtn" title="IM客服">
            <svg viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
                <path d="M7 9h10v2H7zm0-3h7v2H7z"/>
            </svg>
            <div class="im-badge" id="imBadge" style="display: none;">0</div>
        </div>

        <div class="im-chat-window hidden" id="imChatWindow">
            <div class="im-chat-header" id="imChatHeader">
                <div class="im-chat-header-left">
                    <div class="im-chat-avatar" id="imChatAvatar">💬</div>
                    <div class="im-chat-info">
                        <h3 id="imChatTitle">IM客服助手</h3>
                        <p id="imChatSubtitle">在线 · 随时为您服务</p>
                    </div>
                </div>
                <div class="im-chat-actions">
                    <button class="im-action-btn" id="imMinimizeBtn" title="最小化">
                        <svg viewBox="0 0 24 24">
                            <path d="M19 13H5v-2h14v2z"/>
                        </svg>
                    </button>
                    <button class="im-action-btn" id="imCloseBtn" title="关闭">
                        <svg viewBox="0 0 24 24">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                    </button>
                </div>
            </div>

            <div class="im-chat-body" id="imChatBody">
                <div class="im-message-list" id="imMessageList">
                    <div class="im-welcome">
                        <div class="im-welcome-icon">👋</div>
                        <h3>欢迎使用IM客服助手</h3>
                        <p>您好！我是IM客服助手，有什么可以帮您的吗？</p>
                    </div>
                </div>
            </div>

            <div class="im-chat-footer">
                <div class="im-input-container">
                    <textarea 
                        class="im-input" 
                        id="imInput" 
                        placeholder="输入消息..."
                        rows="1"
                    ></textarea>
                    <button class="im-send-btn" id="imSendBtn" title="发送">
                        <svg viewBox="0 0 24 24">
                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    `;
    shadowRoot.appendChild(container);

    // 获取元素
    const floatBtn = shadowRoot.getElementById('imFloatBtn');
    const chatWindow = shadowRoot.getElementById('imChatWindow');
    const chatHeader = shadowRoot.getElementById('imChatHeader');
    const minimizeBtn = shadowRoot.getElementById('imMinimizeBtn');
    const closeBtn = shadowRoot.getElementById('imCloseBtn');
    const messageList = shadowRoot.getElementById('imMessageList');
    const inputField = shadowRoot.getElementById('imInput');
    const sendBtn = shadowRoot.getElementById('imSendBtn');
    const badge = shadowRoot.getElementById('imBadge');
    const chatTitle = shadowRoot.getElementById('imChatTitle');
    const chatSubtitle = shadowRoot.getElementById('imChatSubtitle');

    // 事件监听器
    floatBtn.addEventListener('click', toggleChat);
    minimizeBtn.addEventListener('click', minimizeChat);
    closeBtn.addEventListener('click', closeChat);
    sendBtn.addEventListener('click', sendMessage);
    inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    inputField.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 80) + 'px';
    });

    // 拖拽功能
    chatHeader.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', stopDrag);

    // 触摸拖拽
    chatHeader.addEventListener('touchstart', startDragTouch, { passive: false });
    document.addEventListener('touchmove', dragTouch, { passive: false });
    document.addEventListener('touchend', stopDrag);

    // ==================== 智能注入逻辑（优化版） ====================

    // 已注入的元素集合（使用WeakSet避免内存泄漏）
    const injectedElements = new WeakSet();

    /**
     * 防抖函数
     */
    function debounce(func, wait) {
        return function executedFunction(...args) {
            clearTimeout(state.debounceTimer);
            state.debounceTimer = setTimeout(() => func.apply(this, args), wait);
        };
    }

    /**
     * 检测页面并注入IM图标（带防抖）
     */
    const detectAndInjectDebounced = debounce(detectAndInject, CONFIG.debounceDelay);

    function detectAndInject() {
        // 限制检查次数
        if (state.checkCount >= CONFIG.maxChecks) {
            console.log('达到最大检查次数，停止检测');
            return;
        }
        state.checkCount++;

        // 限制注入数量
        if (state.injectedCount >= CONFIG.maxInjections) {
            console.log('达到最大注入数量，停止注入');
            return;
        }

        try {
            // 查找网点元素
            const elements = findBranchElements();
            
            if (elements.length > 0) {
                console.log(`找到 ${elements.length} 个网点元素，开始注入...`);
                elements.forEach(injectIconToElement);
            }
        } catch (e) {
            console.error('注入过程出错:', e);
        }
    }

    /**
     * 查找网点名称元素
     */
    function findBranchElements() {
        const elements = [];

        try {
            // 优先查找表格中的网点列（更精准）
            const tables = document.querySelectorAll('table');
            tables.forEach(table => {
                if (state.injectedCount >= CONFIG.maxInjections) return;
                
                const rows = table.querySelectorAll('tr');
                rows.forEach(row => {
                    if (state.injectedCount >= CONFIG.maxInjections) return;
                    
                    const cells = row.querySelectorAll('td');
                    cells.forEach(cell => {
                        if (state.injectedCount >= CONFIG.maxInjections) return;
                        
                        if (!injectedElements.has(cell)) {
                            const text = cell.textContent.trim();
                            if (isBranchName(text)) {
                                elements.push(cell);
                            }
                        }
                    });
                });
            });

            // 查找包含特定class的元素
            if (elements.length < 5) {
                const branchFields = document.querySelectorAll('[class*="branch"], [class*="网点"], [class*="station"], [class*="org"]');
                branchFields.forEach(el => {
                    if (state.injectedCount >= CONFIG.maxInjections) return;
                    if (!injectedElements.has(el)) {
                        elements.push(el);
                    }
                });
            }
        } catch (e) {
            console.error('查找元素出错:', e);
        }

        return elements;
    }

    /**
     * 判断是否为网点名称
     */
    function isBranchName(text) {
        if (!text || text.length < 2 || text.length > 60) return false;
        
        const hasKeyword = CONFIG.branchKeywords.some(keyword => text.includes(keyword));
        const hasExclude = CONFIG.excludeKeywords.some(keyword => text.includes(keyword));
        
        return hasKeyword && !hasExclude;
    }

    /**
     * 向元素注入IM图标
     */
    function injectIconToElement(element) {
        try {
            injectedElements.add(element);
            state.injectedCount++;

            const icon = document.createElement('span');
            icon.className = 'im-branch-icon';
            icon.innerHTML = `
                <svg viewBox="0 0 24 24">
                    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
                </svg>
                <span class="im-branch-icon-tooltip">点击沟通</span>
            `;

            const branchName = element.textContent.trim();
            icon.dataset.branchName = branchName;

            icon.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                openChatWithBranch(branchName);
            });

            element.appendChild(icon);
            console.log(`已注入IM图标: ${branchName}`);
        } catch (e) {
            console.error('注入图标出错:', e);
        }
    }

    /**
     * 打开指定网点的聊天窗口
     */
    function openChatWithBranch(branchName) {
        state.currentBranch = branchName;
        chatTitle.textContent = branchName;
        chatSubtitle.textContent = '在线 · 点击发送消息';
        chatWindow.classList.remove('hidden');
        floatBtn.classList.remove('pulse');
        loadBranchMessages(branchName);
        console.log(`打开网点聊天: ${branchName}`);
    }

    /**
     * 加载网点历史消息
     */
    function loadBranchMessages(branchName) {
        messageList.innerHTML = '';

        try {
            chrome.storage.local.get(['messages'], (result) => {
                const messages = result.messages || {};
                const branchMessages = messages[branchName] || [];

                if (branchMessages.length > 0) {
                    branchMessages.slice(-20).forEach(msg => {
                        addMessage(msg.content, msg.type, msg.time);
                    });
                } else {
                    messageList.innerHTML = `
                        <div class="im-welcome">
                            <div class="im-welcome-icon">👋</div>
                            <h3>与 ${branchName} 沟通</h3>
                            <p>您好！您可以向该网点发送消息咨询问题。</p>
                        </div>
                    `;
                }
            });
        } catch (e) {
            console.error('加载消息出错:', e);
        }
    }

    // ==================== 基础聊天功能 ====================

    function toggleChat() {
        if (chatWindow.classList.contains('hidden')) {
            chatWindow.classList.remove('hidden');
            floatBtn.classList.remove('pulse');
            state.isMinimized = false;
            chatWindow.classList.remove('minimized');

            if (!state.currentBranch) {
                chatTitle.textContent = 'IM客服助手';
                chatSubtitle.textContent = '在线 · 随时为您服务';
            }

            state.unreadCount = 0;
            updateBadge();
        } else {
            closeChat();
        }
    }

    function minimizeChat() {
        state.isMinimized = !state.isMinimized;
        chatWindow.classList.toggle('minimized', state.isMinimized);
    }

    function closeChat() {
        chatWindow.classList.add('hidden');
        floatBtn.classList.add('pulse');
        state.currentBranch = null;
    }

    function sendMessage() {
        const message = inputField.value.trim();
        if (!message) return;

        const branch = state.currentBranch || '客服';
        const time = new Date().toISOString();

        addMessage(message, 'sent', time);
        inputField.value = '';
        inputField.style.height = 'auto';

        saveMessage(branch, message, 'sent', time);

        try {
            chrome.runtime.sendMessage({
                action: 'sendMessage',
                message: {
                    to: branch,
                    content: message,
                    msgType: 'text'
                }
            });
        } catch (e) {
            console.error('发送消息出错:', e);
        }

        // 模拟回复
        setTimeout(() => {
            const replies = [
                '您好，感谢您的咨询！',
                '收到，我会尽快为您处理。',
                '请问还有其他问题吗？',
                '好的，我明白了。',
                '稍等，我帮您查询一下。'
            ];
            const randomReply = replies[Math.floor(Math.random() * replies.length)];
            const replyTime = new Date().toISOString();
            addMessage(randomReply, 'received', replyTime);
            saveMessage(branch, randomReply, 'received', replyTime);
        }, 800 + Math.random() * 700);
    }

    function addMessage(content, type, time) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `im-message ${type}`;

        const timeStr = new Date(time).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit'
        });

        messageDiv.innerHTML = `
            <div class="im-message-content">${escapeHtml(content)}</div>
            <div class="im-message-time">${timeStr}</div>
        `;

        const welcome = messageList.querySelector('.im-welcome');
        if (welcome) {
            welcome.remove();
        }

        messageList.appendChild(messageDiv);

        const chatBody = shadowRoot.getElementById('imChatBody');
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    function saveMessage(branch, content, type, time) {
        try {
            chrome.storage.local.get(['messages'], (result) => {
                const messages = result.messages || {};
                if (!messages[branch]) {
                    messages[branch] = [];
                }
                messages[branch].push({ content, type, time, branch });

                if (messages[branch].length > 50) {
                    messages[branch] = messages[branch].slice(-50);
                }

                chrome.storage.local.set({ messages });
            });
        } catch (e) {
            console.error('保存消息出错:', e);
        }
    }

    function updateBadge() {
        if (state.unreadCount > 0) {
            badge.textContent = state.unreadCount > 99 ? '99+' : state.unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    // 拖拽功能
    function startDrag(e) {
        if (e.target.closest('.im-action-btn')) return;
        state.isDragging = true;
        chatWindow.classList.add('dragging');

        const rect = chatWindow.getBoundingClientRect();
        state.offsetX = e.clientX - rect.left;
        state.offsetY = e.clientY - rect.top;
    }

    function drag(e) {
        if (!state.isDragging) return;

        let newX = e.clientX - state.offsetX;
        let newY = e.clientY - state.offsetY;

        newX = Math.max(0, Math.min(newX, window.innerWidth - chatWindow.offsetWidth));
        newY = Math.max(0, Math.min(newY, window.innerHeight - chatWindow.offsetHeight));

        chatWindow.style.left = newX + 'px';
        chatWindow.style.top = newY + 'px';
        chatWindow.style.right = 'auto';
        chatWindow.style.bottom = 'auto';
    }

    function stopDrag() {
        state.isDragging = false;
        chatWindow.classList.remove('dragging');
    }

    function startDragTouch(e) {
        if (e.target.closest('.im-action-btn')) return;
        e.preventDefault();
        state.isDragging = true;
        chatWindow.classList.add('dragging');

        const touch = e.touches[0];
        const rect = chatWindow.getBoundingClientRect();
        state.offsetX = touch.clientX - rect.left;
        state.offsetY = touch.clientY - rect.top;
    }

    function dragTouch(e) {
        if (!state.isDragging) return;
        e.preventDefault();

        const touch = e.touches[0];
        let newX = touch.clientX - state.offsetX;
        let newY = touch.clientY - state.offsetY;

        newX = Math.max(0, Math.min(newX, window.innerWidth - chatWindow.offsetWidth));
        newY = Math.max(0, Math.min(newY, window.innerHeight - chatWindow.offsetHeight));

        chatWindow.style.left = newX + 'px';
        chatWindow.style.top = newY + 'px';
        chatWindow.style.right = 'auto';
        chatWindow.style.bottom = 'auto';
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ==================== 页面加载完成后初始化 ====================

    function init() {
        if (state.isPageReady) return;
        state.isPageReady = true;

        console.log('IM Chat Extension 初始化...');

        // 初始注入
        setTimeout(() => {
            detectAndInject();
        }, 1500);

        // 监听DOM变化（带防抖）
        const observer = new MutationObserver(detectAndInjectDebounced);
        
        try {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        } catch (e) {
            console.error('MutationObserver启动失败:', e);
        }
    }

    // 监听来自background的消息
    function setupMessageListener() {
        // 检测chrome API是否可用
        if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.onMessage === 'object') {
            try {
                chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
                    console.log('收到消息:', request);
                    
                    if (request.action === 'openChat') {
                        toggleChat();
                    }
                    if (request.action === 'openChatWithBranch') {
                        if (request.branchName) {
                            openChatWithBranch(request.branchName);
                        }
                    }
                    if (request.action === 'showNotification') {
                        const notification = request.notification;
                        if (notification && notification.content) {
                            addMessage(notification.content, 'received', notification.time || new Date().toISOString());

                            if (chatWindow.classList.contains('hidden')) {
                                state.unreadCount++;
                                updateBadge();
                            }
                        }
                    }

                    // 可选：发送响应
                    if (sendResponse) {
                        sendResponse({ success: true });
                    }
                });
                console.log('消息监听器注册成功');
            } catch (e) {
                console.warn('注册消息监听器时出错:', e);
            }
        } else {
            console.warn('Chrome API不可用，跳过消息监听器注册');
        }
    }

    // 页面加载完成后初始化
    function init() {
        if (state.isPageReady) return;
        state.isPageReady = true;

        console.log('IM Chat Extension 初始化...');

        // 初始注入
        setTimeout(() => {
            detectAndInject();
        }, 1500);

        // 监听DOM变化（带防抖）
        const observer = new MutationObserver(detectAndInjectDebounced);
        
        try {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        } catch (e) {
            console.error('MutationObserver启动失败:', e);
        }

        // 注册消息监听器
        setupMessageListener();
    }

    // 页面加载完成后初始化
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(init, 100);
    } else {
        window.addEventListener('load', () => {
            setTimeout(init, 100);
        });
    }

    console.log('IM Chat Extension loaded (优化版)');
})();