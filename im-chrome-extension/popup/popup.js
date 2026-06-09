/**
 * IM客服助手 - Popup脚本
 * 处理扩展图标点击时的弹窗逻辑
 */

// DOM元素
const loading = document.getElementById('loading');
const loggedInView = document.getElementById('loggedInView');
const loggedOutView = document.getElementById('loggedOutView');
const userName = document.getElementById('userName');
const userAvatar = document.getElementById('userAvatar');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const unreadCount = document.getElementById('unreadCount');
const onlineCount = document.getElementById('onlineCount');
const logoutBtn = document.getElementById('logoutBtn');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const openChatBtn = document.getElementById('openChatBtn');
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const contactListBtn = document.getElementById('contactListBtn');

// 设置开关
const toggles = document.querySelectorAll('.toggle');

/**
 * 初始化
 */
document.addEventListener('DOMContentLoaded', async () => {
    // 检查登录状态
    const result = await chrome.storage.local.get(['isLoggedIn', 'userInfo', 'settings']);
    
    // 隐藏加载，显示对应视图
    loading.classList.add('hidden');
    
    if (result.isLoggedIn && result.userInfo) {
        showLoggedInView(result.userInfo);
    } else {
        showLoggedOutView();
    }

    // 检查连接状态
    checkConnectionStatus();

    // 初始化设置
    initSettings(result.settings);

    // 获取统计信息
    loadStats();
});

/**
 * 显示已登录视图
 */
function showLoggedInView(userInfo) {
    loggedOutView.classList.add('hidden');
    loggedInView.classList.remove('hidden');
    
    userName.textContent = userInfo.username || '用户';
    
    // 设置头像
    if (userInfo.avatar) {
        userAvatar.textContent = '👤';
    }
}

/**
 * 显示未登录视图
 */
function showLoggedOutView() {
    loggedInView.classList.add('hidden');
    loggedOutView.classList.remove('hidden');
}

/**
 * 检查连接状态
 */
async function checkConnectionStatus() {
    try {
        const response = await chrome.runtime.sendMessage({ action: 'getStatus' });
        
        if (response.connected) {
            statusDot.classList.add('online');
            statusDot.classList.remove('offline');
            statusText.textContent = '在线';
        } else {
            statusDot.classList.remove('online');
            statusDot.classList.add('offline');
            statusText.textContent = '离线';
        }
    } catch (error) {
        console.error('检查连接状态失败:', error);
        statusDot.classList.remove('online');
        statusDot.classList.add('offline');
        statusText.textContent = '离线';
    }
}

/**
 * 加载统计数据
 */
async function loadStats() {
    try {
        // 获取未读消息数
        const result = await chrome.storage.local.get(['messages']);
        const messages = result.messages || [];
        const unread = messages.filter(m => m.status !== 'read').length;
        unreadCount.textContent = unread;

        // 获取在线联系人（模拟）
        onlineCount.textContent = '12';
    } catch (error) {
        console.error('加载统计数据失败:', error);
    }
}

/**
 * 初始化设置
 */
function initSettings(settings) {
    settings = settings || {
        notifications: true,
        sound: true,
        autoLogin: false
    };

    toggles.forEach(toggle => {
        const setting = toggle.dataset.setting;
        if (settings[setting]) {
            toggle.classList.add('active');
        } else {
            toggle.classList.remove('active');
        }
    });
}

/**
 * 保存设置
 */
async function saveSetting(setting, value) {
    const result = await chrome.storage.local.get(['settings']);
    const settings = result.settings || {};
    settings[setting] = value;
    await chrome.storage.local.set({ settings });
}

// 事件监听器

// 登录按钮
loginBtn.addEventListener('click', async () => {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username || !password) {
        alert('请输入用户名和密码');
        return;
    }

    try {
        const response = await chrome.runtime.sendMessage({
            action: 'login',
            credentials: { username, password }
        });

        if (response.success) {
            showLoggedInView(response.userInfo);
            checkConnectionStatus();
        } else {
            alert('登录失败，请检查用户名和密码');
        }
    } catch (error) {
        console.error('登录失败:', error);
        alert('登录失败，请稍后重试');
    }
});

// 注册按钮（模拟）
registerBtn.addEventListener('click', () => {
    alert('注册功能开发中，请联系管理员');
});

// 退出登录
logoutBtn.addEventListener('click', async () => {
    try {
        await chrome.runtime.sendMessage({ action: 'logout' });
        showLoggedOutView();
    } catch (error) {
        console.error('退出登录失败:', error);
    }
});

// 打开聊天窗口
openChatBtn.addEventListener('click', async () => {
    try {
        // 获取当前标签页
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // 检查是否在TMS页面
        if (tab.url && tab.url.includes('tms.ronghuiwl.com')) {
            // 发送消息打开聊天窗口
            await chrome.tabs.sendMessage(tab.id, { action: 'openChat' });
            window.close();
        } else {
            alert('请在TMS系统页面使用此功能');
        }
    } catch (error) {
        console.error('打开聊天窗口失败:', error);
        alert('请先打开TMS系统页面');
    }
});

// 查看历史记录
viewHistoryBtn.addEventListener('click', async () => {
    try {
        const response = await chrome.runtime.sendMessage({
            action: 'getMessages',
            limit: 20
        });

        if (response.messages && response.messages.length > 0) {
            const messages = response.messages.map(m => 
                `${m.from || '我'}: ${m.content}`
            ).join('\n');
            alert(`最近消息:\n\n${messages}`);
        } else {
            alert('暂无消息记录');
        }
    } catch (error) {
        console.error('获取消息历史失败:', error);
    }
});

// 联系人列表
contactListBtn.addEventListener('click', () => {
    alert('联系人列表功能开发中');
});

// 设置开关
toggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
        toggle.classList.toggle('active');
        const setting = toggle.dataset.setting;
        const value = toggle.classList.contains('active');
        saveSetting(setting, value);
    });
});

// 键盘快捷键
document.addEventListener('keydown', (e) => {
    // Enter键登录
    if (e.key === 'Enter' && !loggedInView.classList.contains('hidden') === false) {
        if (document.activeElement === usernameInput || 
            document.activeElement === passwordInput) {
            loginBtn.click();
        }
    }
});
