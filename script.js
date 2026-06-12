AOS.init({ duration: 800, once: true });

// ========== إعدادات API مع مفتاحك الخاص ==========
const API_TOKEN = 'LTUA2UTNAIW5SSG5';
// روابط API الصحيحة حسب نوع الأصل (من AllTick)
const BASE_URL_CRYPTO = 'https://quote.alltick.io/quote-b-api';
const BASE_URL_STOCKS = 'https://quote.alltick.io/quote-stock-b-api';

// ========== نظام المستخدمين المتعددين (بدون تغيير) ==========
let usersDB = [];
let currentUserId = null;

// تحميل البيانات من localStorage
function loadUsers() {
    const stored = localStorage.getItem('trading_users');
    if (stored) {
        usersDB = JSON.parse(stored);
    } else {
        // إنشاء مستخدم افتراضي
        usersDB = [
            {
                id: '1',
                name: ' مناهل عبدالله.',
                avatar: 'https://i.pravatar.cc/40?u=1',
                portfolio: {
                    BTC: { amount: 0.25, price: 43210 },
                    ETH: { amount: 2.5, price: 2310 },
                    AAPL: { amount: 50, price: 175.30 },
                    TSLA: { amount: 12, price: 248.40 },
                    USD: 24658
                },
                openOrders: [
                    { id: 1, symbol: 'BTC/USD', side: 'buy', type: 'market', amount: 0.001, price: 43200, status: 'قيد التنفيذ' },
                    { id: 2, symbol: 'ETH/USD', side: 'sell', type: 'limit', amount: 0.5, price: 2300, status: 'معلق' },
                    { id: 3, symbol: 'AAPL', side: 'buy', type: 'stop', amount: 10, price: 175, status: 'Stop-Limit' }
                ]
            },
            {
                id: '2',
                name: 'ابو عبدالله ',
                avatar: 'https://i.pravatar.cc/40?u=2',
                portfolio: { BTC: { amount: 0.1, price: 43210 }, ETH: { amount: 5, price: 2310 }, USD: 50000 },
                openOrders: []
            }
        ];
    }
    if (!currentUserId && usersDB.length > 0) {
        currentUserId = usersDB[0].id;
    }
    saveUsers();
}

function saveUsers() {
    localStorage.setItem('trading_users', JSON.stringify(usersDB));
}

// الحصول على بيانات المستخدم الحالي
function getCurrentUser() {
    return usersDB.find(u => u.id === currentUserId) || usersDB[0];
}

// تحديث واجهة المستخدم بعد تغيير المستخدم
function refreshUIForCurrentUser() {
    const user = getCurrentUser();
    if (!user) return;
    document.getElementById('usernameDisplay').innerText = user.name;
    document.getElementById('dropdownUsername').innerText = user.name;
    document.getElementById('userAvatar').src = user.avatar || 'https://i.pravatar.cc/40?u=' + user.id;
    document.getElementById('dropdownAvatar').src = user.avatar || 'https://i.pravatar.cc/40?u=' + user.id;

    window.portfolio = user.portfolio || { USD: 100000 };
    window.openOrders = user.openOrders || [];

    updatePortfolioUI();
    updateOpenOrders();
}

// دالة تعديل حاسبة الأرباح
function editProfitCalculator() {
    // الحصول على القيم الحالية
    let investment = document.getElementById('calcInvestment').innerText.replace('$', '').replace(',', '');
    let entry = document.getElementById('calcEntry').innerText.replace('$', '').replace(',', '');
    let exit = document.getElementById('calcExit').innerText.replace('$', '').replace(',', '');
    let amount = document.getElementById('calcAmount').innerText.split(' ')[0]; // فقط الرقم

    // طلب إدخال قيم جديدة
    let newInvestment = prompt('أدخل قيمة الاستثمار ($):', investment);
    if (newInvestment === null) return;
    let newEntry = prompt('أدخل سعر الدخول ($):', entry);
    if (newEntry === null) return;
    let newExit = prompt('أدخل سعر الخروج ($):', exit);
    if (newExit === null) return;
    let newAmount = prompt('أدخل الكمية:', amount);
    if (newAmount === null) return;

    // التحقق من صحة الإدخالات
    newInvestment = parseFloat(newInvestment);
    newEntry = parseFloat(newEntry);
    newExit = parseFloat(newExit);
    newAmount = parseFloat(newAmount);

    if (isNaN(newInvestment) || isNaN(newEntry) || isNaN(newExit) || isNaN(newAmount)) {
        showNotification('❌ قيم غير صالحة');
        return;
    }

    // تحديث العناصر
    document.getElementById('calcInvestment').innerText = '$' + newInvestment.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    document.getElementById('calcEntry').innerText = '$' + newEntry.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    document.getElementById('calcExit').innerText = '$' + newExit.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    document.getElementById('calcAmount').innerText = newAmount.toFixed(3) + ' ' + document.getElementById('tradeSymbol').value.split('/')[0];

    // حساب الربح
    let profit = (newExit - newEntry) * newAmount;
    let profitPercent = (profit / (newEntry * newAmount)) * 100;
    let profitElement = document.getElementById('calcProfit');
    profitElement.innerHTML = `<span>الربح المقدر:</span><span class="${profit >= 0 ? 'text-green-400' : 'text-red-400'}">${profit >= 0 ? '+' : ''}$${profit.toFixed(2)} (${profitPercent.toFixed(2)}%)</span>`;

    showNotification('✅ تم تحديث حاسبة الأرباح');
}

// دوال إدارة المستخدمين (بدون تغيير)
function switchUser(userId) {
    currentUserId = userId;
    saveUsers();
    refreshUIForCurrentUser();
    showNotification(`تم التبديل إلى ${getCurrentUser().name}`);
    toggleDropdown(false);
}

function addNewUser() {
    document.getElementById('userModal').classList.remove('hidden');
    document.getElementById('userModal').classList.add('flex');
}

function closeUserModal() {
    document.getElementById('userModal').classList.add('hidden');
    document.getElementById('userModal').classList.remove('flex');
}

function createNewUser() {
    const name = document.getElementById('newUserName').value.trim();
    if (!name) {
        showNotification('الرجاء إدخال الاسم');
        return;
    }
    const fileInput = document.getElementById('newUserAvatar');
    let avatar = 'https://i.pravatar.cc/40?u=' + Date.now();
    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            avatar = e.target.result;
            finishCreateUser(name, avatar);
        };
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        finishCreateUser(name, avatar);
    }
}

function finishCreateUser(name, avatar) {
    const newUser = {
        id: Date.now().toString(),
        name: name,
        avatar: avatar,
        portfolio: { USD: 100000 },
        openOrders: []
    };
    usersDB.push(newUser);
    currentUserId = newUser.id;
    saveUsers();
    refreshUIForCurrentUser();
    closeUserModal();
    showNotification(`مرحباً ${name}!`);
}

function editUsername() {
    const user = getCurrentUser();
    const newName = prompt('أدخل الاسم الجديد:', user.name);
    if (newName && newName.trim() !== '') {
        user.name = newName.trim();
        saveUsers();
        refreshUIForCurrentUser();
        showNotification('تم تغيير الاسم');
    }
    return false;
}

function editAvatar() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const user = getCurrentUser();
                user.avatar = event.target.result;
                saveUsers();
                refreshUIForCurrentUser();
                showNotification('تم تغيير الصورة');
            };
            reader.readAsDataURL(file);
        }
    };
    input.click();
    return false;
}

function updateUserSwitchList() {
    const container = document.getElementById('userSwitchList');
    const currentUser = getCurrentUser();
    let html = '';
    usersDB.forEach(user => {
        if (user.id !== currentUser.id) {
            html += `<a href="#" class="block px-4 py-2 hover:bg-gray-700 flex items-center gap-2" onclick="switchUser('${user.id}'); return false;">
                <img src="${user.avatar}" class="w-6 h-6 rounded-full"> ${user.name}
            </a>`;
        }
    });
    if (html === '') {
        html = '<div class="px-4 py-2 text-gray-500">لا يوجد مستخدمين آخرين</div>';
    }
    container.innerHTML = html;
}

function toggleDropdown(show) {
    const dd = document.getElementById('userDropdown');
    if (show === undefined) {
        dd.classList.toggle('hidden');
    } else {
        if (show) dd.classList.remove('hidden');
        else dd.classList.add('hidden');
    }
    if (!dd.classList.contains('hidden')) {
        updateUserSwitchList();
    }
}

document.getElementById('userMenuBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleDropdown();
});

// ===== دوال فتح/إغلاق مودال لوحة الأرباح المضمّنة =====
function openProfitDashboard(url) {
    const modal = document.getElementById('profitDashboardModal');
    const frame = document.getElementById('profitFrame');
    if (!modal || !frame) return;
    frame.src = url || 'CR/index.html';
    modal.classList.remove('hidden');
    modal.classList.add('flex', 'active');
}

function closeProfitDashboard() {
    const modal = document.getElementById('profitDashboardModal');
    const frame = document.getElementById('profitFrame');
    if (!modal || !frame) return;
    modal.classList.remove('active', 'flex');
    modal.classList.add('hidden');
    // تفريغ المصدر لمنع التشغيل عند الإغلاق
    frame.src = '';
}

// إغلاق المودال عند النقر على الخلفية
document.addEventListener('click', function(e) {
    const modal = document.getElementById('profitDashboardModal');
    if (!modal) return;
    if (modal.classList.contains('active') && e.target === modal) {
        closeProfitDashboard();
    }
});

// إضافة اختصار لروابط تفتح اللوحة داخل المودال (إن وُجدت)
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('a[href$="CR/index.html"]').forEach(a => {
        a.addEventListener('click', function(e) {
            e.preventDefault();
            openProfitDashboard(this.getAttribute('href'));
        });
    });
});

