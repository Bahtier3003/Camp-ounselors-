// Загрузка профиля (упрощенная, без информации об отряде)
async function loadProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        const response = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/';
            return;
        }

        if (!response.ok) {
            throw new Error('Ошибка загрузки профиля');
        }

        const user = await response.json();
        console.log('Получен пользователь:', user);

        // Заполняем форму профиля
        const loginInput = document.getElementById('profileLogin');
        const fullNameInput = document.getElementById('profileFullName');
        const positionInput = document.getElementById('profilePosition');
        const phoneInput = document.getElementById('profilePhone');

        if (loginInput) loginInput.value = user.login || '';
        if (fullNameInput) fullNameInput.value = user.fullName || '';
        if (positionInput) positionInput.value = user.position || 'Вожатый';
        if (phoneInput) phoneInput.value = user.phone || '';

        localStorage.setItem('user', JSON.stringify(user));

        const userNameSpan = document.getElementById('userName');
        if (userNameSpan) userNameSpan.textContent = user.fullName || user.login;

    } catch (error) {
        console.error('Ошибка:', error);
        showMessage('Ошибка загрузки профиля: ' + error.message, 'error');
    }
}

// Обновление профиля
async function updateProfile() {
    const fullNameInput = document.getElementById('profileFullName');
    const positionInput = document.getElementById('profilePosition');
    const phoneInput = document.getElementById('profilePhone');

    const fullName = fullNameInput?.value || '';
    const position = positionInput?.value || 'Вожатый';
    const phone = phoneInput?.value || '';

    if (!fullName) {
        showMessage('Заполните поле ФИО', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/auth/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                fullName: fullName,
                position: position,
                phone: phone
            })
        });

        if (response.ok) {
            const updatedUser = await response.json();
            localStorage.setItem('user', JSON.stringify(updatedUser));

            const userNameSpan = document.getElementById('userName');
            if (userNameSpan) userNameSpan.textContent = updatedUser.fullName;

            showMessage('Профиль успешно обновлен!', 'success');
        } else {
            const error = await response.json();
            showMessage(error.message || 'Ошибка обновления профиля', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showMessage('Ошибка обновления профиля: ' + error.message, 'error');
    }
}

// Смена пароля
async function changePassword() {
    const currentPasswordInput = document.getElementById('currentPassword');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    const currentPassword = currentPasswordInput?.value || '';
    const newPassword = newPasswordInput?.value || '';
    const confirmPassword = confirmPasswordInput?.value || '';

    if (!currentPassword || !newPassword || !confirmPassword) {
        showMessage('Заполните все поля для смены пароля', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage('Новый пароль и подтверждение не совпадают', 'error');
        return;
    }

    if (newPassword.length < 4) {
        showMessage('Новый пароль должен содержать минимум 4 символа', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/auth/password', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ currentPassword, newPassword })
        });

        if (response.ok) {
            showMessage('Пароль успешно изменен!', 'success');
            if (currentPasswordInput) currentPasswordInput.value = '';
            if (newPasswordInput) newPasswordInput.value = '';
            if (confirmPasswordInput) confirmPasswordInput.value = '';
        } else {
            const error = await response.json();
            showMessage(error.message || 'Ошибка смены пароля', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showMessage('Ошибка смены пароля: ' + error.message, 'error');
    }
}

function showMessage(text, type) {
    const messageDiv = document.getElementById('profileMessage');
    if (!messageDiv) return;

    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';

    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        info: '#2196F3'
    };
    messageDiv.style.backgroundColor = colors[type] || colors.info;
    messageDiv.style.color = 'white';
    messageDiv.style.padding = '12px';
    messageDiv.style.borderRadius = '8px';
    messageDiv.style.marginTop = '20px';

    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 3000);
}

function updateNavigationByRole(user) {
    const navBuildings = document.querySelector('a[href="/buildings.html"]');
    const navCounselors = document.querySelector('a[href="/counselors.html"]');

    if (navBuildings) navBuildings.style.display = 'inline-block';
    if (navCounselors) navCounselors.style.display = 'inline-block';
}

function updateThemeIcon() {
    const themeIcon = document.getElementById('themeIcon');
    if (themeIcon) {
        const theme = localStorage.getItem('theme') || 'light';
        themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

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

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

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

    updateNavigationByRole(user);
    loadProfile();
});