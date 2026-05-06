let currentBuilding = null;
let currentFloorsData = null;
let currentFloorNumber = null;
let currentSquadId = null;
let editingSquadId = null;

// Получение списка корпусов с сервера
async function getBuildings() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/buildings', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки корпусов');
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка:', error);
        return [];
    }
}

// Получение списка свободных вожатых
async function getFreeCounselors() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/counselors/free', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки вожатых');
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка:', error);
        return [];
    }
}

// Обновление данных текущего этажа
async function refreshCurrentFloor() {
    if (currentBuilding && currentFloorNumber !== null) {
        const buildings = await getBuildings();
        let building = null;
        for (let i = 0; i < buildings.length; i++) {
            if (buildings[i].name === currentBuilding) {
                building = buildings[i];
                break;
            }
        }
        if (building) {
            currentFloorsData = building.floors;
            await selectFloor(currentFloorNumber);
        }
    }
}

// Загрузка списка корпусов
async function loadBuildings() {
    const container = document.getElementById('buildingsGrid');
    if (!container) return;

    try {
        const buildings = await getBuildings();
        if (!buildings || buildings.length === 0) {
            container.innerHTML = '<div class="empty">Нет корпусов</div>';
            return;
        }

        let html = '';
        for (let i = 0; i < buildings.length; i++) {
            const building = buildings[i];
            let totalSquads = 0;
            if (building.floors) {
                for (let f = 0; f < building.floors.length; f++) {
                    if (building.floors[f].squads) {
                        totalSquads += building.floors[f].squads.length;
                    }
                }
            }
            html += '<div class="building-card" onclick="selectBuilding(\'' + building.name + '\')">';
            html += '<h3>' + building.name + '</h3>';
            html += '<div class="building-info">';
            html += '<span>📐 ' + (building.floors ? building.floors.length : 0) + ' этажей</span>';
            html += '<span>👥 ' + totalSquads + ' отрядов</span>';
            html += '</div></div>';
        }
        container.innerHTML = html;
    } catch (error) {
        console.error('Ошибка загрузки корпусов:', error);
        container.innerHTML = '<div class="error">Ошибка загрузки: ' + error.message + '</div>';
    }
}

// Выбор корпуса
async function selectBuilding(buildingName) {
    currentBuilding = buildingName;
    const buildings = await getBuildings();
    let building = null;
    for (let i = 0; i < buildings.length; i++) {
        if (buildings[i].name === buildingName) {
            building = buildings[i];
            break;
        }
    }
    if (!building) return;

    currentFloorsData = building.floors;

    const modal = document.getElementById('floorModal');
    const modalTitle = document.getElementById('modalTitle');
    const floorsList = document.getElementById('floorsList');

    modalTitle.innerHTML = buildingName;

    let floorsHtml = '<div class="floors-container">';
    if (building.floors && building.floors.length > 0) {
        for (let i = 0; i < building.floors.length; i++) {
            const floor = building.floors[i];
            floorsHtml += '<div class="floor-card" onclick="selectFloor(' + floor.number + ')">';
            floorsHtml += '<div class="floor-number">' + floor.number + ' этаж</div>';
            floorsHtml += '<div class="floor-info">📋 ' + (floor.squads ? floor.squads.length : 0) + ' отрядов</div>';
            floorsHtml += '</div>';
        }
    } else {
        floorsHtml += '<div class="empty">Нет этажей</div>';
    }
    floorsHtml += '</div>';
    floorsList.innerHTML = floorsHtml;
    modal.style.display = 'flex';
}