document.addEventListener('click', (e) => {
    const btn = document.getElementById('userMenuBtn');
    const dd = document.getElementById('userDropdown');
    if (!btn.contains(e.target) && !dd.contains(e.target)) {
        dd.classList.add('hidden');
    }
});

function showNotification(msg) {
    let toast = document.getElementById('toast');
    document.getElementById('toastMessage').innerText = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function show2FADialog() {
    showNotification('إعدادات الأمان (قريباً)');
}

function logout() {
    showNotification('تم تسجيل الخروج');
}

function editBalance() {
    const user = getCurrentUser();
    let newBalance = prompt('أدخل الرصيد الجديد (USD):', user.portfolio.USD);
    if (newBalance !== null && !isNaN(parseFloat(newBalance)) && isFinite(newBalance)) {
        newBalance = parseFloat(newBalance);
        if (newBalance >= 0) {
            user.portfolio.USD = newBalance;
            saveUsers();
            refreshUIForCurrentUser();
            showNotification('تم تعديل الرصيد بنجاح');
        } else {
            showNotification('الرجاء إدخال قيمة موجبة');
        }
    } else {
        showNotification('تم إلغاء التعديل أو إدخال قيمة غير صحيحة');
    }
    return false;
}

// ========== دوال الأزرار الجديدة (الثيمات، النسخة الاحتياطية، دفتر اليومية، السحب) ==========

// 1. الثيمات
function themesAction() {
    const body = document.body;
    if (body.classList.contains('light-theme')) {
        body.classList.remove('light-theme');
        localStorage.setItem('theme', 'dark');
        showNotification('🌙 تم التبديل إلى الوضع الداكن');
    } else {
        body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
        showNotification('☀️ تم التبديل إلى الوضع الفاتح');
    }
}

// استعادة الثيم المحفوظ
(function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
    }
})();

// 2. النسخة الاحتياطية
function backupAction() {
    // تجهيز البيانات للتصدير
    const backupData = {
        users: usersDB,
        timestamp: new Date().toISOString(),
        version: '1.0'
    };
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `استثمارتك_نسخة_احتياطية_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('✅ تم إنشاء النسخة الاحتياطية وتحميلها');
}

// 3. دفتر اليومية (الأسعار اليومية)
function journalAction() {
    document.getElementById('journalModal').classList.add('active');
    updateJournalTable();
}

function closeJournalModal() {
    document.getElementById('journalModal').classList.remove('active');
}

function updateJournalTable() {
    const tbody = document.getElementById('journalTableBody');
    let html = '';
    assets.forEach(asset => {
        const open = (asset.price * (1 + (Math.random() * 0.02 - 0.01))).toFixed(2);
        const high = (Math.max(asset.price, open) * (1 + Math.random() * 0.01)).toFixed(2);
        const low = (Math.min(asset.price, open) * (1 - Math.random() * 0.01)).toFixed(2);
        const close = asset.price.toFixed(2);
        const change = ((close - open) / open * 100).toFixed(2);
        const changeClass = change >= 0 ? 'up' : 'down';
        html += `<tr class="border-b border-gray-700">
            <td class="p-2"><i class="${asset.icon} ml-2"></i>${asset.symbol}</td>
            <td class="p-2">$${open}</td>
            <td class="p-2">$${high}</td>
            <td class="p-2">$${low}</td>
            <td class="p-2">$${close}</td>
            <td class="p-2 ${changeClass}">${change}%</td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function refreshJournal() {
    updateJournalTable();
    showNotification('تم تحديث بيانات دفتر اليومية');
}

// 4. سحب الرصيد
function openWithdrawModal() {
    document.getElementById('withdrawModal').classList.add('active');
}

function closeWithdrawModal() {
    document.getElementById('withdrawModal').classList.remove('active');
    // إغلاق اللوحة الجانبية إذا كانت مفتوحة
    closeWithdrawPanel();
}

// دوال السحب الداخلية
function initWithdraw() {
    const withdrawBtn = document.getElementById('withdrawBtn');
    const msgBox = document.getElementById('withdrawMsgBox');
    const msgText = document.getElementById('withdrawMsgText');
    const msgClose = document.getElementById('withdrawMsgClose');
    const historyList = document.getElementById('withdrawHistoryList');
    const historyPanel = document.getElementById('withdrawHistoryPanel');
    const historyOverlay = document.getElementById('withdrawHistoryOverlay');
    const historyCloseBtn = document.getElementById('withdrawHistoryCloseBtn');
    const openHistoryBtn = document.getElementById('withdrawOpenHistoryBtn');
    const empty = document.getElementById('withdrawHistoryEmpty');

    let hideTimeout = null;

    function hideMessage() {
        msgBox.classList.remove('visible', 'error');
        msgText.textContent = '';
        if (hideTimeout) clearTimeout(hideTimeout);
    }

    function openPanel() {
        historyPanel.classList.add('open');
        historyOverlay.classList.add('open');
        historyPanel.setAttribute('aria-hidden', 'false');
        empty.style.display = historyList.children.length ? 'none' : 'block';
    }

    function closePanel() {
        historyPanel.classList.remove('open');
        historyOverlay.classList.remove('open');
        historyPanel.setAttribute('aria-hidden', 'true');
    }

    window.closeWithdrawPanel = closePanel; // لتتمكن من الإغلاق من الخارج

    withdrawBtn.addEventListener('click', function(e) {
        e.preventDefault();
        msgText.textContent = 'فشل في التحويل بسبب عدم دفع الرسوم. المبلغ المتبقي عليك.';
        msgBox.classList.add('visible', 'error');
        msgBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        msgClose.focus();

        // أضف مدخلة إلى سجل العمليات
        const li = document.createElement('li');
        li.className = 'error';
        const time = new Date();
        const timeStr = time.toLocaleString('ar-EG');
        li.innerHTML = '<strong>فشل تحويل</strong> — لم يتم دفع الرسوم<span class="time">' + timeStr + '</span>';
        historyList.prepend(li);
        empty.style.display = 'none';

        if (historyList.children.length > 20) {
            historyList.removeChild(historyList.lastChild);
        }

        if (hideTimeout) clearTimeout(hideTimeout);
        hideTimeout = setTimeout(hideMessage, 30000);
    });

    msgClose.addEventListener('click', hideMessage);
    historyCloseBtn.addEventListener('click', closePanel);
    historyOverlay.addEventListener('click', closePanel);
    openHistoryBtn.addEventListener('click', openPanel);
}

// تنفيذ تهيئة السحب بعد تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWithdraw);
} else {
    initWithdraw();
}

// ========== قائمة الأصول مع رموز AllTick الصحيحة + عملات رقمية جديدة ==========
let assets = [
    // العملات الرقمية
    { symbol: 'BTC/USD', code: 'BTCUSD', name: 'بيتكوين', category: 'crypto', price: 43210, change: 3.2, high: 44200, low: 42100, volume: '32.5B', icon: 'fab fa-bitcoin text-orange-500', apiCode: 'BTCUSD' },
    { symbol: 'ETH/USD', code: 'ETHUSD', name: 'إيثريوم', category: 'crypto', price: 2310, change: 1.8, high: 2350, low: 2280, volume: '18.2B', icon: 'fab fa-ethereum text-blue-400', apiCode: 'ETHUSD' },
    { symbol: 'BNB/USD', code: 'BNBUSD', name: 'بي إن بي', category: 'crypto', price: 312, change: 2.1, high: 318, low: 305, volume: '2.1B', icon: 'fab fa-btc text-yellow-500', apiCode: 'BNBUSD' },
    { symbol: 'SOL/USD', code: 'SOLUSD', name: 'سولانا', category: 'crypto', price: 98.5, change: 5.4, high: 102, low: 95, volume: '1.8B', icon: 'fas fa-sun text-green-400', apiCode: 'SOLUSD' },
    { symbol: 'XRP/USD', code: 'XRPUSD', name: 'ريبل', category: 'crypto', price: 0.52, change: -0.8, high: 0.53, low: 0.51, volume: '1.2B', icon: 'fas fa-chart-line text-blue-300', apiCode: 'XRPUSD' },
    { symbol: 'ADA/USD', code: 'ADAUSD', name: 'كاردانو', category: 'crypto', price: 0.38, change: 1.2, high: 0.39, low: 0.37, volume: '0.9B', icon: 'fas fa-circle text-blue-500', apiCode: 'ADAUSD' },
    { symbol: 'DOGE/USD', code: 'DOGEUSD', name: 'دوجكوين', category: 'crypto', price: 0.12, change: 3.5, high: 0.125, low: 0.115, volume: '0.5B', icon: 'fas fa-dog text-yellow-400', apiCode: 'DOGEUSD' },
    { symbol: 'DOT/USD', code: 'DOTUSD', name: 'بولكادوت', category: 'crypto', price: 6.8, change: 2.3, high: 6.9, low: 6.6, volume: '0.4B', icon: 'fas fa-circle-dot text-pink-400', apiCode: 'DOTUSD' },
    { symbol: 'MATIC/USD', code: 'MATICUSD', name: 'بوليجون', category: 'crypto', price: 0.85, change: -1.1, high: 0.87, low: 0.83, volume: '0.3B', icon: 'fas fa-hexagon text-purple-400', apiCode: 'MATICUSD' },
    { symbol: 'LINK/USD', code: 'LINKUSD', name: 'تشين لينك', category: 'crypto', price: 14.2, change: 2.7, high: 14.5, low: 13.9, volume: '0.6B', icon: 'fas fa-link text-blue-400', apiCode: 'LINKUSD' },
    { symbol: 'UNI/USD', code: 'UNIUSD', name: 'يوني سواب', category: 'crypto', price: 5.9, change: 0.9, high: 6.0, low: 5.8, volume: '0.2B', icon: 'fab fa-unicorn text-pink-300', apiCode: 'UNIUSD' },
    { symbol: 'AVAX/USD', code: 'AVAXUSD', name: 'أفالانش', category: 'crypto', price: 32.1, change: 4.2, high: 33.0, low: 31.5, volume: '0.7B', icon: 'fas fa-mountain text-red-400', apiCode: 'AVAXUSD' },
    // الأسهم
    { symbol: 'AAPL/USD', code: 'AAPL', name: 'أبل', category: 'stock', price: 175.30, change: 1.2, high: 177.20, low: 173.50, volume: '45.2B', icon: 'fab fa-apple text-gray-300', apiCode: 'AAPL' },
    { symbol: 'TSLA/USD', code: 'TSLA', name: 'تسلا', category: 'stock', price: 248.40, change: -0.5, high: 252.00, low: 245.30, volume: '28.1B', icon: 'fas fa-car text-red-500', apiCode: 'TSLA' },
    { symbol: 'GOOGL/USD', code: 'GOOGL', name: 'جوجل', category: 'stock', price: 138.20, change: 0.9, high: 139.80, low: 137.10, volume: '22.3B', icon: 'fab fa-google text-yellow-500', apiCode: 'GOOGL' },
    { symbol: 'MSFT/USD', code: 'MSFT', name: 'مايكروسوفت', category: 'stock', price: 332.50, change: 0.7, high: 335.00, low: 330.20, volume: '30.1B', icon: 'fab fa-microsoft text-blue-500', apiCode: 'MSFT' }
];

