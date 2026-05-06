// Загрузка дашборда
async function loadDashboard() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        const user = getCurrentUser();

        applySavedSettings();
        updateThemeIcon();

        if (user && user.role === 'admin') {
            const adminBadge = document.getElementById('adminBadge');
            if (adminBadge) adminBadge.style.display = 'inline-block';
        }

        const userNameSpan = document.getElementById('userName');
        if (userNameSpan && user) {
            userNameSpan.textContent = user.fullName || user.login;
        }

        updateNavigationByRole(user);

        await loadStatistics();
        loadActivity();

    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка загрузки дашборда', 'error');
    }
}

// Загрузка статистики
async function loadStatistics() {
    try {
        const token = localStorage.getItem('token');

        const buildingsRes = await fetch('/api/buildings', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const buildings = await buildingsRes.json();

        let totalFloors = 0;
        let totalRooms = 0;
        let totalSquads = 0;
        let totalChildren = 0;

        buildings.forEach(building => {
            if (building.floors) {
                totalFloors += building.floors.length;
                building.floors.forEach(floor => {
                    if (floor.rooms) totalRooms += floor.rooms.length;
                    if (floor.squads) {
                        totalSquads += floor.squads.length;
                        floor.squads.forEach(squad => {
                            totalChildren += squad.childrenCount || 0;
                        });
                    }
                });
            }
        });

        const counselorsRes = await fetch('/api/counselors', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const counselors = await counselorsRes.json();

        const freeCounselors = counselors.filter(c => !c.squadId).length;
        const assignedCounselors = counselors.filter(c => c.squadId).length;

        document.getElementById('statBuildings').textContent = buildings.length;
        document.getElementById('statFloors').textContent = totalFloors;
        document.getElementById('statRooms').textContent = totalRooms;
        document.getElementById('statSquads').textContent = totalSquads;
        document.getElementById('statCounselors').textContent = counselors.length;
        document.getElementById('statFreeCounselors').textContent = freeCounselors;
        document.getElementById('statAssignedCounselors').textContent = assignedCounselors;
        document.getElementById('statChildren').textContent = totalChildren;

    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        showNotification('Ошибка загрузки статистики', 'error');
    }
}

// Загрузка активности
// Загрузка активности
function loadActivity() {
    const user = getCurrentUser();
    const now = new Date();

    const activities = [
        { time: now, action: 'Вход в систему', user: user?.fullName, type: 'login' },
        { time: new Date(now.getTime() - 5 * 60000), action: 'Просмотр дашборда', user: user?.fullName, type: 'view' },
        { time: new Date(now.getTime() - 15 * 60000), action: 'Загрузка списка вожатых', user: user?.fullName, type: 'load' },
        { time: new Date(now.getTime() - 30 * 60000), action: 'Просмотр статистики', user: user?.fullName, type: 'view' },
        { time: new Date(now.getTime() - 60 * 60000), action: 'Редактирование профиля', user: user?.fullName, type: 'edit' }
    ];

    const activityList = document.getElementById('activityList');
    if (activityList) {
        activityList.innerHTML = activities.map(a => `
            <div class="activity-item">
                <div class="activity-time">${formatTimeAgo(a.time)}</div>
                <div class="activity-action">
                    <span class="activity-icon">${getActivityIcon(a.type)}</span>
                    ${a.action}
                </div>
                <div class="activity-user">${a.user || 'Система'}</div>
            </div>
        `).join('');
    }
}

// Форматирование времени (сколько минут/часов назад)
function formatTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'только что';
    if (diffMins < 60) return `${diffMins} мин назад`;
    if (diffHours < 24) return `${diffHours} ч ${diffMins % 60} мин назад`;
    return `${diffDays} дн назад`;
}

// Иконка для типа действия
function getActivityIcon(type) {
    const icons = {
        login: '🔓',
        logout: '🔒',
        view: '👁️',
        edit: '✏️',
        delete: '🗑️',
        create: '➕',
        assign: '📎',
        release: '🔓',
        export: '📊',
        password: '🔑',
        load: '🔄',
        update: '💾',
        default: '📌'
    };
    return icons[type] || icons.default;
}

// Получить текущего пользователя
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        try {
            return JSON.parse(userStr);
        } catch (e) {
            return null;
        }
    }
    return null;
}

// Обновление навигации в зависимости от роли
function updateNavigationByRole(user) {
    const navBuildings = document.querySelector('a[href="/buildings.html"]');
    const navCounselors = document.querySelector('a[href="/counselors.html"]');
    const navReports = document.querySelector('a[href="/reports.html"]');

    if (navBuildings) navBuildings.style.display = 'inline-block';
    if (navCounselors) navCounselors.style.display = 'inline-block';
    
    // Скрываем Отчеты для не-админов
    if (navReports && user?.role !== 'admin') {
        navReports.style.display = 'none';
    }
}

// Обновление иконки темы
function updateThemeIcon() {
    const themeIcon = document.getElementById('themeIcon');
    if (themeIcon) {
        const theme = localStorage.getItem('theme') || 'light';
        themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

// Применение сохраненных настроек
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

// Показать уведомление
function showNotification(message, type = 'info') {
    let notification = document.getElementById('notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'notification';
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: slideInBottom 0.3s ease;
            transition: opacity 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        document.body.appendChild(notification);

        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInBottom {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
    }

    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        info: '#2196F3',
        warning: '#ff9800'
    };

    notification.style.backgroundColor = colors[type] || colors.info;
    notification.textContent = message;
    notification.style.display = 'block';

    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
            notification.style.display = 'none';
            notification.style.opacity = '1';
        }, 300);
    }, 3000);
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
    showNotification(newTheme === 'dark' ? '🌙 Включена темная тема' : '☀️ Включена светлая тема', 'info');
};

// Переключение режима доступности
window.toggleAccessibility = function () {
    const currentMode = localStorage.getItem('accessibility') || 'normal';
    let newMode;

    if (currentMode === 'normal') {
        newMode = 'high-contrast';
        document.body.classList.add('high-contrast');
        document.body.classList.remove('large-text');
        showNotification('🔆 Включен режим высокого контраста (для слабовидящих)', 'info');
    } else if (currentMode === 'high-contrast') {
        newMode = 'large-text';
        document.body.classList.remove('high-contrast');
        document.body.classList.add('large-text');
        showNotification('🔍 Включен режим крупного текста', 'info');
    } else {
        newMode = 'normal';
        document.body.classList.remove('high-contrast', 'large-text');
        showNotification('👁 Обычный режим', 'info');
    }

    localStorage.setItem('accessibility', newMode);
};

// Выход
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }
    loadDashboard();
});