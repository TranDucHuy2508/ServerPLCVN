const loginForm = document.getElementById('loginForm');
const loginStatus = document.getElementById('loginStatus');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const rememberLogin = document.getElementById('rememberLogin');
const btnForgotPassword = document.getElementById('btnForgotPassword');
const btnTogglePassword = document.getElementById('btnTogglePassword');
const toastContainer = document.getElementById('toastContainer');

const AUTH_TOKEN_KEY = 'installer_admin_token';
const AUTH_USER_KEY = 'installer_admin_user';
const AUTH_ERROR_KEY = 'installer_auth_error';
const AUTH_REMEMBER_USER_KEY = 'installer_admin_remember_username';

function pushToast(message, type = 'success') {
  if (!toastContainer) return;
  const safeType = ['success', 'error'].includes(type) ? type : 'success';
  const item = document.createElement('div');
  item.className = `toast ${safeType}`;
  item.textContent = message;
  toastContainer.appendChild(item);
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(6px)';
    setTimeout(() => item.remove(), 220);
  }, 3200);
}

function setStatus(text, isError = false, withToast = false) {
  loginStatus.textContent = text;
  loginStatus.classList.toggle('error', Boolean(isError));
  if (withToast) {
    pushToast(text, isError ? 'error' : 'success');
  }
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const rawText = await res.text();
    try {
      const parsed = JSON.parse(rawText);
      throw new Error(parsed.error || parsed.message || `HTTP ${res.status}`);
    } catch (_error) {
      throw new Error(rawText || `HTTP ${res.status}`);
    }
  }
  return res.json();
}

async function checkExistingSession() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return;

  try {
    const data = await fetchJson('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (String(data?.user?.role || '').toUpperCase() === 'ADMIN') {
      window.location.href = '/admin';
    }
  } catch (_error) {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

function loadRememberedUsername() {
  const remembered = localStorage.getItem(AUTH_REMEMBER_USER_KEY);
  if (!remembered) return;
  usernameInput.value = remembered;
  rememberLogin.checked = true;
}

btnTogglePassword.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  btnTogglePassword.textContent = isHidden ? '🙈' : '👁️';
});

btnForgotPassword.addEventListener('click', () => {
  setStatus('Vui lòng liên hệ quản trị viên để cấp lại mật khẩu.', false, true);
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  if (!username || !password) {
    setStatus('Vui lòng nhập tài khoản và mật khẩu.', true, true);
    return;
  }

  setStatus('Đang đăng nhập...');

  try {
    const data = await fetchJson('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (String(data?.user?.role || '').toUpperCase() !== 'ADMIN') {
      setStatus('Tài khoản không có quyền quản trị.', true, true);
      return;
    }

    if (rememberLogin.checked) {
      localStorage.setItem(AUTH_REMEMBER_USER_KEY, username);
    } else {
      localStorage.removeItem(AUTH_REMEMBER_USER_KEY);
    }

    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user || {}));
    localStorage.removeItem(AUTH_ERROR_KEY);
    setStatus('Đăng nhập thành công, đang chuyển trang...', false, true);
    setTimeout(() => {
      window.location.href = '/admin';
    }, 450);
  } catch (error) {
    setStatus(`Đăng nhập thất bại: ${error.message}`, true, true);
  }
});

const lastError = localStorage.getItem(AUTH_ERROR_KEY);
if (lastError) {
  setStatus(lastError, true, true);
  localStorage.removeItem(AUTH_ERROR_KEY);
}

loadRememberedUsername();
checkExistingSession();
