const API_BASE = '/api';

const state = {
    user: null,
    currentPage: 'dashboard',
    reminders: [],
    transactions: [],
    suggestions: [],
    providers: {}
};

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    setupEventListeners();
    await checkAuth();
}

function setupEventListeners() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => switchAuthTab(e.target.dataset.tab));
    });
    
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => switchPage(e.target.dataset.page));
    });
    
    document.querySelectorAll('.action-card').forEach(card => {
        card.addEventListener('click', (e) => openPaymentModal(e.currentTarget.dataset.category));
    });
    
    document.getElementById('add-reminder-btn').addEventListener('click', () => openReminderModal());
    
    document.getElementById('payment-form').addEventListener('submit', handlePayment);
    document.getElementById('reminder-form').addEventListener('submit', handleSaveReminder);
    
    document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModals();
        });
    });
    
    document.getElementById('reminder-filter-category').addEventListener('change', loadReminders);
    document.getElementById('reminder-filter-status').addEventListener('change', loadReminders);
    document.getElementById('transaction-filter-category').addEventListener('change', loadTransactions);
    document.getElementById('transaction-filter-status').addEventListener('change', loadTransactions);
    
    document.querySelectorAll('[data-page="transactions"]').forEach(btn => {
        btn.addEventListener('click', () => switchPage('transactions'));
    });
}

async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE}/auth/me`);
        if (response.ok) {
            const data = await response.json();
            state.user = data.user;
            showDashboard();
        } else {
            showAuth();
        }
    } catch (error) {
        showAuth();
    }
}

function switchAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

async function handleLogin(e) {
    e.preventDefault();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';
    
    const formData = new FormData(e.target);
    const data = {
        username: formData.get('username'),
        password: formData.get('password')
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            state.user = result.user;
            e.target.reset();
            showDashboard();
        } else {
            errorEl.textContent = result.error || 'Login failed';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const errorEl = document.getElementById('register-error');
    errorEl.textContent = '';
    
    const formData = new FormData(e.target);
    const data = {
        username: formData.get('username'),
        email: formData.get('email'),
        password: formData.get('password')
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            state.user = result.user;
            e.target.reset();
            showDashboard();
        } else {
            errorEl.textContent = result.error || 'Registration failed';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

async function handleLogout() {
    try {
        await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    } catch (error) {
        console.error('Logout error:', error);
    }
    state.user = null;
    showAuth();
}

function showAuth() {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
}

function showDashboard() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('dashboard-section').classList.remove('hidden');
    document.getElementById('user-name').textContent = state.user.username;
    
    loadProviders();
    loadDashboardData();
}

function switchPage(page) {
    state.currentPage = page;
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
    });
    
    document.getElementById('dashboard-page').classList.toggle('hidden', page !== 'dashboard');
    document.getElementById('reminders-page').classList.toggle('hidden', page !== 'reminders');
    document.getElementById('transactions-page').classList.toggle('hidden', page !== 'transactions');
    
    if (page === 'dashboard') {
        loadDashboardData();
    } else if (page === 'reminders') {
        loadReminders();
    } else if (page === 'transactions') {
        loadTransactions();
        loadPaymentStats();
    }
}

async function loadDashboardData() {
    loadSuggestions();
    loadRecentTransactions();
}

async function loadSuggestions() {
    const container = document.getElementById('suggestions-container');
    
    try {
        const response = await fetch(`${API_BASE}/suggestions`);
        const data = await response.json();
        
        if (data.suggestions && data.suggestions.length > 0) {
            container.innerHTML = data.suggestions.map(s => `
                <div class="suggestion-card priority-${s.priority}">
                    <span class="suggestion-icon">${s.icon}</span>
                    <div class="suggestion-content">
                        <h3>${s.title}</h3>
                        <p>${s.message}</p>
                    </div>
                </div>
            `).join('');
        } else {
            container.innerHTML = `
                <div class="suggestion-card">
                    <span class="suggestion-icon">👋</span>
                    <div class="suggestion-content">
                        <h3>Welcome to LifeHub!</h3>
                        <p>Start using the platform to get personalized suggestions</p>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        container.innerHTML = '<p class="error-message">Failed to load suggestions</p>';
    }
}