// Выбор этажа
async function selectFloor(floorNumber) {
    let floor = null;
    for (let i = 0; i < currentFloorsData.length; i++) {
        if (currentFloorsData[i].number === floorNumber) {
            floor = currentFloorsData[i];
            break;
        }
    }
    if (!floor) return;

    currentFloorNumber = floorNumber;

    const modalTitle = document.getElementById('modalTitle');
    const floorsList = document.getElementById('floorsList');

    modalTitle.innerHTML = currentBuilding + ' - ' + floorNumber + ' этаж <span class="back-link" onclick="backToFloors()">← Назад к этажам</span>';

    const rooms = floor.rooms || [];
    const squadGroups = [];

    for (let i = 0; i < rooms.length; i += 4) {
        const groupRooms = [];
        for (let j = i; j < i + 4 && j < rooms.length; j++) {
            groupRooms.push(rooms[j]);
        }
        squadGroups.push({
            title: 'Отряд ' + (Math.floor(i / 4) + 1),
            rooms: groupRooms,
            roomRange: groupRooms[0] + '-' + groupRooms[groupRooms.length - 1]
        });
    }

    const isAdminUser = isAdmin();

    let squadsHtml = '<div class="squads-container">';
    for (let g = 0; g < squadGroups.length; g++) {
        const group = squadGroups[g];

        let existingSquad = null;
        if (floor.squads) {
            for (let s = 0; s < floor.squads.length; s++) {
                const squadRoom = floor.squads[s].room;
                if (group.rooms.includes(squadRoom)) {
                    existingSquad = floor.squads[s];
                    break;
                }
            }
        }

        if (existingSquad) {
            let roomsDisplay = group.roomRange;
            if (existingSquad.rooms && existingSquad.rooms.length > 0) {
                const firstRoom = existingSquad.rooms[0];
                const lastRoom = existingSquad.rooms[existingSquad.rooms.length - 1];
                roomsDisplay = firstRoom + '-' + lastRoom;
            }

            squadsHtml += '<div class="squad-card occupied">';
            squadsHtml += '<div class="squad-header" onclick="showSquadDetails(' + existingSquad.id + ')">';
            squadsHtml += '<h3>' + group.title + '</h3>';
            squadsHtml += '<span class="room-range">Комнаты ' + roomsDisplay + '</span>';
            squadsHtml += '</div>';
            squadsHtml += '<div class="squad-details">';
            squadsHtml += '<div class="rooms-list">';

            for (let r = 0; r < group.rooms.length; r++) {
                const room = group.rooms[r];
                squadsHtml += '<div class="room-badge">' + room + '</div>';
            }

            squadsHtml += '</div>';
            squadsHtml += '<div class="squad-info">';
            squadsHtml += '<div><strong>📋 Отряд №' + existingSquad.number + '</strong></div>';
            squadsHtml += '<div>👶 Детей: ' + (existingSquad.childrenCount || 0) + '</div>';

            // Кнопки действий - только для администраторов
            squadsHtml += '<div class="squad-actions" onclick="event.stopPropagation()">';
            if (isAdminUser) {
                squadsHtml += '<button class="btn-small" onclick="event.stopPropagation(); openEditSquadModal(' + existingSquad.id + ')">✏️ Редактировать</button>';
                squadsHtml += '<button class="btn-small danger" onclick="event.stopPropagation(); deleteSquadConfirm(' + existingSquad.id + ')">🗑️ Удалить</button>';
            }
            squadsHtml += '</div>';
            squadsHtml += '<div class="click-hint" style="cursor: pointer;" onclick="showSquadDetails(' + existingSquad.id + ')">🔍 Нажмите для просмотра информации</div>';
            squadsHtml += '</div></div></div>';
        } else {
            const roomsStr = group.rooms.join(',');
            squadsHtml += '<div class="squad-card free">';
            squadsHtml += '<div class="squad-header">';
            squadsHtml += '<h3>' + group.title + '</h3>';
            squadsHtml += '<span class="room-range">Комнаты ' + group.roomRange + '</span>';
            squadsHtml += '</div>';
            squadsHtml += '<div class="squad-details">';
            squadsHtml += '<div class="rooms-list">';

            for (let r = 0; r < group.rooms.length; r++) {
                const room = group.rooms[r];
                squadsHtml += '<div class="room-badge">' + room + '</div>';
            }

            squadsHtml += '</div>';
            // Кнопка создания отряда - только для администраторов
            if (isAdminUser) {
                squadsHtml += '<button class="btn-primary" onclick="openCreateSquadModal(\'' + currentBuilding + '\', ' + floorNumber + ', \'' + roomsStr + '\')">+ Создать отряд (4 комнаты)</button>';
            } else {
                squadsHtml += '<div class="readonly-message">🔒 Только для просмотра</div>';
            }
            squadsHtml += '</div></div>';
        }
    }
    squadsHtml += '</div>';
    floorsList.innerHTML = squadsHtml;
}