// ========== دوال جلب البيانات الحقيقية من AllTick ==========

// دالة لجلب السعر الحقيقي (ticker)
async function fetchRealPrice(asset) {
    try {
        const baseUrl = asset.category === 'crypto' ? BASE_URL_CRYPTO : BASE_URL_STOCKS;
        const queryData = btoa(JSON.stringify({
            trace: "1",
            data: {
                code_list: [asset.apiCode],
                kline_type: 1,
                kline_timestamp_end: 0,
                query_kline_num: 1,
                adjust_type: 0
            }
        }));

        const url = `${baseUrl}/kline?token=${API_TOKEN}&query=${encodeURIComponent(queryData)}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data && data.data && data.data[0] && data.data[0].kline_list && data.data[0].kline_list[0]) {
            const kline = data.data[0].kline_list[0];
            return {
                price: kline.c,
                high: kline.h,
                low: kline.l
            };
        }
        return null;
    } catch (error) {
        console.error('خطأ في جلب السعر:', error);
        return null;
    }
}

// دالة لجلب بيانات الشموع (Candles) الحقيقية
async function fetchRealCandles(asset, timeframe) {
    try {
        const klineTypeMap = {
            '5m': 5,
            '1h': 60,
            '4h': 240,
            '1d': 1440,
            '1w': 10080
        };

        const baseUrl = asset.category === 'crypto' ? BASE_URL_CRYPTO : BASE_URL_STOCKS;
        const queryData = btoa(JSON.stringify({
            trace: "1",
            data: {
                code_list: [asset.apiCode],
                kline_type: klineTypeMap[timeframe] || 60,
                kline_timestamp_end: 0,
                query_kline_num: 200,
                adjust_type: 0
            }
        }));

        const url = `${baseUrl}/kline?token=${API_TOKEN}&query=${encodeURIComponent(queryData)}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data && data.data && data.data[0] && data.data[0].kline_list) {
            return data.data[0].kline_list.map(kline => ({
                time: kline.t,
                open: kline.o,
                high: kline.h,
                low: kline.l,
                close: kline.c
            })).reverse();
        }
        return generateMockCandles(asset.price || 43210, 500, 100);
    } catch (error) {
        console.error('خطأ في جلب الشموع:', error);
        return generateMockCandles(asset.price || 43210, asset.category === 'crypto' ? 500 : 20, 100);
    }
}

// دالة تحديث جميع الأسعار
async function updateAllPrices() {
    for (let asset of assets) {
        const realData = await fetchRealPrice(asset);
        if (realData) {
            asset.price = realData.price;
            asset.high = realData.high.toFixed(2);
            asset.low = realData.low.toFixed(2);
            if (asset.prevPrice) {
                asset.change = ((asset.price - asset.prevPrice) / asset.prevPrice * 100).toFixed(1);
            }
            asset.prevPrice = asset.price;
        }
    }

    updateTicker();
    updateAssetsTable();

    let sym = document.getElementById('tradeSymbol').value;
    let asset = assets.find(a => a.symbol === sym);
    if (asset) {
        document.getElementById('currentPrice').innerText = asset.price.toFixed(2);
        document.getElementById('highPrice').innerText = asset.high;
        document.getElementById('lowPrice').innerText = asset.low;
    }
    updateOrderBook(sym);
}

// دالة تحديث الرسم البياني بالبيانات الحقيقية
async function updateChart(symbol, timeframe) {
    let asset = assets.find(a => a.symbol === symbol);
    if (!asset) return;

    document.getElementById('currentPrice').innerHTML = '<span class="loading-spinner"></span> جاري التحميل...';

    const candles = await fetchRealCandles(asset, timeframe);

    if (chartSeries) {
        chartSeries.setData(candles);
    } else {
        const chart = LightweightCharts.createChart(document.getElementById('tv_chart'), {
            layout: { background: { color: '#1a212b' }, textColor: '#d1d5db' },
            grid: { vertLines: { color: '#2a3744' }, horzLines: { color: '#2a3744' } },
            rightPriceScale: { borderColor: '#3b4a5a' },
            timeScale: { borderColor: '#3b4a5a', timeVisible: true }
        });
        chartSeries = chart.addCandlestickSeries({
            upColor: '#22c55e', downColor: '#ef4444', borderDownColor: '#ef4444',
            borderUpColor: '#22c55e', wickDownColor: '#ef4444', wickUpColor: '#22c55e'
        });
        chartSeries.setData(candles);
    }

    if (asset.price) {
        document.getElementById('currentPrice').innerText = asset.price.toFixed(2);
        document.getElementById('highPrice').innerText = asset.high;
        document.getElementById('lowPrice').innerText = asset.low;
    }
}

// دالة مساعدة لتوليد شموع وهمية (احتياطي)
function generateMockCandles(basePrice, volatility, count) {
    let data = [];
    let now = Math.floor(Date.now() / 1000);
    for (let i = count; i >= 0; i--) {
        let time = now - i * 3600;
        let open = basePrice + (Math.random() - 0.5) * volatility;
        let close = open + (Math.random() - 0.5) * volatility * 0.5;
        let high = Math.max(open, close) + Math.random() * volatility * 0.3;
        let low = Math.min(open, close) - Math.random() * volatility * 0.3;
        data.push({ time, open, high, low, close });
        basePrice = close;
    }
    return data;
}

// ========== دوال التحديث ==========
function updatePortfolioUI() {
    const user = getCurrentUser();
    const portfolio = user.portfolio;
    const container = document.getElementById('portfolioItems');
    let html = '';
    let total = 0;
    for (let [sym, data] of Object.entries(portfolio)) {
        if (sym === 'USD') continue;
        let value = data.amount * data.price;
        total += value;
        let asset = assets.find(a => a.symbol.startsWith(sym));
        let icon = asset ? asset.icon : 'fas fa-circle';
        html += `<div class="flex justify-between items-center border-b border-gray-800 pb-2">
            <span class="flex items-center gap-2"><i class="${icon}"></i> ${sym}</span>
            <span class="font-medium">${data.amount} <span class="text-gray-400 text-sm">≈ $${formatNumber(value)}</span></span>
        </div>`;
    }
    total += portfolio.USD;
    container.innerHTML = html;
    document.getElementById('totalPortfolioValue').innerText = '$' + formatNumber(total);
    document.getElementById('availableCash').innerText = '$' + formatNumber(portfolio.USD);
    let invested = total - portfolio.USD;
    let percent = total > 0 ? ((invested / total) * 100).toFixed(1) : 0;
    document.getElementById('investmentBar').style.width = percent + '%';
    document.getElementById('investmentPercent').innerText = `نسبة الاستثمار ${percent}%`;
    document.getElementById('totalBalance').innerText = '$' + formatNumber(total);
    document.getElementById('availableBalance').innerText = '$' + formatNumber(portfolio.USD);
    document.getElementById('investedAmount').innerText = '$' + formatNumber(invested) + ' مستثمر';
    updatePortfolioChart();
}

function updateOpenOrders() {
    const user = getCurrentUser();
    const openOrders = user.openOrders || [];
    const list = document.getElementById('openOrdersList');
    list.innerHTML = openOrders.map(o => `
        <div class="bg-gray-800/40 p-3 rounded-xl flex justify-between items-center">
            <div><span class="${o.side === 'buy' ? 'text-green-400' : 'text-red-400'}">${o.side === 'buy' ? '▲ شراء' : '▼ بيع'}</span> ${o.symbol}</div>
            <div>${o.amount} @ $${o.price}</div>
            <span class="text-xs text-gray-400">${o.status}</span>
        </div>
    `).join('');
    document.getElementById('openOrdersCount').innerText = openOrders.length + ' أوامر';
    document.getElementById('openPositions').innerHTML = openOrders.length + ' <span class="text-sm text-gray-400 mr-2">' + openOrders.filter(o => o.side === 'buy').length + ' × ' + openOrders.filter(o => o.side === 'sell').length + '</span>';
    let profitable = openOrders.filter(o => o.status.includes('مربح')).length;
    document.getElementById('positionsRatio').innerText = profitable + ' مربحة / ' + (openOrders.length - profitable) + ' خاسرة';
}

function updateTicker() {
    const tickerEl = document.getElementById('ticker');
    const items = assets.map(a => `<span class="ticker-item"><i class="${a.icon} ml-1"></i> ${a.symbol}: $${a.price} <span class="${a.change >= 0 ? 'up' : 'down'}">${a.change >= 0 ? '▲' : '▼'}${Math.abs(a.change)}%</span></span>`).join('');
    tickerEl.innerHTML = items;
}

