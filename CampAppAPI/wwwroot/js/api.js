// API запросы с авторизацией
async function apiRequest(url, options = {}) {
    const token = localStorage.getItem('token');

    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };

    const response = await fetch(`${API_URL}${url}`, {
        ...defaultOptions,
        ...options,
        headers: { ...defaultOptions.headers, ...options.headers }
    });

    if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/';
        throw new Error('Не авторизован');
    }

    return response;
}

// Получить список корпусов
async function getBuildings() {
    const response = await apiRequest('/api/buildings');
    return response.json();
}

// Получить список вожатых
async function getCounselors(status, search) {
    let url = '/api/counselors';
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    if (params.toString()) url += `?${params.toString()}`;

    const response = await apiRequest(url);
    return response.json();
}

// Получить свободных вожатых
async function getFreeCounselors() {
    const response = await apiRequest('/api/counselors/free');
    return response.json();
}

// Создать вожатого
async function createCounselor(data) {
    const response = await apiRequest('/api/counselors', {
        method: 'POST',
        body: JSON.stringify(data)
    });
    return response.json();
}

// Обновить вожатого
async function updateCounselor(id, data) {
    const response = await apiRequest(`/api/counselors/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
    return response.ok;
}

// Удалить вожатого
async function deleteCounselor(id) {
    const response = await apiRequest(`/api/counselors/${id}`, {
        method: 'DELETE'
    });
    return response.ok;
}

// Назначить вожатого в отряд
async function assignCounselor(id, squadId) {
    const response = await apiRequest(`/api/counselors/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ squadId })
    });
    return response.ok;
}

// Освободить вожатого
async function releaseCounselor(id) {
    const response = await apiRequest(`/api/counselors/${id}/release`, {
        method: 'POST',
        body: JSON.stringify({})
    });
    return response.ok;
}

// Получить список отрядов
async function getSquads(building) {
    let url = '/api/squads';
    if (building) url += `?building=${encodeURIComponent(building)}`;
    const response = await apiRequest(url);
    return response.json();
}

// Создать отряд
async function createSquad(data) {
    const response = await apiRequest('/api/squads', {
        method: 'POST',
        body: JSON.stringify(data)
    });
    return response.json();
}

// Обновить отряд
async function updateSquad(id, data) {
    const response = await apiRequest(`/api/squads/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
    return response.ok;
}

// Удалить отряд
async function deleteSquad(id) {
    const response = await apiRequest(`/api/squads/${id}`, {
        method: 'DELETE'
    });
    return response.ok;
}