// Открыть модальное окно создания отряда
function openCreateSquadModal(buildingName, floorNumber, roomsString) {
    currentBuilding = buildingName;
    currentFloorNumber = floorNumber;
    editingSquadId = null;

    const modal = document.getElementById('createSquadModal');
    const modalTitle = document.getElementById('createSquadModalTitle');
    const saveBtn = document.getElementById('saveSquadBtn');
    if (modalTitle) modalTitle.innerHTML = 'Создание отряда';
    if (saveBtn) saveBtn.textContent = 'Создать отряд';

    const roomsInput = document.getElementById('squadRooms');
    if (roomsInput) roomsInput.value = roomsString;

    const floorInput = document.getElementById('squadFloor');
    if (floorInput) floorInput.value = floorNumber;

    const buildingInput = document.getElementById('squadBuilding');
    if (buildingInput) buildingInput.value = buildingName;

    const squadNumber = document.getElementById('squadNumber');
    const childrenCount = document.getElementById('squadChildrenCount');
    if (squadNumber) squadNumber.value = '';
    if (childrenCount) childrenCount.value = '';

    loadFreeCounselorsForModal();

    if (modal) modal.style.display = 'flex';
}

// Загрузить свободных вожатых для создания (только free статус)
async function loadFreeCounselorsForModal() {
    try {
        const token = localStorage.getItem('token');
        // Добавляем timestamp для предотвращения кеширования
        const response = await fetch('/api/counselors?_=' + Date.now(), {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const allCounselors = await response.json();

        console.log('=== ОТЛАДКА ВОЖАТЫХ ===');
        console.log('Все вожатые:', allCounselors);

        // Фильтруем только свободных вожатых (squadId === null)
        const freeCounselors = allCounselors.filter(c => c.squadId === null);

        console.log('Свободные вожатые (squadId === null):', freeCounselors);

        const container = document.getElementById('counselorsCheckboxes');
        if (!container) return;

        if (freeCounselors.length === 0) {
            container.innerHTML = '<div class="empty">❌ Нет свободных вожатых. Сначала добавьте вожатых или освободите их из отрядов.</div>';
            return;
        }

        let html = '';
        for (let i = 0; i < freeCounselors.length; i++) {
            const c = freeCounselors[i];
            const number = i + 1;
            html += '<label class="counselor-checkbox" style="display: flex; align-items: center; padding: 10px; margin-bottom: 8px; background: white; border-radius: 8px; cursor: pointer; border: 1px solid #e0e0e0;">';
            html += '<input type="checkbox" value="' + c.id + '" style="margin-right: 12px; width: 18px; height: 18px; cursor: pointer;">';
            html += '<strong style="min-width: 80px;">' + number + '. ' + escapeHtml(c.fullName) + '</strong>';
            html += '<span style="margin-left: 10px;"> - ' + escapeHtml(c.position || 'Вожатый') + ' - ' + escapeHtml(c.phone || 'нет телефона') + '</span>';
            html += '<span style="margin-left: 10px; font-size: 12px; color: #4CAF50;">🟢 Свободен</span>';
            html += '</label>';
        }
        container.innerHTML = html;

        // Добавляем кнопку обновления
        html += `
            <div style="margin-top: 15px; text-align: center;">
                <button onclick="refreshCounselorsList()" class="btn-secondary" style="width: auto; padding: 8px 15px;">
                    🔄 Обновить список вожатых
                </button>
            </div>
        `;
        container.innerHTML = html;

    } catch (error) {
        console.error('Ошибка загрузки вожатых:', error);
        const container = document.getElementById('counselorsCheckboxes');
        if (container) container.innerHTML = '<div class="error">Ошибка загрузки вожатых: ' + error.message + '</div>';
    }
}

// Функция для обновления списка вожатых (вызывается по кнопке)
async function refreshCounselorsList() {
    console.log('Обновление списка вожатых...');
    await loadFreeCounselorsForModal();
}

// Загрузить всех вожатых для редактирования
async function loadCounselorsForEdit(assignedCounselors) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/counselors?_=' + Date.now(), {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const allCounselors = await response.json();

        const container = document.getElementById('counselorsCheckboxes');
        if (!container) return;

        const assignedIds = new Set();
        if (assignedCounselors && assignedCounselors.length > 0) {
            for (let i = 0; i < assignedCounselors.length; i++) {
                assignedIds.add(assignedCounselors[i].id);
            }
        }

        // Показываем свободных вожатых + уже назначенных
        const availableCounselors = allCounselors.filter(c =>
            c.squadId === null || assignedIds.has(c.id)
        );

        if (availableCounselors.length === 0) {
            container.innerHTML = '<div class="empty">Нет доступных вожатых</div>';
            return;
        }

        let html = '';
        for (let i = 0; i < availableCounselors.length; i++) {
            const c = availableCounselors[i];
            const number = i + 1;
            const isChecked = assignedIds.has(c.id) ? 'checked' : '';
            const isFree = c.squadId === null;
            const statusText = isFree ? '🟢 Свободен' : '🔴 В отряде';
            const statusColor = isFree ? '#4CAF50' : '#f44336';

            html += '<label class="counselor-checkbox">';
            html += '<input type="checkbox" value="' + c.id + '" ' + isChecked + '>';
            html += '<strong>' + number + '. ' + escapeHtml(c.fullName) + '</strong> - ' + escapeHtml(c.position) + ' - ' + escapeHtml(c.phone);
            html += '<span style="margin-left: 10px; font-size: 12px; color: ' + statusColor + ';">' + statusText + '</span>';
            html += '</label>';
        }
        container.innerHTML = html;
    } catch (error) {
        console.error('Ошибка загрузки вожатых:', error);
        const container = document.getElementById('counselorsCheckboxes');
        if (container) container.innerHTML = '<div class="error">Ошибка загрузки вожатых</div>';
    }
}