function updateAssetsTable(filter = 'all', search = '') {
    const tbody = document.getElementById('assetsTableBody');
    let filtered = assets.filter(a => (filter === 'all' || a.category === filter) &&
        (a.symbol.toLowerCase().includes(search.toLowerCase()) || a.name.includes(search)));
    tbody.innerHTML = filtered.map(a => `
        <tr>
            <td><i class="${a.icon} ml-2"></i> ${a.name} (${a.symbol})</td>
            <td class="font-bold">$${a.price.toFixed(2)}</td>
            <td class="${a.change >= 0 ? 'up' : 'down'}">${a.change >= 0 ? '+' : ''}${a.change}%</td>
            <td>$${a.high}</td>
            <td>$${a.low}</td>
            <td>$${a.volume}</td>
            <td><button class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded-lg text-sm" onclick="quickTrade('${a.symbol}')">تداول</button></td>
        </tr>
    `).join('');
}

function updateOrderBook(symbol = 'BTC/USD') {
    let asset = assets.find(a => a.symbol === symbol);
    let basePrice = asset ? asset.price : 43210;
    let sells = '', buys = '';
    for (let i = 0; i < 3; i++) {
        let price = basePrice + (i + 1) * 10;
        let qty = (Math.random() * 2 + 0.1).toFixed(3);
        let total = (price * qty).toFixed(0);
        sells += `<div class="grid grid-cols-3 gap-2 text-sm text-red-400"><span>${price.toFixed(2)}</span><span>${qty}</span><span>${total}</span></div>`;
        price = basePrice - (i + 1) * 10;
        qty = (Math.random() * 2 + 0.1).toFixed(3);
        total = (price * qty).toFixed(0);
        buys += `<div class="grid grid-cols-3 gap-2 text-sm text-green-400"><span>${price.toFixed(2)}</span><span>${qty}</span><span>${total}</span></div>`;
    }
    document.getElementById('orderBookSells').innerHTML = sells;
    document.getElementById('orderBookBuys').innerHTML = buys;
    document.getElementById('orderBookMid').innerHTML = `<span>${basePrice.toFixed(2)}</span><span>5.500</span><span>${(basePrice * 5.5).toFixed(0)}</span>`;

    let trades = '';
    for (let i = 0; i < 3; i++) {
        let price = basePrice + (Math.random() * 50 - 25);
        let side = Math.random() > 0.5 ? 'green' : 'red';
        let arrow = side === 'green' ? '▲' : '▼';
        let qty = (Math.random() * 0.5 + 0.01).toFixed(3);
        let time = Math.floor(Math.random() * 60) + 's';
        trades += `<div class="flex justify-between"><span class="text-${side}-400">${arrow} $${price.toFixed(2)}</span><span>${qty} ${symbol.split('/')[0]}</span><span class="text-gray-400">${time}</span></div>`;
    }
    document.getElementById('recentTrades').innerHTML = trades;
}

function updatePortfolioChart() {
    const user = getCurrentUser();
    const portfolio = user.portfolio;
    let ctx = document.getElementById('portfolioChart').getContext('2d');
    let labels = [];
    let data = [];
    let colors = [];
    for (let [sym, val] of Object.entries(portfolio)) {
        if (sym === 'USD') continue;
        labels.push(sym);
        data.push(val.amount * val.price);
        if (sym === 'BTC') colors.push('#f97316');
        else if (sym === 'ETH') colors.push('#3b82f6');
        else if (sym === 'AAPL') colors.push('#9ca3af');
        else if (sym === 'TSLA') colors.push('#ef4444');
        else colors.push('#22c55e');
    }
    if (portfolio.USD > 0) {
        labels.push('USD');
        data.push(portfolio.USD);
        colors.push('#22c55e');
    }
    if (window.portfolioChartInstance) window.portfolioChartInstance.destroy();
    window.portfolioChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, cutout: '70%' }
    });
    let total = data.reduce((a, b) => a + b, 0);
    let legendHtml = labels.map((l, i) => `<span><span class="inline-block w-3 h-3 rounded-full ml-1" style="background:${colors[i]};"></span> ${l} ${((data[i] / total) * 100).toFixed(1)}%</span>`).join('');
    document.getElementById('portfolioLegend').innerHTML = legendHtml;
}

function formatNumber(x) {
    return x.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
}

function executeTrade(side) {
    let symbol = document.getElementById('tradeSymbol').value;
    let type = document.getElementById('orderType').value;
    let amount = parseFloat(document.getElementById('orderAmount').value);
    let asset = assets.find(a => a.symbol === symbol);
    if (!asset) return;
    let price = asset.price;
    let total = amount * price;
    let base = symbol.split('/')[0];

    const user = getCurrentUser();
    const portfolio = user.portfolio;
    const openOrders = user.openOrders;

    if (side === 'buy') {
        if (portfolio.USD < total) {
            showNotification('⚠️ رصيد غير كافي (استخدم الرصيد الافتراضي)');
            return;
        }
        portfolio.USD -= total;
        if (!portfolio[base]) portfolio[base] = { amount: 0, price: price };
        portfolio[base].amount += amount;
        portfolio[base].price = price;
        showNotification(`✅ تم شراء ${amount} ${base} بمبلغ $${total.toFixed(2)}`);
    } else {
        if (!portfolio[base] || portfolio[base].amount < amount) {
            showNotification(`⚠️ كمية غير كافية من ${base} للبيع`);
            return;
        }
        portfolio[base].amount -= amount;
        portfolio.USD += total;
        if (portfolio[base].amount <= 0) delete portfolio[base];
        showNotification(`✅ تم بيع ${amount} ${base} بمبلغ $${total.toFixed(2)}`);
    }
    let newOrder = {
        id: openOrders.length + 1,
        symbol: symbol,
        side: side,
        type: type,
        amount: amount,
        price: price,
        status: 'منفذ'
    };
    openOrders.push(newOrder);
    saveUsers();
    refreshUIForCurrentUser();
    updateOrderBook(symbol);
}

function quickTrade(symbol) {
    document.getElementById('tradeSymbol').value = symbol;
    showNotification(`تم تحديد ${symbol} للتداول`);
}

// متغير الرسم البياني
let chartSeries = null;

// ========== التهيئة ==========
window.onload = async function() {
    loadUsers();
    refreshUIForCurrentUser();

    updateTicker();
    updateAssetsTable();

    await updateAllPrices();
    await updateChart('BTC/USD', '1h');

    document.getElementById('assetSearch').addEventListener('input', function() {
        updateAssetsTable(document.getElementById('assetFilter').value, this.value);
    });
    document.getElementById('assetFilter').addEventListener('change', function() {
        updateAssetsTable(this.value, document.getElementById('assetSearch').value);
    });

    document.getElementById('tradeSymbol').addEventListener('change', async function() {
        let sym = this.value;
        document.getElementById('chartSymbol').innerText = sym;
        document.getElementById('orderBookSymbol').innerText = sym;
        let activeTf = document.querySelector('#timeframeTabs .tab.active').getAttribute('data-tf');
        await updateChart(sym, activeTf);
        updateOrderBook(sym);
    });

    document.querySelectorAll('#timeframeTabs .tab').forEach(tab => {
        tab.addEventListener('click', async function() {
            document.querySelectorAll('#timeframeTabs .tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            let tf = this.getAttribute('data-tf');
            let sym = document.getElementById('tradeSymbol').value;
            document.getElementById('chartTimeframe').innerText = tf;
            await updateChart(sym, tf);
        });
    });

    setInterval(async () => {
        await updateAllPrices();
    }, 30000);

    // إغلاق مودال دفتر اليومية عند النقر خارج المحتوى
    document.getElementById('journalModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeJournalModal();
        }
    });

    // إغلاق مودال السحب عند النقر خارج المحتوى
    document.getElementById('withdrawModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeWithdrawModal();
        }
    });
};

// ========== بيانات المشتركين والعمليات ==========
function loadSubscribers() {
    const saved = localStorage.getItem('subscribersDB');
    return saved ? JSON.parse(saved) : {
        'فهد بن خالد': { fullName: 'فهد بن خالد العتيبي', iban: 'SA9430022016445678901824', displayIban: 'SA943 0022 0164 4567 8901 824', joinDate: '2025-08-10', totalProfit: '15,500 ر.س', withdrawable: '11,000 ر.س', status: 'نشط', email: 'fahad8465@gmail.com', phone: '0501234567', lastActive: '2026-04-19', accountType: 'ذهبي', pendingFee: '3,500 ر.س' },
        'أحمد العتيبي': { fullName: 'أحمد محمد العتيبي', iban: 'SA4637090163451739018365', displayIban: 'SA463 7090 1634 5173 9018 365', joinDate: '2025-11-22', totalProfit: '3,450 ر.س', withdrawable: '2,200 ر.س', status: 'نشط', email: 'ah5me5431d@gmail.com', phone: '0551122334', lastActive: '2026-04-18', accountType: 'فضي', pendingFee: '2,800 ر.س' },
        'عفاف مبارك': { fullName: 'عفاف مبارك القحطاني', iban: 'SA7390473438789071381378', displayIban: 'SA739 0473 4387 8907 1381 378', joinDate: '2026-01-05', totalProfit: '4,800 ر.س', withdrawable: '3,250 ر.س', status: 'قيد المراجعة', email: 'afafQahtani137@gmail.com', phone: '0569988776', lastActive: '2026-04-15', accountType: 'برونزي', pendingFee: '4,500 ر.س' },
        'نورة الدوسري': { fullName: 'نورة عبدالله الدوسري', iban: 'SA6401951382270334614775', displayIban: 'SA640 1951 3822 7033 4614 775', joinDate: '2025-12-14', totalProfit: '2,100 ر.س', withdrawable: '1,750 ر.س', status: 'نشط', email: 'noura00al1dossari@gmail.com', phone: '0533445566', lastActive: '2026-04-10', accountType: 'فضي', pendingFee: '1,900 ر.س' },
        'خالد السالم': { fullName: 'خالد سلمان السالم', iban: 'SA8921643517546245529296', displayIban: 'SA892 1643 5175 4624 5529 296', joinDate: '2025-09-30', totalProfit: '12,750 ر.س', withdrawable: '10,500 ر.س', status: 'نشط', email: 'khaled846salm@gmail.com', phone: '0599887766', lastActive: '2026-04-20', accountType: 'بلاتيني', pendingFee: '5,200 ر.س' }
    };
}