async function loadRecentTransactions() {
    const container = document.getElementById('recent-transactions');
    
    try {
        const response = await fetch(`${API_BASE}/payments/history?limit=5`);
        const data = await response.json();
        
        if (data.transactions && data.transactions.length > 0) {
            container.innerHTML = data.transactions.map(t => renderTransactionItem(t)).join('');
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>No transactions yet</h3>
                    <p>Make your first payment using the quick actions above</p>
                </div>
            `;
        }
    } catch (error) {
        container.innerHTML = '<p class="error-message">Failed to load transactions</p>';
    }
}

function renderTransactionItem(t) {
    const icons = {
        grocery: '🛒', food: '🍔', electricity: '💡', water: '💧',
        gas: '🔥', internet: '📶', mobile: '📱'
    };
    
    const date = new Date(t.created_at).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
    });
    
    return `
        <div class="transaction-item">
            <div class="transaction-info">
                <div class="transaction-icon">${icons[t.category] || '💰'}</div>
                <div class="transaction-details">
                    <h4>${t.service_name}</h4>
                    <p>${t.category.charAt(0).toUpperCase() + t.category.slice(1)} • ${date}</p>
                </div>
            </div>
            <div class="transaction-amount">
                <div class="amount">$${t.amount.toFixed(2)}</div>
                <span class="status status-${t.status}">${t.status}</span>
            </div>
        </div>
    `;
}

async function loadReminders() {
    const container = document.getElementById('reminders-container');
    const category = document.getElementById('reminder-filter-category').value;
    const completed = document.getElementById('reminder-filter-status').value;
    
    let url = `${API_BASE}/reminders?`;
    if (category) url += `category=${category}&`;
    if (completed) url += `completed=${completed}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.reminders && data.reminders.length > 0) {
            container.innerHTML = data.reminders.map(r => renderReminderItem(r)).join('');
            attachReminderEventListeners();
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔔</div>
                    <h3>No reminders found</h3>
                    <p>Add a new reminder to get started</p>
                </div>
            `;
        }
    } catch (error) {
        container.innerHTML = '<p class="error-message">Failed to load reminders</p>';
    }
}

function renderReminderItem(r) {
    const dueDate = new Date(r.due_date);
    const now = new Date();
    const daysUntil = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
    
    let dueDateClass = '';
    if (daysUntil < 0) dueDateClass = '';
    else if (daysUntil <= 3) dueDateClass = 'upcoming';
    
    const formattedDate = dueDate.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    return `
        <div class="reminder-item ${r.is_completed ? 'completed' : ''}" data-id="${r.id}">
            <input type="checkbox" class="reminder-checkbox" ${r.is_completed ? 'checked' : ''} data-id="${r.id}">
            <div class="reminder-content">
                <div class="reminder-title">${r.title}</div>
                <div class="reminder-meta">
                    <span class="category">${r.category}</span>
                    <span class="due-date ${dueDateClass}">${formattedDate}</span>
                </div>
            </div>
            <div class="reminder-actions">
                <button class="btn btn-sm btn-outline edit-reminder" data-id="${r.id}">Edit</button>
                <button class="btn btn-sm btn-danger delete-reminder" data-id="${r.id}">Delete</button>
            </div>
        </div>
    `;
}

function attachReminderEventListeners() {
    document.querySelectorAll('.reminder-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => toggleReminderComplete(e.target.dataset.id, e.target.checked));
    });
    
    document.querySelectorAll('.edit-reminder').forEach(btn => {
        btn.addEventListener('click', (e) => editReminder(e.target.dataset.id));
    });
    
    document.querySelectorAll('.delete-reminder').forEach(btn => {
        btn.addEventListener('click', (e) => deleteReminder(e.target.dataset.id));
    });
}

async function toggleReminderComplete(id, completed) {
    try {
        await fetch(`${API_BASE}/reminders/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_completed: completed })
        });
        loadReminders();
    } catch (error) {
        console.error('Error updating reminder:', error);
    }
}