// Открыть модальное окно редактирования отряда
async function openEditSquadModal(squadId) {
    editingSquadId = squadId;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/squads/' + squadId, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) throw new Error('Ошибка загрузки');

        const squad = await response.json();

        const modal = document.getElementById('createSquadModal');
        const modalTitle = document.getElementById('createSquadModalTitle');
        const saveBtn = document.getElementById('saveSquadBtn');
        if (modalTitle) modalTitle.innerHTML = 'Редактирование отряда №' + squad.number;
        if (saveBtn) saveBtn.textContent = 'Сохранить изменения';

        const squadNumber = document.getElementById('squadNumber');
        const squadShiftNumber = document.getElementById('squadShiftNumber');
        const squadShiftPeriod = document.getElementById('squadShiftPeriod');
        const childrenCount = document.getElementById('squadChildrenCount');
        const roomsInput = document.getElementById('squadRooms');
        const floorInput = document.getElementById('squadFloor');
        const buildingInput = document.getElementById('squadBuilding');

        if (squadNumber) squadNumber.value = squad.number;
        if (squadShiftNumber) squadShiftNumber.value = squad.shiftNumber || '';
        if (squadShiftPeriod) squadShiftPeriod.value = squad.shiftPeriod || '';
        if (childrenCount) childrenCount.value = squad.childrenCount || 0;

        if (roomsInput) {
            if (squad.rooms && squad.rooms.length > 0) {
                roomsInput.value = squad.rooms.join(',');
            } else if (squad.room) {
                const roomNumber = parseInt(squad.room);
                if (!isNaN(roomNumber)) {
                    const rooms = [];
                    for (let i = 0; i < 4; i++) {
                        rooms.push(roomNumber + i);
                    }
                    roomsInput.value = rooms.join(',');
                } else {
                    roomsInput.value = squad.room;
                }
            } else {
                roomsInput.value = '';
            }
        }

        if (floorInput) floorInput.value = squad.floorNumber;
        if (buildingInput) buildingInput.value = squad.buildingName;

        await loadCounselorsForEdit(squad.counselors || []);

        if (modal) modal.style.display = 'flex';
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка загрузки данных отряда', 'error');
    }
}