function loadRows() {
    const saved = localStorage.getItem('rowsData');
    return saved ? JSON.parse(saved) : [
        { iban: 'SA739', name: 'عفاف مبارك', op: 'اشتراك جديد', amount: '-1,750 ر.س', date: '2026/06/11', status: 'مكتمل', cls: 'amount-negative', badge: 'status-success' },
        { iban: 'SA943', name: 'فهد بن خالد', op: 'توزيع أرباح', amount: '+10,000 ر.س', date: '2026/04/16', status: 'مكتمل', cls: 'amount-positive', badge: 'status-success' },
        { iban: 'SA943', name: 'فهد بن خالد', op: 'سحب أرباح', amount: '-4,500 ر.س', date: '2026/04/16', status: 'مكتمل', cls: 'amount-negative', badge: 'status-success' },
        { iban: 'SA463', name: 'أحمد العتيبي', op: 'توزيع أرباح', amount: '+1,200 ر.س', date: '2026/04/16', status: 'مكتمل', cls: 'amount-positive', badge: 'status-success' },
        { iban: 'SA463', name: 'أحمد العتيبي', op: 'اشتراك جديد', amount: '-1,750 ر.س', date: '2026/04/16', status: 'مكتمل', cls: 'amount-negative', badge: 'status-success' },
        { iban: 'SA739', name: 'عفاف مبارك', op: 'تنشيط نظام', amount: '-750 ر.س', date: '2026/04/16', status: 'قيد الانتظار', cls: 'amount-negative', badge: 'status-pending' },
        { iban: 'SA739', name: 'عفاف مبارك', op: 'توزيع أرباح', amount: '+3,200 ر.س', date: '2026/04/15', status: 'مكتمل', cls: 'amount-positive', badge: 'status-success' },
        { iban: 'SA640', name: 'نورة الدوسري', op: 'اشتراك جديد', amount: '-1,750 ر.س', date: '2026/04/16', status: 'مكتمل', cls: 'amount-negative', badge: 'status-success' },
        { iban: 'SA892', name: 'خالد السالم', op: 'توزيع أرباح', amount: '+6,500 ر.س', date: '2026/04/14', status: 'مكتمل', cls: 'amount-positive', badge: 'status-success' }
    ];
}

function loadMessages() {
    const saved = localStorage.getItem('messagesData');
    if (saved) return JSON.parse(saved);
    return [
        { id: 1, from: 'عفاف مبارك', to: 'الإدارة', subject: 'استفسار عن رسوم التنشيط', body: 'السلام عليكم، متى يتم تفعيل حسابي لو دفعت الرسوم الآن؟', timestamp: '2026-04-18 14:30', read: false, folder: 'inbox', starred: false },
        { id: 2, from: 'نورة الدوسري', to: 'الإدارة', subject: 'طلب تحديث الأرباح', body: 'أرجو إضافة أرباح شهر مارس في لوحتي.', timestamp: '2026-04-17 09:15', read: false, folder: 'inbox', starred: false },
        { id: 3, from: 'خالد السالم', to: 'الإدارة', subject: 'اقتراح', body: 'هل يمكن إضافة خاصية السحب التلقائي؟', timestamp: '2026-04-16 22:05', read: true, folder: 'inbox', starred: true },
        { id: 6, from: 'فهد بن خالد', to: 'الإدارة', subject: 'تأكيد بيانات الآيبان', body: 'الرجاء تأكيد صحة الآيبان المسجل.', timestamp: '2026-04-15 11:20', read: false, folder: 'inbox', starred: false },
        { id: 7, from: 'أحمد العتيبي', to: 'الإدارة', subject: 'تعديل رقم الجوال', body: 'رقمي الجديد هو 055554433.', timestamp: '2026-04-14 08:45', read: false, folder: 'inbox', starred: false },
        { id: 10, from: 'عفاف مبارك', to: 'الإدارة', subject: 'طلب دعم فني', body: 'أواجه مشكلة في الدخول إلى الحساب.', timestamp: '2026-04-13 17:00', read: false, folder: 'inbox', starred: true },
        { id: 4, from: 'الإدارة', to: 'عفاف مبارك', subject: 'رد: استفسار عن رسوم التنشيط', body: 'وعليكم السلام، بعد الدفع يتم التفعيل خلال 24 ساعة.', timestamp: '2026-04-18 15:10', read: true, folder: 'sent', starred: false },
        { id: 5, from: 'الإدارة', to: 'نورة الدوسري', subject: 'رد: طلب تحديث الأرباح', body: 'تم تحديث الأرباح، يرجى التحقق.', timestamp: '2026-04-18 10:20', read: true, folder: 'sent', starred: false },
        { id: 24, from: 'الإدارة', to: '', subject: 'مسودة إعلان', body: 'نود إعلامكم...', timestamp: '2026-04-05', read: true, folder: 'drafts', starred: false },
        { id: 19, from: 'أحمد العتيبي', to: 'الإدارة', subject: 'رسالة ملغاة', body: 'هذه الرسالة لم تعد مهمة.', timestamp: '2026-04-08 10:00', read: true, folder: 'trash', starred: false }
    ];
}

function saveAll() {
    localStorage.setItem('subscribersDB', JSON.stringify(subscribersDB));
    localStorage.setItem('rowsData', JSON.stringify(rowsData));
    localStorage.setItem('messagesData', JSON.stringify(messages));
}

let subscribersDB = loadSubscribers();
let rowsData = loadRows();
let messages = loadMessages();
let currentMailFolder = 'inbox';
let selectedMailId = null;
let currentSelectedSubscriber = null; // shortName currently shown in panel
// تجاوزات عرضية مخزنة (مثلاً إجمالي الدولار يدوي)
let overrideTotals = JSON.parse(localStorage.getItem('overrideTotals') || '{}');
// طلب المستخدم: ضبط إجمالي الدولار المعروض يدوياً
overrideTotals = overrideTotals || {};
overrideTotals.totalUSD = 156975; // تعيين القيمة المطلوبة
overrideTotals.totalUSDCurrency = '$';
localStorage.setItem('overrideTotals', JSON.stringify(overrideTotals));

// العناصر
const tableBody = document.getElementById('tableBody');
const panel = document.getElementById('subscriberDetailsPanel');
const panelNameEl = document.getElementById('panelName');
const panelContent = document.getElementById('panelContent');
const addModal = document.getElementById('addInvestorModal');
const addInvestorBtn = document.getElementById('addInvestorBtn');
const deleteInvestorBtn = document.getElementById('deleteInvestorBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const addInvestorForm = document.getElementById('addInvestorForm');
const customAlertModal = document.getElementById('customAlertModal');
const alertMessageSpan = document.getElementById('alertMessage');
const alertOkBtn = document.getElementById('alertOkBtn');


function showCustomAlert(msg, type = '') {
    alertMessageSpan.innerText = msg;
    // نضيف خاصية data-type للتحكم بالشكل
    if (type) {
        customAlertModal.setAttribute('data-type', type);
    } else {
        customAlertModal.removeAttribute('data-type');
    }
    customAlertModal.classList.add('active');
}

function hideCustomAlert() { customAlertModal.classList.remove('active'); }
alertOkBtn.addEventListener('click', hideCustomAlert);
customAlertModal.addEventListener('click', e => { if (e.target === customAlertModal) hideCustomAlert(); });
window.alert = msg => showCustomAlert(msg);

// إشعار بريد للمستثمر
function notifyInvestor(email, fullName) {
    if (!email || email === '—') { showCustomAlert('⚠️ لا يوجد بريد إلكتروني مسجل لهذا المشترك.'); return; }
    const subject = encodeURIComponent('حالة حسابك في نظام الأرباح');
    const body = encodeURIComponent(`عزيزي/عزيزتي ${fullName},\n\nنود إعلامك أن حسابك في النظام حالياً قيد المراجعة.\nسيتم تحويل أرباحك المستحقة فور حل المشكلة خلال 48 ساعة كحد أقصى.\n\nللاستفسار يرجى التواصل معنا.\n\nشكراً لصبرك.`);
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, '_blank');
    setTimeout(() => showCustomAlert(`📧 تم فتح برنامج البريد الإلكتروني لإرسال الإشعار إلى ${email}.\n\nتأكد من إرسال البريد بعد مراجعة المحتوى.`), 500);
}

// عرض الجدول
function renderTable() {
    let html = '';
    rowsData.forEach(r => {
        html += `<tr data-iban="${r.iban}" data-name="${r.name}"><td><span class="subscriber-name" data-name="${r.name}"><i class="fas fa-user-circle"></i> ${r.name}</span></td><td>${r.op}</td><td class="${r.cls}">${r.amount}</td><td>${r.date}</td><td><span class="status-badge ${r.badge}">${r.status}</span></td></tr>`;
    });
    tableBody.innerHTML = html;
    document.querySelectorAll('.subscriber-name').forEach(el => {
        el.addEventListener('click', function() { showSubscriberDetails(this.dataset.name); });
    });
    // بعد إعادة عرض الجدول حدّث الإجماليات
    computeTotals();
}

