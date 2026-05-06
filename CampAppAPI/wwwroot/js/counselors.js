// Глобальные переменные
let allCounselors = [];

// Загрузка списка вожатых
async function loadCounselors() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        const response = await fetch('/api/counselors', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/';
            return;
        }

        if (!response.ok) {
            throw new Error('Ошибка загрузки');
        }

        allCounselors = await response.json();
        console.log('Загружено вожатых:', allCounselors.length);

        await loadSquadInfoForCounselors();
        updateStats();
        renderCounselors(allCounselors);

    } catch (error) {
        console.error('Ошибка:', error);
        const container = document.getElementById('counselorsList');
        if (container) container.innerHTML = '<div class="error">Ошибка загрузки: ' + error.message + '</div>';
    }
}

// Загружаем информацию об отрядах для всех вожатых
async function loadSquadInfoForCounselors() {
    const token = localStorage.getItem('token');

    for (const counselor of allCounselors) {
        if (counselor.squadId) {
            try {
                const squadResponse = await fetch(`/api/squads/${counselor.squadId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (squadResponse.ok) {
                    counselor.squad = await squadResponse.json();
                }
            } catch (error) {
                console.error(`Ошибка загрузки отряда для вожатого ${counselor.id}:`, error);
            }
        }
    }
}

// Обновление статистики
function updateStats() {
    const total = allCounselors.length;
    const free = allCounselors.filter(c => !c.squadId).length;
    const assigned = allCounselors.filter(c => c.squadId).length;

    const totalEl = document.getElementById('totalCount');
    const freeEl = document.getElementById('freeCount');
    const assignedEl = document.getElementById('assignedCount');

    if (totalEl) totalEl.innerHTML = `Всего: ${total}`;
    if (freeEl) freeEl.innerHTML = `Свободны: ${free}`;
    if (assignedEl) assignedEl.innerHTML = `Закреплены: ${assigned}`;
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

// Проверка прав администратора
function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

// Обновление навигации
function updateNavigationByRole(user) {
    const navBuildings = document.querySelector('a[href="/buildings.html"]');
    const navCounselors = document.querySelector('a[href="/counselors.html"]');
    const navReports = document.querySelector('a[href="/reports.html"]');

    // Основные разделы видят все
    if (navBuildings) navBuildings.style.display = 'inline-block';
    if (navCounselors) navCounselors.style.display = 'inline-block';

    // Отчеты видят только админы
    if (navReports) {
        navReports.style.display = user?.role === 'admin' ? 'inline-block' : 'none';
    }
}

// Отображение списка вожатых
function renderCounselors(counselors) {
    const container = document.getElementById('counselorsList');
    if (!container) return;

    if (!counselors || counselors.length === 0) {
        container.innerHTML = '<div class="empty">📋 Нет вожатых. Добавьте первого вожатого!</div>';
        return;
    }

    const isAdminUser = isAdmin();
    let html = '';

    for (let i = 0; i < counselors.length; i++) {
        const c = counselors[i];
        const isFree = !c.squadId;
        const statusClass = isFree ? 'free' : 'assigned';
        const statusText = isFree ? 'Свободен' : 'В отряде';

        let squadInfoHtml = '';
        if (!isFree && c.squad) {
            let roomsDisplay = '—';
            if (c.squad.rooms && c.squad.rooms.length > 0) {
                const firstRoom = c.squad.rooms[0];
                const lastRoom = c.squad.rooms[c.squad.rooms.length - 1];
                roomsDisplay = firstRoom + '-' + lastRoom;
            } else if (c.squad.room) {
                const roomNumber = parseInt(c.squad.room);
                if (!isNaN(roomNumber)) {
                    roomsDisplay = roomNumber + '-' + (roomNumber + 3);
                } else {
                    roomsDisplay = c.squad.room;
                }
            }

            squadInfoHtml = `
                <div class="squad-info">
                    <div class="squad-title">📋 Информация об отряде:</div>
                    <div class="squad-detail">🏢 Отряд №${c.squad.number || '—'}</div>
                    <div class="squad-detail">📐 Корпус: ${escapeHtml(c.squad.buildingName || '—')}</div>
                    <div class="squad-detail">📋 Этаж: ${c.squad.floorNumber || '—'}</div>
                    <div class="squad-detail">👶 Детей: ${c.squad.childrenCount || 0}</div>
                    <div class="squad-detail">🚪 Комнаты: ${roomsDisplay}</div>
                </div>
            `;
        } else if (!isFree && !c.squad) {
            squadInfoHtml = `
                <div class="squad-info">
                    <div class="squad-title">📋 Информация об отряде:</div>
                    <div class="squad-detail">🏢 Отряд ID: ${c.squadId}</div>
                    <div class="squad-detail" style="color: #ff9800;">⚠️ Данные об отряде загружаются...</div>
                </div>
            `;
        } else {
            squadInfoHtml = `
                <div class="squad-info free-info">
                    <div class="squad-title">📋 Статус:</div>
                    <div class="squad-detail">✅ Вожатый свободен и готов к назначению</div>
                </div>
            `;
        }

        let actionsHtml = '';
        if (isAdminUser) {
            actionsHtml = `
                <div class="counselor-actions">
                    <button class="btn-edit" data-action="edit" data-id="${c.id}">✏️ Редактировать</button>
                    ${isFree ?
                    `<button class="btn-assign" data-action="assign" data-id="${c.id}" data-name="${escapeHtml(c.fullName).replace(/'/g, "\\'")}">📎 Назначить в отряд</button>` :
                    `<button class="btn-release" data-action="release" data-id="${c.id}">🔓 Освободить</button>`
                }
                    <button class="btn-delete" data-action="delete" data-id="${c.id}">🗑️ Удалить</button>
                </div>
            `;
        } else {
            actionsHtml = `
                <div class="counselor-actions user-view-only">
                    <span class="readonly-badge">🔒 Только просмотр</span>
                </div>
            `;
        }

        html += `
            <div class="counselor-card ${statusClass}">
                <div class="counselor-header-info">
                    <div class="counselor-avatar">
                        ${isFree ? '👨‍🏫' : '👨‍💼'}
                    </div>
                    <div class="counselor-basic-info">
                        <div class="counselor-name">${escapeHtml(c.fullName || 'Без имени')}</div>
                        <div class="counselor-details">
                            <div class="counselor-detail-item">💼 ${escapeHtml(c.position || 'Вожатый')}</div>
                            <div class="counselor-detail-item">📞 ${escapeHtml(c.phone || 'Не указан')}</div>
                        </div>
                        <div class="counselor-status-badge ${statusClass}">
                            ${statusText}
                        </div>
                    </div>
                </div>
                ${squadInfoHtml}
                ${actionsHtml}
            </div>
        `;
    }
    container.innerHTML = html;
}

// Экранирование HTML
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Делегирование событий
function setupEventDelegation() {
    const container = document.getElementById('counselorsList');
    if (!container) return;

    container.addEventListener('click', async function (event) {
        const button = event.target.closest('button');
        if (!button) return;

        event.stopPropagation();
        const action = button.getAttribute('data-action');
        const id = parseInt(button.getAttribute('data-id'));

        if (!action || !id) return;

        if (['edit', 'delete', 'release', 'assign'].includes(action) && !isAdmin()) {
            showNotification('Доступ запрещен. Только для администраторов', 'error');
            return;
        }

        switch (action) {
            case 'edit':
                await editCounselor(id);
                break;
            case 'delete':
                await deleteCounselor(id);
                break;
            case 'release':
                await releaseCounselor(id);
                break;
            case 'assign':
                const name = button.getAttribute('data-name');
                await showAssignModal(id, name);
                break;
        }
    });
}

// Фильтрация
function filterCounselors() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';

    let filtered = [...allCounselors];

    if (statusFilter === 'free') {
        filtered = filtered.filter(c => !c.squadId);
    } else if (statusFilter === 'assigned') {
        filtered = filtered.filter(c => c.squadId);
    }

    if (searchTerm) {
        filtered = filtered.filter(c => (c.fullName || '').toLowerCase().includes(searchTerm));
    }

    renderCounselors(filtered);
}

// Показать модальное окно добавления
function showAddCounselorModal() {
    if (!isAdmin()) {
        showNotification('Доступ запрещен. Только для администраторов', 'error');
        return;
    }

    const modal = document.getElementById('addCounselorModal');
    if (modal) modal.style.display = 'flex';

    const nameInput = document.getElementById('counselorFullName');
    const phoneInput = document.getElementById('counselorPhone');
    const positionInput = document.getElementById('counselorPosition');
    if (nameInput) nameInput.value = '';
    if (phoneInput) phoneInput.value = '';
    if (positionInput) positionInput.value = '';
}

function closeAddCounselorModal() {
    const modal = document.getElementById('addCounselorModal');
    if (modal) modal.style.display = 'none';
}

// Добавить вожатого
async function addCounselor() {
    const fullName = document.getElementById('counselorFullName')?.value;
    const phone = document.getElementById('counselorPhone')?.value;
    const position = document.getElementById('counselorPosition')?.value;

    if (!fullName || !phone) {
        showNotification('Заполните обязательные поля (ФИО и Телефон)', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/counselors', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                fullName: fullName,
                phone: phone,
                position: position || 'Вожатый'
            })
        });

        if (response.ok) {
            showNotification('Вожатый добавлен', 'success');
            closeAddCounselorModal();
            await loadCounselors();
        } else {
            const error = await response.json();
            showNotification('Ошибка: ' + (error.message || 'Неизвестная ошибка'), 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка добавления вожатого', 'error');
    }
}

// Редактировать вожатого
async function editCounselor(id) {
    const counselor = allCounselors.find(c => c.id === id);
    if (!counselor) return;

    document.getElementById('editCounselorId').value = counselor.id;
    document.getElementById('editCounselorFullName').value = counselor.fullName || '';
    document.getElementById('editCounselorPhone').value = counselor.phone || '';
    document.getElementById('editCounselorPosition').value = counselor.position || 'Вожатый';

    const modal = document.getElementById('editCounselorModal');
    if (modal) modal.style.display = 'flex';
}

function closeEditCounselorModal() {
    const modal = document.getElementById('editCounselorModal');
    if (modal) modal.style.display = 'none';
}

// Обновить данные вожатого
async function updateCounselor() {
    const id = document.getElementById('editCounselorId').value;
    const fullName = document.getElementById('editCounselorFullName').value;
    const phone = document.getElementById('editCounselorPhone').value;
    const position = document.getElementById('editCounselorPosition').value;

    if (!fullName || !phone) {
        showNotification('Заполните обязательные поля (ФИО и Телефон)', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/counselors/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                fullName: fullName,
                phone: phone,
                position: position || 'Вожатый'
            })
        });

        if (response.ok) {
            showNotification('Данные вожатого обновлены', 'success');
            closeEditCounselorModal();
            await loadCounselors();
        } else {
            const error = await response.json();
            showNotification('Ошибка: ' + (error.message || 'Неизвестная ошибка'), 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка обновления данных', 'error');
    }
}

// Удалить вожатого
async function deleteCounselor(id) {
    const counselor = allCounselors.find(c => c.id === id);
    if (!confirm(`Удалить вожатого "${counselor?.fullName}"?`)) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/counselors/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            showNotification('Вожатый удален', 'success');
            await loadCounselors();
        } else {
            showNotification('Ошибка удаления', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка удаления', 'error');
    }
}

// Освободить вожатого
async function releaseCounselor(id) {
    if (!confirm('Освободить вожатого от отряда?')) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/counselors/${id}/release`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({})
        });

        if (response.ok) {
            showNotification('Вожатый освобожден', 'success');
            await loadCounselors();
        } else {
            showNotification('Ошибка освобождения', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка освобождения', 'error');
    }
}

// Показать модальное окно назначения
async function showAssignModal(id, name) {
    alert(`Назначение вожатого "${name}" в отряд будет доступно позже`);
}

function closeAssignModal() {
    const modal = document.getElementById('assignModal');
    if (modal) modal.style.display = 'none';
}

async function loadSquadsForAssign() { }
async function confirmAssign() { }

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
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: slideIn 0.3s ease;
            transition: opacity 0.3s ease;
        `;
        document.body.appendChild(notification);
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

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    applySavedSettings();
    updateThemeIcon();

    const user = getCurrentUser();
    const userNameSpan = document.getElementById('userName');
    if (userNameSpan && user) {
        userNameSpan.textContent = user.fullName || user.login;
    }

    // Обновляем навигацию сразу
    updateNavigationByRole(user);

    // Скрываем Отчеты для не-админов
    const navReports = document.querySelector('a[href="/reports.html"]');
    if (navReports && user?.role !== 'admin') {
        navReports.style.display = 'none';
    }

    if (!isAdmin()) {
        const addBtn = document.querySelector('.page-header .btn-primary');
        if (addBtn) addBtn.style.display = 'none';
    }

    loadCounselors();
    setupEventDelegation();
});