// Сохранение отряда (создание или обновление)
async function saveSquad() {
    const squadNumber = document.getElementById('squadNumber')?.value;
    const squadShiftNumber = document.getElementById('squadShiftNumber')?.value;
    const squadShiftPeriod = document.getElementById('squadShiftPeriod')?.value;
    const childrenCount = document.getElementById('squadChildrenCount')?.value;
    const roomsString = document.getElementById('squadRooms')?.value;
    const buildingName = document.getElementById('squadBuilding')?.value;
    const floorNumber = parseInt(document.getElementById('squadFloor')?.value);

    if (!squadNumber || !childrenCount || !roomsString) {
        showNotification('Заполните все поля', 'error');
        return;
    }

    const checkboxes = document.querySelectorAll('#counselorsCheckboxes input:checked');
    const counselorIds = [];
    for (let i = 0; i < checkboxes.length; i++) {
        counselorIds.push(parseInt(checkboxes[i].value));
    }

    if (counselorIds.length === 0) {
        showNotification('Выберите хотя бы одного вожатого для отряда', 'error');
        return;
    }

    let rooms = roomsString.split(',').map(r => r.trim());
    const firstRoom = rooms[0];

    try {
        const token = localStorage.getItem('token');

        let url = '/api/squads';
        let method = 'POST';
        let body = {
            number: parseInt(squadNumber),
            buildingName: buildingName,
            floorNumber: floorNumber,
            room: firstRoom,
            childrenCount: parseInt(childrenCount),
            counselorIds: counselorIds,
            rooms: rooms,
            shiftNumber: squadShiftNumber || null,
            shiftPeriod: squadShiftPeriod || null
        };

        if (editingSquadId) {
            url = '/api/squads/' + editingSquadId;
            method = 'PUT';
        }

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(body)
        });

        if (response.ok) {
            showNotification(editingSquadId ? 'Отряд обновлен!' : 'Отряд ' + squadNumber + ' создан!', 'success');
            closeCreateSquadModal();
            await refreshCurrentFloor();
            await loadBuildings();
        } else {
            const error = await response.json();
            showNotification('Ошибка: ' + (error.message || 'Неизвестная ошибка'), 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка сохранения отряда', 'error');
    }
}

// Показать детали отряда
async function showSquadDetails(squadId) {
    currentSquadId = squadId;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/squads/' + squadId, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки');
        }

        const squad = await response.json();

        const modal = document.getElementById('squadDetailsModal');
        const modalTitle = document.getElementById('squadDetailsTitle');
        const content = document.getElementById('squadDetailsContent');

        if (modalTitle) {
            modalTitle.innerHTML = '📋 Отряд №' + squad.number;
        }

        let roomsList = '';
        if (squad.rooms && squad.rooms.length > 0) {
            roomsList = squad.rooms.join(', ');
        } else if (squad.room) {
            const firstRoom = parseInt(squad.room);
            if (!isNaN(firstRoom)) {
                const rooms = [];
                for (let i = 0; i < 4; i++) {
                    rooms.push(firstRoom + i);
                }
                roomsList = rooms.join(', ');
            } else {
                roomsList = squad.room;
            }
        } else {
            roomsList = 'Не указаны';
        }

        let counselorsHtml = '<div class="counselors-list-title">👥 Назначенные вожатые:</div>';
        counselorsHtml += '<div class="counselors-grid">';

        if (squad.counselors && squad.counselors.length > 0) {
            for (let i = 0; i < squad.counselors.length; i++) {
                const c = squad.counselors[i];
                const number = i + 1;
                counselorsHtml += `
                    <div class="counselor-info-card" onclick="showCounselorDetails(${c.id})">
                        <div class="counselor-avatar">👨‍🏫</div>
                        <div class="counselor-info">
                            <div class="counselor-name">${number}. ${escapeHtml(c.fullName)}</div>
                            <div class="counselor-position">${escapeHtml(c.position || 'Вожатый')}</div>
                            <div class="counselor-phone">📞 ${escapeHtml(c.phone || 'Не указан')}</div>
                        </div>
                        <div class="counselor-click-hint">👉</div>
                    </div>
                `;
            }
        } else {
            counselorsHtml += '<div class="empty-counselors">Нет назначенных вожатых</div>';
        }

        counselorsHtml += '</div>';

        content.innerHTML = `
            <div class="squad-detail-info">
                <div class="info-row">
                    <span class="info-label">📋 Номер отряда:</span>
                    <span class="info-value">${squad.number}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">🔢 Номер смены:</span>
                    <span class="info-value">${squad.shiftNumber || 'Не указана'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">📅 Период смены:</span>
                    <span class="info-value">${squad.shiftPeriod || 'Не указан'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">👶 Количество детей:</span>
                    <span class="info-value">${squad.childrenCount || 0}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">🏢 Корпус:</span>
                    <span class="info-value">${escapeHtml(squad.buildingName || currentBuilding)}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">📐 Этаж:</span>
                    <span class="info-value">${squad.floorNumber || currentFloorNumber}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">🚪 Комнаты:</span>
                    <span class="info-value">${roomsList}</span>
                </div>
            </div>
            ${counselorsHtml}
        `;

        modal.style.display = 'flex';
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка загрузки деталей отряда', 'error');
    }
}