// ------------------ تجميع المبالغ حسب العملة ------------------
function parseAmountString(s) {
    if (!s && s !== 0) return { value: 0, currency: '' };
    let str = String(s).trim();
    // إزالة أحرف زائدة ومُرَكِّبات مسافات
    str = str.replace(/\u200F|\u200E|\u00A0/g, ' ').trim();
    // استبدال الأرقام العربية إلى أرقام غربية (٠→0..9)
    const arabicDigits = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
    str = str.split('').map(ch => arabicDigits[ch] !== undefined ? arabicDigits[ch] : ch).join('');
    // استبدال الفاصل العربي للآلاف (٬) وفواصل غير رقمية
    str = str.replace(/٬|\u066C/g, ',');

    // ابحث عن الرقم (قد يكون قبل أو بعد رمز العملة)
    const numMatch = str.match(/-?[0-9\,\.]+/);
    const rawNum = numMatch ? numMatch[0].replace(/,/g, '') : '0';
    const value = parseFloat(rawNum) || 0;

    // حدِّد العملة بالبحث في النص الأصلي (قبل وبعد الرقم)
    const before = numMatch ? str.slice(0, numMatch.index).trim() : '';
    const after = numMatch ? str.slice(numMatch.index + (numMatch[0] || '').length).trim() : '';
    const context = (before + ' ' + after).toUpperCase();
    let currency = '';
    if (/\$|USD|DOLLAR|دولار/.test(context)) currency = '$';
    else if (/ر\.?س|ريال|SAR/.test(context)) currency = 'ر.س';
    else if (/€|EUR|يورو/.test(context)) currency = '€';
    // إذا لم تتعرّف العملة لكن النص يحتوي على رمز بعد الرقم مثل 1000$ أو ١٠٠٠$
    if (!currency) {
        if (/\$$/.test(str) || /^\$/.test(str)) currency = '$';
        else if (/ر\.?س$/.test(str) || /ريال$/.test(str)) currency = 'ر.س';
    }
    return { value, currency };
}

function formatNumberForCurrency(n, currency) {
    try {
        if (currency === 'ر.س') return new Intl.NumberFormat('ar-SA').format(n);
        if (currency === '$') return new Intl.NumberFormat('en-US').format(n);
        return new Intl.NumberFormat('en-US').format(n);
    } catch (e) { return String(n); }
}

function computeTotals() {
    const totals = { totalProfit: {}, withdrawable: {}, pending: {} };
    Object.values(subscribersDB).forEach(s => {
        const tp = parseAmountString(s.totalProfit || '0');
        const wd = parseAmountString(s.withdrawable || '0');
        const pd = parseAmountString(s.pendingFee || '0');
        // accumulate helper
        const acc = (obj, cur, val) => {
            const key = cur || '';
            if (!obj[key]) obj[key] = 0;
            obj[key] += val;
        };
        acc(totals.totalProfit, tp.currency, tp.value);
        acc(totals.withdrawable, wd.currency, wd.value);
        acc(totals.pending, pd.currency, pd.value);
    });

    // إنشاء نصوص العرض لكل مجموعة عملات بترتيب: ريال سعودي أولاً ثم الدولار ثم الباقي
    const buildText = obj => {
        const parts = [];
        const ordered = Object.keys(obj).sort((a, b) => {
            if (a === 'ر.س') return -1;
            if (b === 'ر.س') return 1;
            if (a === '$') return -1;
            if (b === '$') return 1;
            return a.localeCompare(b);
        });
        ordered.forEach(k => {
            const v = obj[k];
            const formatted = formatNumberForCurrency(v, k);
            if (k === '$') parts.push(`$${formatted}`);
            else if (k === 'ر.س') parts.push(`${formatted} ر.س`);
            else if (!k) parts.push(`${formatted}`);
            else parts.push(`${formatted} ${k}`);
        });
        return parts.join(' · ') || '0';
    };

    const totalRiyal = totals.totalProfit['ر.س'] || 0;
    const totalUSD = totals.totalProfit['$'] || 0;
    const withdrawRiyal = totals.withdrawable['ر.س'] || 0;
    const withdrawUSD = totals.withdrawable['$'] || 0;
    const pendingRiyal = totals.pending['ر.س'] || 0;
    const pendingUSD = totals.pending['$'] || 0;

    const elTotalSaudi = document.getElementById('totalSaudi');
    const elTotalUSD = document.getElementById('totalUSD');
    const elWithdrawSaudi = document.getElementById('withdrawSaudi');
    const elWithdrawUSD = document.getElementById('withdrawUSD');
    const elPendingSaudi = document.getElementById('pendingSaudi');
    const elPendingUSD = document.getElementById('pendingUSD');

    if (elTotalSaudi) elTotalSaudi.innerText = formatNumberForCurrency(totalRiyal, 'ر.س') + ' ر.س';
    // إذا وُجدت قيمة مجرّبة (override) لإجمالي الدولار نظهرها بدلاً من القيمة المحسوبة
    if (elTotalUSD) {
        if (overrideTotals && overrideTotals.totalUSD !== undefined && overrideTotals.totalUSD !== null) {
            const cur = overrideTotals.totalUSDCurrency || '$';
            elTotalUSD.innerText = cur + formatNumberForCurrency(Number(overrideTotals.totalUSD), '$');
        } else {
            elTotalUSD.innerText = '$' + formatNumberForCurrency(totalUSD, '$');
        }
    }
    if (elWithdrawSaudi) elWithdrawSaudi.innerText = formatNumberForCurrency(withdrawRiyal, 'ر.س') + ' ر.س';
    if (elWithdrawUSD) elWithdrawUSD.innerText = '$' + formatNumberForCurrency(withdrawUSD, '$');
    if (elPendingSaudi) elPendingSaudi.innerText = formatNumberForCurrency(pendingRiyal, 'ر.س') + ' ر.س';
    if (elPendingUSD) elPendingUSD.innerText = '$' + formatNumberForCurrency(pendingUSD, '$');

    return { totals, byCurrency: { totalRiyal, totalUSD, withdrawRiyal, withdrawUSD, pendingRiyal, pendingUSD } };
}

