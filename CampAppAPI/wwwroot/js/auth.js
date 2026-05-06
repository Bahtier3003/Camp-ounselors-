// Глобальные переменные
let currentUser = null;
let deferredPrompt = null;

// Получение текущего пользователя
function getCurrentUser() {
    if (!currentUser) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            try {
                currentUser = JSON.parse(userStr);
            } catch (e) {
                currentUser = null;
            }
        }
    }
    return currentUser;
}

// Проверка прав администратора
function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

// Применение сохраненных настроек темы и доступности
function applySavedSettings() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    const savedAccessibility = localStorage.getItem('accessibility') || 'normal';

    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }

    document.body.classList.remove('high-contrast', 'large-text');
    if (savedAccessibility === 'high-contrast') {
        document.body.classList.add('high-contrast');
    } else if (savedAccessibility === 'large-text') {
        document.body.classList.add('large-text');
    }

    updateThemeIcon();
}

// Обновление иконки темы
function updateThemeIcon() {
    const themeIcon = document.getElementById('themeIcon');
    if (themeIcon) {
        const theme = localStorage.getItem('theme') || 'light';
        themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

// Маленькое уведомление сверху справа
function showSmallNotification(message, type = 'info') {
    const oldNote = document.getElementById('smallNotification');
    if (oldNote) oldNote.remove();

    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        info: '#2196F3',
        warning: '#ff9800'
    };

    const notification = document.createElement('div');
    notification.id = 'smallNotification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 8px 16px;
        border-radius: 8px;
        background-color: ${colors[type] || colors.info};
        color: white;
        font-size: 13px;
        font-weight: 500;
        z-index: 10001;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        animation: slideInRight 0.3s ease, fadeOut 2s ease forwards;
        pointer-events: none;
    `;
    notification.textContent = message;

    const style = document.getElementById('smallNotificationStyle');
    if (!style) {
        const newStyle = document.createElement('style');
        newStyle.id = 'smallNotificationStyle';
        newStyle.textContent = `
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes fadeOut {
                0% { opacity: 1; }
                70% { opacity: 1; }
                100% { opacity: 0; display: none; }
            }
        `;
        document.head.appendChild(newStyle);
    }

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification) notification.remove();
    }, 2000);
}

// Переключение темы
window.toggleTheme = function () {
    const currentTheme = localStorage.getItem('theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    localStorage.setItem('theme', newTheme);

    if (newTheme === 'dark') {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }

    updateThemeIcon();
    showSmallNotification(newTheme === 'dark' ? '🌙 Темная тема' : '☀️ Светлая тема', 'info');
};

// Переключение режима доступности
window.toggleAccessibility = function () {
    const currentMode = localStorage.getItem('accessibility') || 'normal';
    let newMode;

    if (currentMode === 'normal') {
        newMode = 'high-contrast';
        document.body.classList.add('high-contrast');
        document.body.classList.remove('large-text');
        showSmallNotification('🔆 Высокий контраст', 'info');
    } else if (currentMode === 'high-contrast') {
        newMode = 'large-text';
        document.body.classList.remove('high-contrast');
        document.body.classList.add('large-text');
        showSmallNotification('🔍 Крупный текст', 'info');
    } else {
        newMode = 'normal';
        document.body.classList.remove('high-contrast', 'large-text');
        showSmallNotification('👁 Обычный режим', 'info');
    }

    localStorage.setItem('accessibility', newMode);
};

// Вход в систему
async function login() {
    const loginInput = document.getElementById('login');
    const passwordInput = document.getElementById('password');
    const errorDiv = document.getElementById('errorMessage');

    const loginValue = loginInput?.value || '';
    const passwordValue = passwordInput?.value || '';

    if (!loginValue || !passwordValue) {
        if (errorDiv) {
            errorDiv.textContent = 'Заполните все поля';
            errorDiv.classList.add('show');
            setTimeout(() => errorDiv.classList.remove('show'), 3000);
        }
        return;
    }

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ login: loginValue, password: passwordValue })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            localStorage.setItem('user', JSON.stringify(data.user));

            applySavedSettings();

            window.location.href = '/dashboard.html';
        } else {
            if (errorDiv) {
                errorDiv.textContent = data.message || 'Неверный логин или пароль';
                errorDiv.classList.add('show');
                setTimeout(() => errorDiv.classList.remove('show'), 3000);
            }
        }
    } catch (error) {
        console.error('Ошибка входа:', error);
        if (errorDiv) {
            errorDiv.textContent = 'Ошибка соединения с сервером';
            errorDiv.classList.add('show');
            setTimeout(() => errorDiv.classList.remove('show'), 3000);
        }
    }
}

// Регистрация
async function register() {
    const loginInput = document.getElementById('regLogin');
    const passwordInput = document.getElementById('regPassword');
    const fullNameInput = document.getElementById('regFullName');
    const positionInput = document.getElementById('regPosition');
    const emailInput = document.getElementById('regEmail');
    const phoneInput = document.getElementById('regPhone');
    const errorDiv = document.getElementById('regErrorMessage');
    const successDiv = document.getElementById('regSuccessMessage');

    const login = loginInput?.value || '';
    const password = passwordInput?.value || '';
    const fullName = fullNameInput?.value || '';
    const position = positionInput?.value || '';
    const email = emailInput?.value || '';
    const phone = phoneInput?.value || '';

    if (!login || !password || !fullName) {
        if (errorDiv) {
            errorDiv.textContent = 'Заполните обязательные поля (Логин, Пароль, ФИО)';
            errorDiv.classList.add('show');
            setTimeout(() => errorDiv.classList.remove('show'), 3000);
        }
        return;
    }

    if (password.length < 4) {
        if (errorDiv) {
            errorDiv.textContent = 'Пароль должен содержать минимум 4 символа';
            errorDiv.classList.add('show');
            setTimeout(() => errorDiv.classList.remove('show'), 3000);
        }
        return;
    }

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ login, password, fullName, position, email, phone })
        });

        const data = await response.json();

        if (response.ok) {
            if (successDiv) {
                successDiv.textContent = 'Регистрация успешна! Теперь вы можете войти.';
                successDiv.classList.add('show');
            }
            if (loginInput) loginInput.value = '';
            if (passwordInput) passwordInput.value = '';
            if (fullNameInput) fullNameInput.value = '';
            if (positionInput) positionInput.value = '';
            if (emailInput) emailInput.value = '';
            if (phoneInput) phoneInput.value = '';

            setTimeout(() => {
                if (typeof switchTab === 'function') {
                    switchTab('login');
                }
                if (successDiv) successDiv.classList.remove('show');
            }, 2000);
        } else {
            if (errorDiv) {
                errorDiv.textContent = data.message || 'Ошибка регистрации';
                errorDiv.classList.add('show');
                setTimeout(() => errorDiv.classList.remove('show'), 3000);
            }
        }
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        if (errorDiv) {
            errorDiv.textContent = 'Ошибка соединения с сервером';
            errorDiv.classList.add('show');
            setTimeout(() => errorDiv.classList.remove('show'), 3000);
        }
    }
}

// Переключение между формами
function switchTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.tab-btn');

    if (tab === 'login') {
        if (loginForm) loginForm.classList.add('active');
        if (registerForm) registerForm.classList.remove('active');
        if (tabs[0]) tabs[0].classList.add('active');
        if (tabs[1]) tabs[1].classList.remove('active');
        const errorDiv = document.getElementById('errorMessage');
        const regErrorDiv = document.getElementById('regErrorMessage');
        const regSuccessDiv = document.getElementById('regSuccessMessage');
        if (errorDiv) errorDiv.classList.remove('show');
        if (regErrorDiv) regErrorDiv.classList.remove('show');
        if (regSuccessDiv) regSuccessDiv.classList.remove('show');
    } else {
        if (loginForm) loginForm.classList.remove('active');
        if (registerForm) registerForm.classList.add('active');
        if (tabs[0]) tabs[0].classList.remove('active');
        if (tabs[1]) tabs[1].classList.add('active');
        const errorDiv = document.getElementById('errorMessage');
        const regErrorDiv = document.getElementById('regErrorMessage');
        const regSuccessDiv = document.getElementById('regSuccessMessage');
        if (errorDiv) errorDiv.classList.remove('show');
        if (regErrorDiv) regErrorDiv.classList.remove('show');
        if (regSuccessDiv) regSuccessDiv.classList.remove('show');
    }
}

function showRegister() {
    switchTab('register');
}

function showLogin() {
    switchTab('login');
}

// Выход
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    window.location.href = '/';
}

// Инициализация страницы входа
function initLoginPage() {
    applySavedSettings();

    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') login();
        });
    }

    const regPasswordInput = document.getElementById('regPassword');
    if (regPasswordInput) {
        regPasswordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') register();
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('loginForm')) {
        initLoginPage();
    }
});