// Показать детали вожатого
async function showCounselorDetails(counselorId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/counselors/' + counselorId, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки');
        }

        const counselor = await response.json();

        const modal = document.getElementById('counselorDetailsModal');
        const modalTitle = document.getElementById('counselorDetailsTitle');
        const content = document.getElementById('counselorDetailsContent');

        if (modalTitle) {
            modalTitle.innerHTML = '👤 Информация о вожатом';
        }

        content.innerHTML = `
            <div class="counselor-detail-info">
                <div class="counselor-header">
                    <div class="counselor-avatar-large">👨‍🏫</div>
                    <div class="counselor-name-large">${escapeHtml(counselor.fullName)}</div>
                </div>
                <div class="info-row">
                    <span class="info-label">💼 Должность:</span>
                    <span class="info-value">${escapeHtml(counselor.position || 'Вожатый')}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">📧 Email:</span>
                    <span class="info-value">${escapeHtml(counselor.email || 'Не указан')}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">📞 Телефон:</span>
                    <span class="info-value">${escapeHtml(counselor.phone || 'Не указан')}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">📋 Статус:</span>
                    <span class="info-value">${counselor.squadId === null ? '🟢 Свободен' : '🔵 В отряде'}</span>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка загрузки данных вожатого', 'error');
    }
}

// Функция для экранирования HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Закрыть модальное окно деталей отряда
function closeSquadDetailsModal() {
    const modal = document.getElementById('squadDetailsModal');
    if (modal) modal.style.display = 'none';
}

// Закрыть модальное окно деталей вожатого
function closeCounselorDetailsModal() {
    const modal = document.getElementById('counselorDetailsModal');
    if (modal) modal.style.display = 'none';
}

// Закрыть модальное окно создания/редактирования отряда
function closeCreateSquadModal() {
    const modal = document.getElementById('createSquadModal');
    if (modal) modal.style.display = 'none';
    editingSquadId = null;
}

// Назад к этажам
function backToFloors() {
    const modalTitle = document.getElementById('modalTitle');
    const floorsList = document.getElementById('floorsList');

    modalTitle.innerHTML = currentBuilding;

    let floorsHtml = '<div class="floors-container">';
    for (let i = 0; i < currentFloorsData.length; i++) {
        const floor = currentFloorsData[i];
        floorsHtml += '<div class="floor-card" onclick="selectFloor(' + floor.number + ')">';
        floorsHtml += '<div class="floor-number">' + floor.number + ' этаж</div>';
        floorsHtml += '<div class="floor-info">📋 ' + (floor.squads ? floor.squads.length : 0) + ' отрядов</div>';
        floorsHtml += '</div>';
    }
    floorsHtml += '</div>';
    floorsList.innerHTML = floorsHtml;
}

// Удаление отряда
async function deleteSquadConfirm(squadId) {
    if (confirm('Вы уверены, что хотите удалить отряд?')) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/squads/' + squadId, {
                method: 'DELETE',
                headers: { 'Authorization': 'Bearer ' + token }
            });

            if (response.ok) {
                showNotification('Отряд удален', 'success');
                await refreshCurrentFloor();
                await loadBuildings();
            } else {
                showNotification('Ошибка при удалении', 'error');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            showNotification('Ошибка удаления', 'error');
        }
    }
}

// Закрыть модальное окно этажей
function closeModal() {
    const modal = document.getElementById('floorModal');
    if (modal) modal.style.display = 'none';
}

// Функция для показа уведомлений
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

        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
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

// Показать имя пользователя
function showUserName() {
    const userStr = localStorage.getItem('user');
    const userNameSpan = document.getElementById('userName');
    if (userNameSpan && userStr) {
        try {
            const user = JSON.parse(userStr);
            userNameSpan.textContent = user.fullName;
        } catch (e) { }
    }
}

// Выход
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

// Инициализация
document.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    applySavedSettings();
    updateThemeIcon();
    showUserName();

    // Скрываем Отчеты для не-админов
    updateNavigationByRole();

    loadBuildings();
});


// Обновление навигации в зависимости от роли
function updateNavigationByRole() {
    const user = getCurrentUser();
    const navReports = document.querySelector('a[href="/reports.html"]');

    // Если не админ - скрываем Отчеты
    if (navReports && user?.role !== 'admin') {
        navReports.style.display = 'none';
    }
}
// В DOMContentLoaded после получения user добавьте:
//updateNavigationByRole(user);