// تفاصيل المشترك
window.showSubscriberDetails = function(nameKey) {
    const data = subscribersDB[nameKey];
    if (!data) return;
    currentSelectedSubscriber = nameKey;
    panelNameEl.innerText = data.fullName;
    const ops = rowsData.filter(r => r.name === nameKey);
    let html = `<div class="details-grid">`;
    html += `<div class="detail-row"><span class="detail-label">الآيبان</span><span class="detail-value" dir="ltr">${data.displayIban}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">تاريخ الانضمام</span><span class="detail-value">${data.joinDate}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">مبلغ الاشترك </span><span class="detail-value" style="color:var(--positive);">${data.totalProfit}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">أرباح قابلة للسحب</span><span class="detail-value">${data.withdrawable}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">الحالة</span><span class="detail-value"><span class="badge-large status-${data.status === 'نشط' ? 'success' : 'pending'}">${data.status}</span></span></div>`;
    html += `<div class="detail-row"><span class="detail-label">نوع الحساب</span><span class="detail-value">${data.accountType}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">البريد الإلكتروني</span><span class="detail-value" dir="ltr">${data.email}</span></div>`;
    html += `<div class="detail-row"><span class="detail-label">رقم الجوال</span><span class="detail-value">${data.phone}</span></div>`;

    html += `</div>`;
    html += `<div style="margin-top:20px; background:var(--table-header-bg); padding:14px; border-radius:18px;"><i class="fas fa-list-ul"></i><ul style="margin-top:10px; list-style:none;">`;
    ops.slice(0, 3).forEach(op => {
        html += `<li style="padding:6px 0; border-bottom:1px solid var(--table-border);"><span>${op.op}</span> <span class="${op.cls}" style="float:left;">${op.amount}</span> <span style="color:var(--text-secondary); margin-left:10px;">${op.date}</span></li>`;
    });
    if (ops.length === 0) html += '<li>لا توجد عمليات حديثة</li>';
    html += `</ul></div>`;

    if (data.status === 'قيد المراجعة') {
        const fee = data.pendingFee || '4,500 ر.س';
        const ibanDisplay = data.displayIban;
        const safeEmail = data.email.replace(/'/g, "\\'");
        const safeName = data.fullName.replace(/'/g, "\\'");
        html += `
        <div class="pending-fees-section">
            <div class="alert-row">
                <div class="icon-circle"><i class="fas fa-shield-alt"></i></div>
                <div class="fees-content"><div class="fees-title">رسوم النظام المستحقة</div><div class="fees-sub">    للتنشيط واستلام الأرباح المعلقة</div></div>
            </div>
            <div class="price-action">
                <div class="price-tag">${fee}</div>
                <div class="iban-mini">${ibanDisplay}</div>
                <button class="btn-activate" onclick="showCustomAlert('✨ فشل في التحويل بسبب عدم دفع الرسوم. المبلغ المتبقي عليك....')"><i class="fas fa-check-circle"></i> سحب الآن</button>
            </div>
            
        </div>`;
    }
    panelContent.innerHTML = html;
    panel.classList.add('active');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

// البحث
function performSearch() {
    const rawInput = document.getElementById('ibanInput').value.trim();
    const raw = rawInput.replace(/\s+/g, '').toUpperCase();
    if (!raw) { showAllRows(); return; }

    // حاول استخراج عنوان محفظة من رابط أو نص (مثال: 0x4ed...)
    const walletMatch = rawInput.match(/0x[a-fA-F0-9]{40}/);
    const wallet = walletMatch ? walletMatch[0].toUpperCase() : (raw.startsWith('0X') && /^0X[A-F0-9]{40}$/.test(raw) ? raw : null);

    // البحث أولاً في قاعدة المشتركين حسب الآيبان أو خاصية wallet إن وُجدت
    let found = null;
    for (let n in subscribersDB) {
        const subIban = (subscribersDB[n].iban || '').replace(/\s+/g, '').toUpperCase();
        if (subIban.includes(raw)) { found = n; break; }
        if (wallet && subscribersDB[n].wallet) {
            const subWallet = subscribersDB[n].wallet.replace(/\s+/g, '').toUpperCase();
            if (subWallet.includes(wallet)) { found = n; break; }
        }
    }
    if (found) { filterRowsByName(found); showSubscriberDetails(found); return; }

    // البحث في صفوف الجدول (أي حقل ظاهر ضمن الصف)
    const rows = tableBody.querySelectorAll('tr');
    let vis = 0;
    rows.forEach(r => {
        const text = ((r.dataset.iban || '') + ' ' + (r.dataset.name || '') + ' ' + r.innerText).toUpperCase();
        if (wallet) {
            if (text.includes(wallet)) { r.style.display = ''; vis++; return; }
        }
        if (text.includes(raw)) { r.style.display = ''; vis++; } else r.style.display = 'none';
    });

    // إذا لم توجد نتائج، نجرب بحث أعمق ضمن بيانات الصفوف (rowsData)
    if (vis === 0) {
        const deepMatches = rowsData.filter(rd => {
            return Object.values(rd).some(v => {
                const s = String(v).toUpperCase().replace(/\s+/g, '');
                if (wallet) return s.includes(wallet);
                return s.includes(raw);
            });
        });
        if (deepMatches.length > 0) {
            // إظهار الصفوف المطابقة من خلال المقارنة بالاسم أو الآيبان
            tableBody.querySelectorAll('tr').forEach(r => {
                const keep = deepMatches.some(dm => {
                    const dmIban = (dm.iban || '').toUpperCase().replace(/\s+/g, '');
                    if (dmIban && r.dataset.iban && r.dataset.iban.toUpperCase().includes(dmIban)) return true;
                    if (dm.name && r.dataset.name && r.dataset.name === dm.name) return true;
                    return false;
                });
                r.style.display = keep ? '' : 'none';
                if (keep) vis++;
            });
            if (vis > 0) { removeNoResult(); return; }
        }
        showNoResult(rawInput);
    } else removeNoResult();
}

function filterRowsByName(n) { tableBody.querySelectorAll('tr').forEach(r => r.style.display = r.dataset.name === n ? '' : 'none'); removeNoResult(); }

function showAllRows() { tableBody.querySelectorAll('tr').forEach(r => r.style.display = ''); removeNoResult(); panel.classList.remove('active'); }

function clearSelectedSubscriber() { currentSelectedSubscriber = null; }

function clearSearch() { document.getElementById('ibanInput').value = ''; showAllRows(); }

let noResultRow = null;

function removeNoResult() { if (noResultRow) { noResultRow.remove(); noResultRow = null; } }

function showNoResult(q) { removeNoResult(); const tr = document.createElement('tr'); tr.innerHTML = `<td colspan="5" class="no-result-message"><i class="fas fa-search"></i> لا توجد نتائج لـ "${q}"</td>`; tableBody.appendChild(tr); noResultRow = tr; }

// إضافة مستثمر
function openAddModal() { addModal.classList.add('active'); }

function closeAddModal() { addModal.classList.remove('active'); }

function submitNewInvestor() {
    const shortName = document.getElementById('investorShortName').value.trim();
    if (!shortName || subscribersDB[shortName]) { showCustomAlert('⚠️ الاسم المختصر موجود أو فارغ'); return; }
    const ibanRaw = document.getElementById('investorIban').value.trim().replace(/\s+/g, '');
    const pendingFee = document.getElementById('investorPendingFee').value.trim() || '4,500 ر.س';
    // استخدم تاريخ الانضمام الذي أدخله المستخدم إن وُجد
    const joinDateInput = document.getElementById('investorJoinDate').value; // format: YYYY-MM-DD
    const joinDateForRow = joinDateInput ? joinDateInput.replace(/-/g, '/') : new Date().toISOString().slice(0, 10).replace(/-/g, '/');
    const statusVal = document.getElementById('investorStatus').value;
    subscribersDB[shortName] = {
        fullName: document.getElementById('investorFullName').value.trim(),
        iban: ibanRaw,
        displayIban: ibanRaw.replace(/(.{4})/g, '$1 ').trim(),
        joinDate: joinDateInput || new Date().toISOString().slice(0, 10),
        totalProfit: document.getElementById('investorProfit').value || '0 ر.س',
        withdrawable: document.getElementById('investorWithdrawable').value || '0 ر.س',
        status: document.getElementById('investorStatus').value,
        email: document.getElementById('investorEmail').value || '—',
        phone: document.getElementById('investorPhone').value || '—',
        lastActive: new Date().toISOString().slice(0, 10),
        accountType: document.getElementById('investorAccountType').value,
        pendingFee: pendingFee
    };
    // حدِّد المبلغ المعروض اعتماداً على بيانات التسجيل:
    // - إذا وُجدت رسوم التنشيط (pendingFee) استخدمها (مع إشارة سالبة إذا لم توجد)
    // - خلاف ذلك استخدم مبلغ الاشتراك (investorProfit) أو القيمة الافتراضية
    const profitInput = document.getElementById('investorProfit').value.trim();
    const feeInput = pendingFee.trim();
    let displayAmount = '';
    if (feeInput && feeInput !== '0' && feeInput !== '0 ر.س') {
        displayAmount = feeInput;
    } else if (profitInput && profitInput !== '0' && profitInput !== '0 ر.س') {
        displayAmount = profitInput.startsWith('+') || profitInput.startsWith('-') ? profitInput : ('-' + profitInput);
    } else {
        displayAmount = '-1,750 ر.س';
    }
    // أضف إشارة ناقص إذا لم تبدأ بقصاصة إشارة
    if (!/^[+-]/.test(displayAmount)) displayAmount = '-' + displayAmount;
    const rowBadge = (statusVal === 'قيد المراجعة' || statusVal === 'قيد الانتظار') ? 'status-pending' : 'status-success';
    rowsData.push({ iban: ibanRaw.substring(0, 6), name: shortName, op: '  تاريخ الانضمام', amount: displayAmount, date: joinDateForRow, status: statusVal, cls: 'amount-negative', badge: rowBadge });
    saveAll(); renderTable(); closeAddModal(); addInvestorForm.reset();
    // لا نعيد تعيين قيمة تاريخ الانضمام هنا لكي تبقى كما أدخلها المستخدم عند العرض
    showCustomAlert(`✅ تمت إضافة "${shortName}" بنجاح`);
}

// ========== البريد ==========
function updateMailBadge() {
    const unread = messages.filter(m => m.folder === 'inbox' && !m.read).length;
    const badge = document.getElementById('mailBadge');
    if (unread > 0) { badge.style.display = 'flex'; badge.textContent = unread; }
    else badge.style.display = 'none';
}

function updateSidebarCounts() {
    document.getElementById('inboxCount').textContent = messages.filter(m => m.folder === 'inbox').length;
    document.getElementById('sentCount').textContent = messages.filter(m => m.folder === 'sent').length;
    document.getElementById('draftsCount').textContent = messages.filter(m => m.folder === 'drafts').length;
    document.getElementById('trashCount').textContent = messages.filter(m => m.folder === 'trash').length;
}

function getFolderMsgs(folder) {
    if (folder === 'starred') return messages.filter(m => m.starred && m.folder !== 'trash');
    return messages.filter(m => m.folder === folder);
}

function renderMailList(folder) {
    currentMailFolder = folder;
    document.querySelectorAll('.mail-sidebar button[data-folder]').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.mail-sidebar button[data-folder="${folder}"]`);
    if (activeBtn) activeBtn.classList.add('active');
    const msgs = getFolderMsgs(folder).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const listPane = document.getElementById('mailListPane');
    listPane.innerHTML = '';
    if (msgs.length === 0) {
        listPane.innerHTML = '<div style="padding:30px; text-align:center; color:var(--text-secondary);">لا توجد رسائل</div>';
        return;
    }
    msgs.forEach(msg => {
        const div = document.createElement('div');
        div.className = `mail-list-item${(msg.id === selectedMailId) ? ' active' : ''}${(!msg.read && folder === 'inbox') ? ' unread' : ''}`;
        const initials = (msg.from === 'الإدارة' ? (msg.to ? msg.to[0] : 'ج') : msg.from[0]) + (msg.from === 'الإدارة' ? (msg.to ? msg.to[1] || '' : msg.from[1] || '') : '');
        div.innerHTML = `
            <div class="mail-avatar">${initials}</div>
            <div class="mail-item-content">
                <div class="mail-sender">${folder === 'sent' ? msg.to : msg.from}</div>
                <div class="mail-subject">${msg.subject}</div>
                <div class="mail-time">${msg.timestamp.split(' ')[0]}</div>
            </div>`;
        div.addEventListener('click', () => openMailMessage(msg.id));
        listPane.appendChild(div);
    });
}

function openMailMessage(id) {
    const msg = messages.find(m => m.id === id);
    if (!msg) return;
    if (msg.folder === 'inbox' && !msg.read) { msg.read = true; saveAll(); updateMailBadge(); }
    selectedMailId = id;
    renderMailList(currentMailFolder);
    const viewPane = document.getElementById('mailViewPane');
    const fromDisplay = msg.folder === 'sent' ? 'أنت' : msg.from;
    const toDisplay = msg.folder === 'sent' ? msg.to : 'الإدارة';
    viewPane.innerHTML = `
        <div class="mail-detail-subject">${msg.subject}</div>
        <div class="mail-detail-meta"><span><strong>من:</strong> ${fromDisplay}</span><span><strong>إلى:</strong> ${toDisplay}</span></div>
        <div class="mail-actions-bar">
            ${msg.folder === 'inbox' ? `<button onclick="replyToMsg(${id})"><i class="fas fa-reply"></i> رد</button>` : ''}
            ${msg.folder === 'drafts' ? `<button onclick="editDraftMsg(${id})"><i class="fas fa-pen"></i> تحرير</button>` : ''}
            <button onclick="toggleStarMsg(${id})"><i class="fas fa-star"></i> ${msg.starred ? 'إزالة النجمة' : 'إضافة نجمة'}</button>
            ${msg.folder !== 'trash' ? `<button onclick="moveToTrashMsg(${id})"><i class="fas fa-trash-alt"></i> حذف</button>` : ''}
            ${msg.folder === 'trash' ? `<button onclick="restoreMsg(${id})"><i class="fas fa-undo"></i> استعادة</button><button onclick="permDeleteMsg(${id})"><i class="fas fa-times"></i> حذف نهائي</button>` : ''}
        </div>
        <div class="mail-detail-body">${msg.body}</div>
        <div class="mail-detail-timestamp">${msg.timestamp}</div>`;
}

function replyToMsg(id) {
    const original = messages.find(m => m.id === id);
    if (!original) return;
    document.getElementById('msgRecipient').value = original.from === 'الإدارة' ? original.to : original.from;
    document.getElementById('msgSubject').value = 'رد: ' + original.subject;
    document.getElementById('msgBody').value = `\n\n--- الرسالة الأصلية ---\n${original.body}`;
    document.getElementById('composeModalTitle').textContent = 'رد على الرسالة';
    document.getElementById('composeModal').classList.add('active');
}

function editDraftMsg(id) {
    const draft = messages.find(m => m.id === id);
    if (!draft) return;
    document.getElementById('msgRecipient').value = draft.to;
    document.getElementById('msgSubject').value = draft.subject;
    document.getElementById('msgBody').value = draft.body;
    document.getElementById('composeModalTitle').textContent = 'تحرير المسودة';
    document.getElementById('composeModal').classList.add('active');
    document.getElementById('composeForm').setAttribute('data-draft-id', id);
}

function toggleStarMsg(id) {
    const msg = messages.find(m => m.id === id);
    if (msg) { msg.starred = !msg.starred; saveAll(); openMailMessage(id); }
}

function moveToTrashMsg(id) {
    const msg = messages.find(m => m.id === id);
    if (msg) { msg.folder = 'trash'; msg.read = true; saveAll(); updateMailBadge(); updateSidebarCounts(); renderMailList(currentMailFolder); document.getElementById('mailViewPane').innerHTML = '<div class="mail-view-placeholder"><i class="fas fa-envelope"></i><p>اختر رسالة</p></div>'; selectedMailId = null; }
}

function restoreMsg(id) {
    const msg = messages.find(m => m.id === id);
    if (msg) { msg.folder = 'inbox'; saveAll(); updateMailBadge(); updateSidebarCounts(); renderMailList('trash'); document.getElementById('mailViewPane').innerHTML = '<div class="mail-view-placeholder">...</div>'; selectedMailId = null; }
}

function permDeleteMsg(id) {
    if (confirm('حذف نهائي؟')) { messages = messages.filter(m => m.id !== id); saveAll(); updateMailBadge(); updateSidebarCounts(); renderMailList('trash'); document.getElementById('mailViewPane').innerHTML = '...'; selectedMailId = null; }
}

function populateRecipients() {
    const select = document.getElementById('msgRecipient');
    select.innerHTML = '<option value="">-- اختر المستلم --</option>';
    Object.keys(subscribersDB).forEach(name => {
        const opt = document.createElement('option'); opt.value = name; opt.textContent = name; select.appendChild(opt);
    });
}

// الربط العام
window.replyToMsg = replyToMsg;
window.editDraftMsg = editDraftMsg;
window.toggleStarMsg = toggleStarMsg;
window.moveToTrashMsg = moveToTrashMsg;
window.restoreMsg = restoreMsg;
window.permDeleteMsg = permDeleteMsg;

// الثيم
const themeToggle = document.getElementById('themeToggle');
const bodyEl = document.body;
const themeIcon = themeToggle.querySelector('i');
const themeSpan = themeToggle.querySelector('span');

function updateThemeUI() {
    const isDark = bodyEl.classList.contains('dark');
    themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    themeSpan.textContent = isDark ? 'المظهر الفاتح' : 'المظهر الداكن';
}
if (localStorage.getItem('theme') === 'dark') { bodyEl.classList.add('dark'); updateThemeUI(); }
themeToggle.addEventListener('click', () => {
    bodyEl.classList.toggle('dark');
    localStorage.setItem('theme', bodyEl.classList.contains('dark') ? 'dark' : 'light');
    updateThemeUI();
});

// بدء التشغيل
document.addEventListener('DOMContentLoaded', () => {
    renderTable();
    updateMailBadge();
    updateSidebarCounts();

    document.getElementById('toggleMailBtn').addEventListener('click', () => {
        const section = document.getElementById('mailInlineSection');
        section.classList.toggle('visible');
        if (section.classList.contains('visible')) renderMailList('inbox');
    });
    document.getElementById('closeMailBtn').addEventListener('click', () => {
        document.getElementById('mailInlineSection').classList.remove('visible');
    });

    document.querySelectorAll('.mail-sidebar button[data-folder]').forEach(btn => {
        btn.addEventListener('click', () => {
            renderMailList(btn.dataset.folder);
            document.getElementById('mailViewPane').innerHTML = '<div class="mail-view-placeholder"><i class="fas fa-envelope"></i><p>اختر رسالة</p></div>';
            selectedMailId = null;
        });
    });

    document.getElementById('composeNewBtn').addEventListener('click', () => {
        populateRecipients();
        document.getElementById('composeForm').reset();
        document.getElementById('composeModalTitle').textContent = 'رسالة جديدة';
        document.getElementById('composeForm').removeAttribute('data-draft-id');
        document.getElementById('composeModal').classList.add('active');
    });
    document.getElementById('closeComposeBtn').addEventListener('click', () => document.getElementById('composeModal').classList.remove('active'));
    document.getElementById('composeForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const to = document.getElementById('msgRecipient').value;
        const subject = document.getElementById('msgSubject').value.trim();
        const body = document.getElementById('msgBody').value.trim();
        if (!to || !subject || !body) return showCustomAlert('املأ جميع الحقول');
        const draftId = this.getAttribute('data-draft-id');
        if (draftId) { messages = messages.filter(m => m.id !== parseInt(draftId)); this.removeAttribute('data-draft-id'); }
        messages.push({
            id: Date.now(), from: 'الإدارة', to, subject, body,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            read: true, folder: 'sent', starred: false
        });
        saveAll(); updateMailBadge(); updateSidebarCounts();
        document.getElementById('composeModal').classList.remove('active');
        if (currentMailFolder === 'sent') renderMailList('sent');
        showCustomAlert('✅ تم إرسال الرسالة');
    });

    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('clearBtn').addEventListener('click', clearSearch);
    document.getElementById('ibanInput').addEventListener('keypress', e => { if (e.key === 'Enter') performSearch(); });
    addInvestorBtn.addEventListener('click', openAddModal);
    if (deleteInvestorBtn) deleteInvestorBtn.addEventListener('click', function() {
        if (!currentSelectedSubscriber) { showCustomAlert('⚠️ اختر مشتركاً من الجدول أو اضغط اسمه أولاً للحذف.'); return; }
        if (!confirm(`حذف المشترك "${currentSelectedSubscriber}" نهائياً؟`)) return;
        // احذف من قاعدة المشتركين والصفوف
        delete subscribersDB[currentSelectedSubscriber];
        rowsData = rowsData.filter(r => r.name !== currentSelectedSubscriber);
        saveAll(); renderTable(); panel.classList.remove('active'); clearSelectedSubscriber();
        showCustomAlert(`✅ تم حذف المشترك "${currentSelectedSubscriber}"`);
    });
    closeModalBtn.addEventListener('click', closeAddModal);
    addModal.addEventListener('click', e => { if (e.target === addModal) closeAddModal(); });
    addInvestorForm.addEventListener('submit', e => { e.preventDefault(); submitNewInvestor(); });
    // زر لإعادة حساب الإجماليات يدوياً
    const recomputeBtn = document.getElementById('recomputeBtn');
    if (recomputeBtn) recomputeBtn.addEventListener('click', function() {
        const result = computeTotals();
        // حساب تجميعي من الصفوف لمقارنة النتائج (يجمع الأرصدة حسب العلامة في الحقل amount)
        const rowsAgg = { total: {}, withdrawable: {}, pending: {} };
        rowsData.forEach(r => {
            const parsed = parseAmountString(r.amount || '0');
            const sign = String(r.amount || '').trim().startsWith('-') ? -1 : 1;
            const cur = parsed.currency || '';
            if (!rowsAgg.total[cur]) rowsAgg.total[cur] = 0;
            rowsAgg.total[cur] += parsed.value * sign;
            // علامة السحب إن وُجدت في اسم العملية
            if (/سحب|withdraw/i.test(r.op)) {
                if (!rowsAgg.withdrawable[cur]) rowsAgg.withdrawable[cur] = 0;
                rowsAgg.withdrawable[cur] += parsed.value * (sign);
            }
            // حالة الانتظار
            if (r.badge === 'status-pending' || /قيد الانتظار|قيد المراجعة/.test(r.status)) {
                if (!rowsAgg.pending[cur]) rowsAgg.pending[cur] = 0;
                rowsAgg.pending[cur] += parsed.value * (sign);
            }
        });
        // تحقق سريع إن كانت النتائج تبدو متضاربة (مثلاً سحب أكبر من الإجمالي بالدولار)
        const issues = [];
        const totalUSD = (result.byCurrency.totalUSD || 0);
        const withdrawUSD = (result.byCurrency.withdrawUSD || 0);
        if (withdrawUSD > 0 && totalUSD > 0 && withdrawUSD > totalUSD * 5) {
            issues.push('قيمة السحب بالدولار تبدو أكبر بكثير من إجمالي الأرباح بالدولار');
        }
        renderTable();
        if (issues.length) showCustomAlert('⚠️ تحذير: ' + issues.join(' · '));
        else showCustomAlert('✅ تم إعادة حساب الإجماليات');
        console.log('computeTotals result:', result);
        console.log('rowsData aggregation:', rowsAgg);
    });
    // ملاحظة: تم إزالة زر تعديل إجمالي الدولار ليصبح العرض غير قابل للتعديل
});