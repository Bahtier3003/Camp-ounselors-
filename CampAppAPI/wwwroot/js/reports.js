let allSquads = [];
let allBuildings = [];

// Загрузка отчета
async function loadShiftReport() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        const user = getCurrentUser();
        if (user?.role !== 'admin') {
            showNotification('Доступ запрещен. Только для директора', 'error');
            return;
        }

        const shiftFilter = document.getElementById('shiftFilter')?.value || 'all';
        const buildingFilter = document.getElementById('buildingFilter')?.value || 'all';

        console.log('Фильтры:', { shiftFilter, buildingFilter });

        // Загружаем все отряды
        const response = await fetch('/api/squads', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        allSquads = await response.json();
        console.log('Все отряды:', allSquads);

        // Загружаем корпуса для фильтра
        const buildingsRes = await fetch('/api/buildings', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const buildings = await buildingsRes.json();

        // Заполняем фильтр корпусов
        const buildingSelect = document.getElementById('buildingFilter');
        if (buildingSelect && buildingSelect.options.length <= 1) {
            buildings.forEach(b => {
                const option = document.createElement('option');
                option.value = b.name;
                option.textContent = b.name;
                buildingSelect.appendChild(option);
            });
        }

        // Фильтруем данные
        let filteredSquads = [...allSquads];

        // Фильтр по смене
        if (shiftFilter !== 'all') {
            filteredSquads = filteredSquads.filter(s => {
                const squadShift = s.shiftNumber ? String(s.shiftNumber) : '';
                const filterShift = String(shiftFilter);
                return squadShift === filterShift;
            });
        }

        // Фильтр по корпусу
        if (buildingFilter !== 'all') {
            filteredSquads = filteredSquads.filter(s => s.buildingName === buildingFilter);
        }

        console.log('Отфильтровано отрядов:', filteredSquads.length);

        // Рендерим таблицу
        renderReportTable(filteredSquads);

        // Обновляем статистику
        updateSummary(filteredSquads);

    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка загрузки отчета', 'error');
    }
}

// Рендер таблицы
function renderReportTable(squads) {
    const tbody = document.getElementById('reportBody');
    if (!tbody) return;

    if (squads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty">Нет данных для отображения</td></tr>';
        return;
    }

    let html = '';
    squads.forEach((squad, index) => {
        const counselors = squad.counselors || [];
        const counselorNames = counselors.map(c => c.fullName).join(', ') || 'Не назначены';
        const shiftPeriod = squad.shiftPeriod || '—';

        html += `
            <tr>
                <td>${index + 1}</td>
                <td>${squad.shiftNumber || '—'}</td>
                <td>${shiftPeriod}</td>
                <td>${squad.buildingName || '—'}</td>
                <td>№${squad.number}</td>
                <td>${formatRooms(squad)}</td>
                <td>${squad.childrenCount || 0}</td>
                <td>${counselorNames}</td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

// Форматирование комнат
function formatRooms(squad) {
    let roomsList = squad.rooms;

    if (!roomsList && squad.room) {
        const roomNumber = parseInt(squad.room);
        if (!isNaN(roomNumber)) {
            const first = roomNumber;
            const last = roomNumber + 3;
            return `${first}-${last}`;
        }
        return squad.room;
    }

    if (typeof roomsList === 'string') {
        try {
            const parsed = JSON.parse(roomsList);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const first = parsed[0];
                const last = parsed[parsed.length - 1];
                return first === last ? first : `${first}-${last}`;
            }
        } catch (e) {
            return roomsList;
        }
    }

    if (Array.isArray(roomsList) && roomsList.length > 0) {
        const first = roomsList[0];
        const last = roomsList[roomsList.length - 1];
        return first === last ? first : `${first}-${last}`;
    }

    return '—';
}

// Обновление итоговой статистики
function updateSummary(squads) {
    const totalSquads = squads.length;
    const totalChildren = squads.reduce((sum, s) => sum + (s.childrenCount || 0), 0);

    const allCounselors = new Set();
    squads.forEach(squad => {
        if (squad.counselors) {
            squad.counselors.forEach(c => allCounselors.add(c.id));
        }
    });
    const totalCounselors = allCounselors.size;

    const avgChildren = totalSquads > 0 ? Math.round(totalChildren / totalSquads) : 0;

    document.getElementById('totalSquads').textContent = totalSquads;
    document.getElementById('totalChildren').textContent = totalChildren;
    document.getElementById('totalCounselors').textContent = totalCounselors;
    document.getElementById('avgChildren').textContent = avgChildren;
}

// Уведомление для экспорта (сверху справа)
function showExportNotification(message) {
    const oldNote = document.getElementById('exportNotification');
    if (oldNote) oldNote.remove();

    const notification = document.createElement('div');
    notification.id = 'exportNotification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 10px 18px;
        border-radius: 8px;
        background-color: #4CAF50;
        color: white;
        font-size: 14px;
        font-weight: 500;
        z-index: 10001;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        animation: slideInRight 0.3s ease, fadeOut 2s ease forwards;
        pointer-events: none;
    `;
    notification.textContent = message;

    // Добавляем стили анимации
    const style = document.getElementById('exportNotificationStyle');
    if (!style) {
        const newStyle = document.createElement('style');
        newStyle.id = 'exportNotificationStyle';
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
    }, 2500);
}

// Экспорт отчета в Excel
function exportReportToExcel() {
    const table = document.getElementById('reportTable');
    if (!table) return;

    const rows = [];

    // Заголовки
    const headers = [];
    table.querySelectorAll('thead th').forEach(th => {
        headers.push(th.textContent);
    });
    rows.push(headers);

    // Данные
    table.querySelectorAll('tbody tr').forEach(tr => {
        const row = [];
        tr.querySelectorAll('td').forEach(td => {
            row.push(td.textContent);
        });
        if (row.length > 0 && row[0] !== 'Нет данных для отображения') {
            rows.push(row);
        }
    });

    // Формируем CSV
    const csvContent = rows.map(row =>
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    // Скачиваем файл
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', `отчет_по_сменам_${new Date().toISOString().slice(0, 19)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Маленькое уведомление
    showExportNotification('✓ Отчет выгружен');
}

// Обновление навигации в зависимости от роли
function updateNavigationByRole(user) {
    const navBuildings = document.querySelector('a[href="/buildings.html"]');
    const navCounselors = document.querySelector('a[href="/counselors.html"]');
    const navReports = document.querySelector('a[href="/reports.html"]');
    const navProfile = document.querySelector('a[href="/profile.html"]');

    const isAdminUser = user?.role === 'admin';

    if (navReports) {
        navReports.style.display = isAdminUser ? 'inline-block' : 'none';
    }

    if (navBuildings) navBuildings.style.display = 'inline-block';
    if (navCounselors) navCounselors.style.display = 'inline-block';
    if (navProfile) navProfile.style.display = 'inline-block';
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    const user = getCurrentUser();

    const userNameSpan = document.getElementById('userName');
    if (userNameSpan && user) {
        userNameSpan.textContent = user.fullName || user.login;
    }

    applySavedSettings();
    updateThemeIcon();

    if (user?.role !== 'admin') {
        showNotification('Доступ запрещен. Только для директора', 'error');
        return;
    }

    updateNavigationByRole(user);
    loadShiftReport();
});