async function editReminder(id) {
    try {
        const response = await fetch(`${API_BASE}/reminders/${id}`);
        const data = await response.json();
        
        if (data.reminder) {
            const r = data.reminder;
            document.getElementById('reminder-id').value = r.id;
            document.getElementById('reminder-title').value = r.title;
            document.getElementById('reminder-description').value = r.description || '';
            document.getElementById('reminder-due-date').value = r.due_date.slice(0, 16);
            document.getElementById('reminder-category').value = r.category;
            document.getElementById('reminder-modal-title').textContent = 'Edit Reminder';
            document.getElementById('reminder-modal').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error loading reminder:', error);
    }
}

async function deleteReminder(id) {
    if (!confirm('Are you sure you want to delete this reminder?')) return;
    
    try {
        await fetch(`${API_BASE}/reminders/${id}`, { method: 'DELETE' });
        loadReminders();
    } catch (error) {
        console.error('Error deleting reminder:', error);
    }
}

function openReminderModal() {
    document.getElementById('reminder-form').reset();
    document.getElementById('reminder-id').value = '';
    document.getElementById('reminder-modal-title').textContent = 'Add Reminder';
    
    const now = new Date();
    now.setMinutes(now.getMinutes() + 60);
    document.getElementById('reminder-due-date').value = now.toISOString().slice(0, 16);
    
    document.getElementById('reminder-modal').classList.remove('hidden');
}

async function handleSaveReminder(e) {
    e.preventDefault();
    const errorEl = document.getElementById('reminder-error');
    errorEl.textContent = '';
    
    const formData = new FormData(e.target);
    const id = formData.get('id');
    
    const data = {
        title: formData.get('title'),
        description: formData.get('description'),
        due_date: new Date(formData.get('due_date')).toISOString(),
        category: formData.get('category')
    };
    
    try {
        const url = id ? `${API_BASE}/reminders/${id}` : `${API_BASE}/reminders`;
        const method = id ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            closeModals();
            loadReminders();
            if (state.currentPage === 'dashboard') loadSuggestions();
        } else {
            errorEl.textContent = result.error || 'Failed to save reminder';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

async function loadTransactions() {
    const container = document.getElementById('transactions-container');
    const category = document.getElementById('transaction-filter-category').value;
    const status = document.getElementById('transaction-filter-status').value;
    
    let url = `${API_BASE}/payments/history?`;
    if (category) url += `category=${category}&`;
    if (status) url += `status=${status}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.transactions && data.transactions.length > 0) {
            container.innerHTML = `
                <table class="transactions-table">
                    <thead>
                        <tr>
                            <th>Transaction ID</th>
                            <th>Service</th>
                            <th>Category</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.transactions.map(t => `
                            <tr>
                                <td>${t.transaction_id}</td>
                                <td>${t.service_name}</td>
                                <td>${t.category.charAt(0).toUpperCase() + t.category.slice(1)}</td>
                                <td>$${t.amount.toFixed(2)}</td>
                                <td><span class="status status-${t.status}">${t.status}</span></td>
                                <td>${new Date(t.created_at).toLocaleDateString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>No transactions found</h3>
                    <p>Make your first payment to see your transaction history</p>
                </div>
            `;
        }
    } catch (error) {
        container.innerHTML = '<p class="error-message">Failed to load transactions</p>';
    }
}

async function loadPaymentStats() {
    try {
        const response = await fetch(`${API_BASE}/payments/stats`);
        const data = await response.json();
        
        if (data.stats) {
            document.getElementById('total-spent').textContent = `$${data.stats.total_spent.toFixed(2)}`;
            document.getElementById('total-transactions').textContent = data.stats.total_transactions;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadProviders() {
    try {
        const response = await fetch(`${API_BASE}/payments/providers`);
        const data = await response.json();
        state.providers = data.providers;
    } catch (error) {
        console.error('Error loading providers:', error);
    }
}

function openPaymentModal(category) {
    const modal = document.getElementById('payment-modal');
    const categoryNames = {
        grocery: 'Grocery Order',
        food: 'Food Delivery',
        electricity: 'Electricity Bill',
        water: 'Water Bill',
        gas: 'Gas Bill',
        internet: 'Internet Bill',
        mobile: 'Mobile Recharge'
    };
    
    document.getElementById('payment-modal-title').textContent = categoryNames[category] || 'Make Payment';
    document.getElementById('payment-category').value = category;
    document.getElementById('payment-form').reset();
    document.getElementById('payment-category').value = category;
    document.getElementById('payment-error').textContent = '';
    document.getElementById('payment-success').classList.add('hidden');
    
    const providerSelect = document.getElementById('payment-provider');
    const providers = state.providers[category] || [];
    providerSelect.innerHTML = '<option value="">Select Provider</option>' +
        providers.map(p => `<option value="${p}">${p}</option>`).join('');
    
    modal.classList.remove('hidden');
}

async function handlePayment(e) {
    e.preventDefault();
    const errorEl = document.getElementById('payment-error');
    const successEl = document.getElementById('payment-success');
    errorEl.textContent = '';
    successEl.classList.add('hidden');
    
    const formData = new FormData(e.target);
    const data = {
        category: formData.get('category'),
        service_name: formData.get('service_name'),
        amount: parseFloat(formData.get('amount')),
        description: formData.get('description')
    };
    
    try {
        const response = await fetch(`${API_BASE}/payments/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            successEl.textContent = `Payment successful! Transaction ID: ${result.transaction.transaction_id}`;
            successEl.classList.remove('hidden');
            
            setTimeout(() => {
                closeModals();
                if (state.currentPage === 'dashboard') {
                    loadRecentTransactions();
                    loadSuggestions();
                } else if (state.currentPage === 'transactions') {
                    loadTransactions();
                    loadPaymentStats();
                }
            }, 2000);
        } else {
            errorEl.textContent = result.message || 'Payment failed. Please try again.';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => modal.classList.add('hidden'));
}
