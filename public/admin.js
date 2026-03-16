const state = {
  stats: null,
  files: [],
  software: [],
  users: [],
  roles: [],
  folders: [],
  allFiles: [],
  fileSearchText: '',
  fileRecursive: true,
  selectedFolder: '',
  selectedSoftwareId: '',
  selectedUserId: 0,
  selectedDepartmentId: 0,
  selectedDepartmentUserId: 0,
  permissions: [],
  departmentPolicies: [],
  userDepartments: [],
  departments: [],
  downloadRequests: [],
  maintenanceWindows: [],
  permissionAudits: [],
  limitAlerts: [],
  workflowStatusFilter: 'PENDING',
  shareLinks: [],
  shareLinkSecrets: {},
  shareStatusFilter: 'active',
  currentUser: null,
  softwareMetrics: {},
  softwareSearchText: '',
  softwareCategoryFilter: 'all',
  customCategories: [],
  usersSearchText: '',
  usersStatusFilter: 'all',
  tokenSessions: [],
  tokenStatusFilter: 'active',
  tokenUsernameFilter: ''
};

const AUTH_TOKEN_KEY = 'installer_admin_token';
const AUTH_USER_KEY = 'installer_admin_user';
const AUTH_ERROR_KEY = 'installer_auth_error';
const SOFTWARE_CATEGORIES_KEY = 'installer_software_categories';
const REALTIME_STATS_INTERVAL_MS = 5000;
let realtimeStatsTimer = null;
let tokenCountdownTimer = null;
const avatarDragState = {
  active: false,
  startX: 0,
  startY: 0,
  startPosX: 50,
  startPosY: 50
};

const statusLine = document.getElementById('statusLine');
const toastContainer = document.getElementById('toastContainer');
const pageTitle = document.getElementById('pageTitle');
const topbarRight = document.querySelector('.topbar-right');
const btnRefresh = document.getElementById('btnRefresh');
const btnScan = document.getElementById('btnScan');
const btnToggleSidebar = document.getElementById('btnToggleSidebar');
const currentUserName = document.getElementById('currentUserName');
const currentUserRole = document.getElementById('currentUserRole');
const currentUserAvatar = document.getElementById('currentUserAvatar');
const btnChangePassword = document.getElementById('btnChangePassword');
const btnLogout = document.getElementById('btnLogout');
const tokenValueModal = document.getElementById('tokenValueModal');
const tokenValueTitle = document.getElementById('tokenValueTitle');
const tokenValueText = document.getElementById('tokenValueText');
const btnCopyTokenValue = document.getElementById('btnCopyTokenValue');
const btnCloseTokenValueModal = document.getElementById('btnCloseTokenValueModal');
const shareLinkModal = document.getElementById('shareLinkModal');
const btnCloseShareLinkModal = document.getElementById('btnCloseShareLinkModal');
const shareLinkValue = document.getElementById('shareLinkValue');
const shareQrImage = document.getElementById('shareQrImage');
const btnCopyShareLink = document.getElementById('btnCopyShareLink');
const btnOpenShareLink = document.getElementById('btnOpenShareLink');

const statsGrid = document.getElementById('statsGrid');
const softwareCardsWrap = document.getElementById('softwareCardsWrap');
const versionsBox = document.getElementById('versionsBox');
const usersTableWrap = document.getElementById('usersTableWrap');
const usersSummaryStrip = document.getElementById('usersSummaryStrip');
const permissionsBox = document.getElementById('permissionsBox');
const downloadRequestsBox = document.getElementById('downloadRequestsBox');
const limitAlertsBox = document.getElementById('limitAlertsBox');
const maintenanceBox = document.getElementById('maintenanceBox');
const departmentsBox = document.getElementById('departmentsBox');
const departmentPoliciesBox = document.getElementById('departmentPoliciesBox');
const userDepartmentsBox = document.getElementById('userDepartmentsBox');
const permissionAuditBox = document.getElementById('permissionAuditBox');
const filesSummaryStrip = document.getElementById('filesSummaryStrip');
const filesBox = document.getElementById('filesBox');
const filesSearchInput = document.getElementById('filesSearchInput');
const filesRecursiveToggle = document.getElementById('filesRecursiveToggle');
const foldersBox = document.getElementById('foldersBox');
const foldersQuickList = document.getElementById('foldersQuickList');
const uploadFolderSelect = document.getElementById('uploadFolderSelect');
const currentFolderLabel = document.getElementById('currentFolderLabel');

const softwareForm = document.getElementById('softwareForm');
const addSoftwareForm = document.getElementById('addSoftwareForm');
const btnOpenAddSoftware = document.getElementById('btnOpenAddSoftware');
const btnOpenCategoryModal = document.getElementById('btnOpenCategoryModal');
const btnCloseAddSoftware = document.getElementById('btnCloseAddSoftware');
const btnCloseSoftwareDetail = document.getElementById('btnCloseSoftwareDetail');
const btnDeleteSoftware = document.getElementById('btnDeleteSoftware');
const versionForm = document.getElementById('versionForm');
const softwareSearchInput = document.getElementById('softwareSearchInput');
const softwareToolbar = document.getElementById('softwareToolbar');
const softwareCategoryFilter = document.getElementById('softwareCategoryFilter');
const downloadHealth = document.getElementById('downloadHealth');
const dashboardMiniStats = document.getElementById('dashboardMiniStats');
const softwareDetailModal = document.getElementById('softwareDetailModal');
const softwareAddModal = document.getElementById('softwareAddModal');
const categoryModal = document.getElementById('categoryModal');
const categoryForm = document.getElementById('categoryForm');
const categoryNameInput = document.getElementById('categoryNameInput');
const categoryListBox = document.getElementById('categoryListBox');
const btnCloseCategoryModal = document.getElementById('btnCloseCategoryModal');
const changePasswordModal = document.getElementById('changePasswordModal');
const changePasswordForm = document.getElementById('changePasswordForm');
const btnCloseChangePassword = document.getElementById('btnCloseChangePassword');

const userForm = document.getElementById('userForm');
const btnNewUser = document.getElementById('btnNewUser');
const btnDeleteUser = document.getElementById('btnDeleteUser');
const usersSearchInput = document.getElementById('usersSearchInput');
const usersStatusFilter = document.getElementById('usersStatusFilter');
const userAvatarPreview = document.getElementById('userAvatarPreview');
const userAvatarUrlInput = document.getElementById('userAvatarUrl');
const userAvatarFileInput = document.getElementById('userAvatarFile');
const userAvatarPosXInput = document.getElementById('userAvatarPosX');
const userAvatarPosYInput = document.getElementById('userAvatarPosY');
const userAvatarZoomInput = document.getElementById('userAvatarZoom');
const btnResetAvatarPosition = document.getElementById('btnResetAvatarPosition');
const btnAvatarZoomOut = document.getElementById('btnAvatarZoomOut');
const btnAvatarZoomIn = document.getElementById('btnAvatarZoomIn');
const btnSavePermissions = document.getElementById('btnSavePermissions');
const workflowStatusFilter = document.getElementById('workflowStatusFilter');
const btnReloadWorkflow = document.getElementById('btnReloadWorkflow');
const shareLinkForm = document.getElementById('shareLinkForm');
const shareStatusFilter = document.getElementById('shareStatusFilter');
const btnReloadShareLinks = document.getElementById('btnReloadShareLinks');
const shareSoftwareId = document.getElementById('shareSoftwareId');
const shareLinksBox = document.getElementById('shareLinksBox');
const maintenanceForm = document.getElementById('maintenanceForm');
const departmentForm = document.getElementById('departmentForm');
const btnSaveDepartmentPolicies = document.getElementById('btnSaveDepartmentPolicies');
const userDepartmentUserSelect = document.getElementById('userDepartmentUserSelect');
const btnSaveUserDepartments = document.getElementById('btnSaveUserDepartments');
const btnReloadAudit = document.getElementById('btnReloadAudit');
const tokenSessionsBox = document.getElementById('tokenSessionsBox');
const tokenStatusFilter = document.getElementById('tokenStatusFilter');
const tokenUsernameFilter = document.getElementById('tokenUsernameFilter');
const btnReloadTokens = document.getElementById('btnReloadTokens');
const softwareSubtabButtons = Array.from(document.querySelectorAll('[data-software-subtab]'));

const uploadForm = document.getElementById('uploadForm');
const uploadMsg = document.getElementById('uploadMsg');
const uploadProgressWrap = document.getElementById('uploadProgressWrap');
const uploadProgressBar = document.getElementById('uploadProgressBar');
const uploadProgressText = document.getElementById('uploadProgressText');
const folderForm = document.getElementById('folderForm');
const folderPathInput = document.getElementById('folderPathInput');
const addSwUploadProgressWrap = document.getElementById('addSwUploadProgressWrap');
const addSwUploadProgressBar = document.getElementById('addSwUploadProgressBar');
const addSwUploadProgressText = document.getElementById('addSwUploadProgressText');

function pushToast(message, type = 'success', title = '') {
  if (!toastContainer) return;
  const safeType = ['success', 'error', 'warning'].includes(type) ? type : 'success';
  const item = document.createElement('div');
  item.className = `toast ${safeType}`;
  item.innerHTML = `
    <div class="toast-title">${escapeHtml(title || (safeType === 'error' ? 'Lỗi hệ thống' : safeType === 'warning' ? 'Cảnh báo' : 'Thành công'))}</div>
    <div class="toast-message">${escapeHtml(message)}</div>
  `;
  toastContainer.appendChild(item);
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(6px)';
    setTimeout(() => item.remove(), 200);
  }, 3600);
}

function setStatus(text, isError = false, toastMode = 'auto') {
  statusLine.textContent = text;
  statusLine.style.color = isError ? '#a03232' : '';

  const normalized = String(text || '').trim().toLowerCase();
  const isProgressLike = normalized.startsWith('đang ') || normalized.startsWith('dang ')
    || normalized.includes('loading')
    || normalized === 'sẵn sàng'
    || normalized === 'san sang';
  const shouldToastAuto = !isProgressLike;

  if (toastMode === true || (toastMode === 'auto' && shouldToastAuto)) {
    pushToast(text, isError ? 'error' : 'success');
  }
}

function redirectToLogin(message = '') {
  try {
    if (message) {
      localStorage.setItem(AUTH_ERROR_KEY, message);
    }
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  } catch (_error) {
    // ignore storage errors
  }
  window.location.href = '/login';
}

function renderCurrentUser() {
  if (!state.currentUser) {
    currentUserName.textContent = 'Chưa đăng nhập';
    currentUserRole.textContent = '-';
    currentUserAvatar.textContent = 'AD';
    return;
  }
  const fullName = state.currentUser.fullName ? ` (${state.currentUser.fullName})` : '';
  currentUserName.textContent = `${state.currentUser.username || 'admin'}${fullName}`;
  currentUserRole.textContent = state.currentUser.roleName || state.currentUser.role || 'ADMIN';
  const avatarUrl = resolveUserAvatarUrl(state.currentUser.avatarUrl || state.currentUser.AvatarUrl || '');
  if (avatarUrl) {
    const objectPosition = getAvatarPositionStyle(state.currentUser);
    currentUserAvatar.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="avatar" style="object-position:${escapeHtml(objectPosition)};" />`;
    return;
  }
  currentUserAvatar.textContent = buildUserInitials(state.currentUser);
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', Boolean(collapsed));
  try {
    localStorage.setItem('installer_sidebar_collapsed', collapsed ? '1' : '0');
  } catch (_error) {
    // ignore storage errors
  }
}

function initSidebarState() {
  let collapsed = false;
  try {
    collapsed = localStorage.getItem('installer_sidebar_collapsed') === '1';
  } catch (_error) {
    collapsed = false;
  }
  setSidebarCollapsed(collapsed);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveIconUrl(iconPath) {
  const raw = String(iconPath || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return raw;
  if (raw.startsWith('admin-assets/')) return `/${raw}`;
  if (raw.startsWith('avatars/')) return `/admin-assets/${raw}`;
  if (raw.startsWith('assets/')) {
    return `/shared-assets/${raw.slice('assets/'.length)}`;
  }
  return `/shared-assets/${raw.replace(/^\/+/, '')}`;
}

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCategoryFolderName(categoryName) {
  return slugify(String(categoryName || '').trim()) || 'khac';
}

function toSoftwareFolderName(softwareName, softwareId = '') {
  return slugify(String(softwareName || '').trim()) || slugify(softwareId) || 'software';
}

function buildSoftwareFolderPath(categoryName, softwareName, softwareId = '') {
  return `${toCategoryFolderName(categoryName)}/${toSoftwareFolderName(softwareName, softwareId)}`;
}

async function fetchJson(url, options) {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  const headers = { ...(options?.headers || {}) };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...(options || {}), headers });
  if (res.status === 401) {
    redirectToLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    throw new Error('Unauthorized');
  }
  if (res.status === 403 && url.startsWith('/api/admin')) {
    redirectToLogin('Tài khoản không có quyền quản trị.');
    throw new Error('Forbidden');
  }
  if (!res.ok) {
    const text = await res.text();
    try {
      const parsed = JSON.parse(text);
      throw new Error(parsed.error || parsed.message || `HTTP ${res.status}`);
    } catch (_error) {
      throw new Error(text || `HTTP ${res.status}`);
    }
  }
  return res.json();
}

function uploadFormDataWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);

    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100)));
      if (typeof onProgress === 'function') onProgress(percent);
    };

    xhr.onerror = () => reject(new Error('Network Error'));
    xhr.onabort = () => reject(new Error('Request aborted'));

    xhr.onload = () => {
      const status = xhr.status || 0;
      const bodyText = String(xhr.responseText || '');
      let parsed = null;
      try {
        parsed = bodyText ? JSON.parse(bodyText) : null;
      } catch (_error) {
        parsed = null;
      }

      if (status === 401) {
        redirectToLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        reject(new Error('Unauthorized'));
        return;
      }

      if (status === 403 && url.startsWith('/api/admin')) {
        redirectToLogin('Tài khoản không có quyền quản trị.');
        reject(new Error('Forbidden'));
        return;
      }

      if (status < 200 || status >= 300) {
        reject(new Error(parsed?.error || parsed?.message || bodyText || `HTTP ${status}`));
        return;
      }

      resolve(parsed || {});
    };

    xhr.send(formData);
  });
}

async function toStableUploadFile(file) {
  if (!file) {
    throw new Error('Không tìm thấy file để upload.');
  }
  try {
    const buffer = await file.arrayBuffer();
    return new File(
      [buffer],
      file.name,
      {
        type: file.type || 'application/octet-stream',
        lastModified: file.lastModified || Date.now()
      }
    );
  } catch (_error) {
    throw new Error('Không thể đọc file đã chọn. Vui lòng chọn lại file và không chỉnh sửa/di chuyển file trong lúc upload.');
  }
}

function normalizeUploadErrorMessage(error, fallbackPrefix) {
  const raw = String(error?.message || '').trim();
  const low = raw.toLowerCase();
  if (low.includes('failed to fetch') || low.includes('request aborted') || low.includes('networkerror')) {
    return `${fallbackPrefix}: Upload bị gián đoạn (file thay đổi hoặc bị khóa khi đang tải lên). Vui lòng chọn lại file và thử lại.`;
  }
  return `${fallbackPrefix}: ${raw || 'Unknown error'}`;
}

async function uploadIconFile(file) {
  const stableFile = await toStableUploadFile(file);
  const formData = new FormData();
  formData.append('icon', stableFile, stableFile.name);
  const result = await fetchJson('/api/admin/software/icon-upload', {
    method: 'POST',
    body: formData
  });
  if (!result?.icon) {
    throw new Error('Upload icon không trả về đường dẫn.');
  }
  return String(result.icon);
}

async function uploadUserAvatarFile(file) {
  const stableFile = await toStableUploadFile(file);
  const formData = new FormData();
  formData.append('avatar', stableFile, stableFile.name);
  const result = await fetchJson('/api/admin/users/avatar-upload', {
    method: 'POST',
    body: formData
  });
  if (!result?.avatar) {
    throw new Error('Upload avatar không trả về đường dẫn.');
  }
  return String(result.avatar);
}

function renderIconPreview(previewId, iconValue) {
  const previewEl = document.getElementById(previewId);
  if (!previewEl) return;
  const value = String(iconValue || '').trim();
  if (!value) {
    previewEl.removeAttribute('src');
    previewEl.style.opacity = '0.45';
    previewEl.style.setProperty('--avatar-preview-scale', '1.35');
    return;
  }
  previewEl.src = resolveIconUrl(value);
  previewEl.style.opacity = '1';
}

function applyUserAvatarFrame() {
  if (!userAvatarPreview) return;
  const x = clampPercent(userAvatarPosXInput?.value, 50);
  const y = clampPercent(userAvatarPosYInput?.value, 50);
  const zoom = clampZoom(userAvatarZoomInput?.value, 1.35);
  const frame = userAvatarPreview.parentElement?.getBoundingClientRect();
  const frameW = Number(frame?.width || 96);
  const frameH = Number(frame?.height || 96);
  const maxOffsetX = Math.max(18, ((zoom - 1) * frameW) / 2);
  const maxOffsetY = Math.max(18, ((zoom - 1) * frameH) / 2);
  const offsetX = ((x - 50) / 50) * maxOffsetX;
  const offsetY = ((y - 50) / 50) * maxOffsetY;
  userAvatarPreview.style.setProperty('--avatar-offset-x', `${offsetX.toFixed(2)}px`);
  userAvatarPreview.style.setProperty('--avatar-offset-y', `${offsetY.toFixed(2)}px`);
  userAvatarPreview.style.setProperty('--avatar-preview-scale', String(zoom));
}

function updateAvatarPreviewScale() {
  if (!userAvatarPreview) return;
  const w = Number(userAvatarPreview.naturalWidth || 0);
  const h = Number(userAvatarPreview.naturalHeight || 0);
  if (!w || !h) {
    setUserAvatarZoom(1.35);
    return;
  }
  const ratio = w / h;
  let scale = 1.35;
  if (ratio > 1.25) scale = 1.18;
  else if (ratio < 0.85) scale = 1.55;
  setUserAvatarZoom(scale);
}

function setUserAvatarPosition(x, y) {
  const px = clampPercent(x, 50);
  const py = clampPercent(y, 50);
  if (userAvatarPosXInput) userAvatarPosXInput.value = String(px);
  if (userAvatarPosYInput) userAvatarPosYInput.value = String(py);
  applyUserAvatarFrame();
}

function clampZoom(value, fallback = 1.35) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0.6, Math.min(2.4, Number(n.toFixed(2))));
}

function setUserAvatarZoom(zoom) {
  if (!userAvatarZoomInput) return;
  userAvatarZoomInput.value = String(clampZoom(zoom, 1.35));
  applyUserAvatarFrame();
}

function startAvatarDrag(event) {
  if (!userAvatarPreview?.src) return;
  if (event.type === 'mousedown' && event.button !== 0) return;
  if (typeof event.preventDefault === 'function') event.preventDefault();
  const point = event.touches?.[0] || event;
  avatarDragState.active = true;
  avatarDragState.startX = Number(point.clientX || 0);
  avatarDragState.startY = Number(point.clientY || 0);
  avatarDragState.startPosX = clampPercent(userAvatarPosXInput?.value, 50);
  avatarDragState.startPosY = clampPercent(userAvatarPosYInput?.value, 50);
  userAvatarPreview.classList.add('dragging');
}

function moveAvatarDrag(event) {
  if (!avatarDragState.active || !userAvatarPreview) return;
  if (typeof event.preventDefault === 'function') event.preventDefault();
  const point = event.touches?.[0] || event;
  const dx = Number(point.clientX || 0) - avatarDragState.startX;
  const dy = Number(point.clientY || 0) - avatarDragState.startY;
  const frame = userAvatarPreview.parentElement?.getBoundingClientRect();
  const zoom = clampZoom(userAvatarZoomInput?.value, 1.35);
  const maxOffsetX = Math.max(18, ((zoom - 1) * Number(frame?.width || 96)) / 2);
  const maxOffsetY = Math.max(18, ((zoom - 1) * Number(frame?.height || 96)) / 2);
  const xDeltaPercent = maxOffsetX ? (dx / maxOffsetX) * 50 : 0;
  const yDeltaPercent = maxOffsetY ? (dy / maxOffsetY) * 50 : 0;
  setUserAvatarPosition(avatarDragState.startPosX + xDeltaPercent, avatarDragState.startPosY + yDeltaPercent);
}

function endAvatarDrag() {
  if (!avatarDragState.active) return;
  avatarDragState.active = false;
  userAvatarPreview?.classList.remove('dragging');
}

function resolveUserAvatarUrl(avatarPath) {
  const raw = String(avatarPath || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return raw;
  if (raw.startsWith('admin-assets/')) return `/${raw}`;
  if (raw.startsWith('avatars/')) return `/admin-assets/${raw}`;
  return `/admin-assets/${raw.replace(/^\/+/, '')}`;
}

function buildUserInitials(user) {
  const source = String(user?.FullName || user?.fullName || user?.Username || user?.username || 'U').trim();
  const initials = source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x.charAt(0).toUpperCase())
    .join('');
  return initials || 'U';
}

function clampPercent(value, fallback = 50) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function getAvatarPositionStyle(user) {
  const x = clampPercent(user?.AvatarPosX ?? user?.avatarPosX, 50);
  const y = clampPercent(user?.AvatarPosY ?? user?.avatarPosY, 50);
  return `${x}% ${y}%`;
}

function renderAvatarHtml(user, className = 'user-avatar-mini') {
  const avatarValue = user?.AvatarUrl || user?.avatarUrl || '';
  const avatarUrl = resolveUserAvatarUrl(avatarValue);
  if (avatarUrl) {
    const objectPosition = getAvatarPositionStyle(user);
    return `<span class="${className}"><img src="${escapeHtml(avatarUrl)}" alt="avatar" style="object-position:${escapeHtml(objectPosition)};" /></span>`;
  }
  return `<span class="${className}">${escapeHtml(buildUserInitials(user))}</span>`;
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc file icon.'));
    reader.readAsDataURL(file);
  });
}

async function ensureAuthenticatedAdmin() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) {
    redirectToLogin('Bạn cần đăng nhập để vào trang quản trị.');
    return false;
  }

  const cached = localStorage.getItem(AUTH_USER_KEY);
  if (cached) {
    try {
      state.currentUser = JSON.parse(cached);
    } catch (_error) {
      state.currentUser = null;
    }
  }

  try {
    const data = await fetchJson('/api/auth/me');
    const role = String(data?.user?.role || '').toUpperCase();
    if (role !== 'ADMIN') {
      redirectToLogin('Tài khoản không có quyền quản trị.');
      return false;
    }
    state.currentUser = {
      ...(state.currentUser || {}),
      ...(data.user || {})
    };
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(state.currentUser));
    renderCurrentUser();
    return true;
  } catch (error) {
    if (String(error.message || '') !== 'Unauthorized') {
      redirectToLogin('Không thể xác thực tài khoản quản trị.');
    }
    return false;
  }
}

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}

function formatSecondsToClock(totalSeconds) {
  const sec = Math.max(0, Number(totalSeconds || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function openTokenValueModal(title, value) {
  if (!tokenValueModal) return;
  tokenValueTitle.textContent = title || 'Giá trị token';
  tokenValueText.value = String(value || '');
  tokenValueModal.classList.remove('hidden');
}

function closeTokenValueModal() {
  if (!tokenValueModal) return;
  tokenValueModal.classList.add('hidden');
}

function formatSize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let current = n;
  let i = 0;
  while (current >= 1024 && i < units.length - 1) {
    current /= 1024;
    i += 1;
  }
  return `${current.toFixed(1)} ${units[i]}`;
}

function sumBytes(files) {
  return (files || []).reduce((acc, f) => acc + Number(f.size_bytes || 0), 0);
}

function renderEmptyState(title, description = '') {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">🧭</div>
      <div class="empty-state-title">${escapeHtml(title)}</div>
      ${description ? `<div class="empty-state-desc">${escapeHtml(description)}</div>` : ''}
    </div>
  `;
}

function skeletonCard(label = 'Đang tải...') {
  return `
    <div class="skeleton-card">
      <div class="skeleton skeleton-line w-40"></div>
      <div class="skeleton skeleton-line w-70"></div>
      <div class="skeleton skeleton-line w-30"></div>
      <div class="skeleton-label">${escapeHtml(label)}</div>
    </div>
  `;
}

function showUiSkeleton() {
  statsGrid.innerHTML = [1, 2, 3, 4, 5, 6].map(() => skeletonCard()).join('');
  softwareCardsWrap.innerHTML = `
    <div class="skeleton-grid">
      ${[1, 2, 3, 4].map(() => skeletonCard('Đang tải danh sách phần mềm')).join('')}
    </div>
  `;
  usersTableWrap.innerHTML = renderEmptyState('Đang tải người dùng...', 'Vui lòng chờ trong giây lát.');
  filesBox.innerHTML = renderEmptyState('Đang tải danh sách file...', 'Đang đồng bộ dữ liệu từ thư mục installers.');
}

function openTab(tabName) {
  document.querySelectorAll('.menu-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.id === `tab-${tabName}`);
  });

  const map = {
    dashboard: 'Tổng quan',
    software: 'Phần mềm & phiên bản',
    users: 'Người dùng & quyền tải',
    workflow: 'Workflow duyệt tải',
    maintenance: 'Lịch bảo trì',
    departments: 'Phòng ban & chính sách',
    audit: 'Nhật ký audit',
    files: 'Kho bộ cài'
  };

  pageTitle.textContent = map[tabName] || 'Admin';
  if (tabName === 'software') {
    const hasActiveSubtab = document.querySelector('.software-subtab-panel.active');
    if (!hasActiveSubtab) {
      openSoftwareSubtab('list');
    }
  }
  const inSoftwareTab = tabName === 'software';
  const inSoftwareListSubtab = inSoftwareTab && document.getElementById('software-subtab-list')?.classList.contains('active');
  btnOpenAddSoftware.classList.toggle('is-hidden', !inSoftwareListSubtab);
  btnOpenCategoryModal.classList.toggle('is-hidden', !inSoftwareListSubtab);
  softwareToolbar.classList.toggle('is-hidden', !inSoftwareListSubtab);
  if (topbarRight) {
    topbarRight.classList.toggle('software-mode', inSoftwareTab);
  }
}

function openSoftwareSubtab(subtabName) {
  const target = subtabName === 'storage' ? 'storage' : 'list';
  softwareSubtabButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.softwareSubtab === target);
  });
  const listPanel = document.getElementById('software-subtab-list');
  const storagePanel = document.getElementById('software-subtab-storage');
  listPanel?.classList.toggle('active', target === 'list');
  storagePanel?.classList.toggle('active', target === 'storage');

  if (pageTitle?.textContent === 'Phần mềm & phiên bản') {
    btnOpenAddSoftware.classList.toggle('is-hidden', target !== 'list');
    btnOpenCategoryModal.classList.toggle('is-hidden', target !== 'list');
    softwareToolbar.classList.toggle('is-hidden', target !== 'list');
  }
}

function renderStats() {
  const s = state.stats || {};
  const cards = [
    { icon: '💿', label: 'Tổng phần mềm', value: s.software_total || 0 },
    { icon: '🗂️', label: 'File bộ cài', value: s.installer_files_total || 0 },
    { icon: '🟢', label: 'User online realtime', value: `${s.users_active || 0}/${s.users_enabled || s.users_total || 0}` },
    { icon: '🖥️', label: 'Client online', value: s.clients_online || 0 },
    { icon: '✅', label: 'Tải thành công', value: s.downloads_allowed_today || 0 },
    { icon: '⛔', label: 'Tải bị chặn', value: s.downloads_denied_today || 0 },
    { icon: '🧾', label: 'Tổng sự kiện tải', value: s.download_events_total || 0 },
    { icon: '⏳', label: 'Yêu cầu chờ duyệt', value: s.download_requests_pending || 0 },
    { icon: '🚨', label: 'Cảnh báo giới hạn', value: s.limit_alerts_total || 0 },
    { icon: '🕒', label: 'Lịch bảo trì active', value: s.maintenance_windows_active || 0 }
  ];

  statsGrid.innerHTML = cards
    .map((c) => `
      <div class="stat-card">
        <div class="stat-head">
          <span class="stat-icon">${escapeHtml(c.icon)}</span>
          <span class="stat-label">${escapeHtml(c.label)}</span>
        </div>
        <div class="stat-value">${escapeHtml(c.value)}</div>
      </div>
    `)
    .join('');

  const allowed = Number(s.downloads_allowed_today || 0);
  const denied = Number(s.downloads_denied_today || 0);
  const totalToday = allowed + denied;
  const successRate = totalToday > 0 ? Math.round((allowed / totalToday) * 100) : 100;

  downloadHealth.innerHTML = `
    <div class="health-row">
      <span>Tỉ lệ tải thành công</span>
      <b>${successRate}%</b>
    </div>
    <div class="health-bar">
      <div class="health-bar-fill" style="width:${Math.max(0, Math.min(100, successRate))}%"></div>
    </div>
    <div class="health-grid">
      <div class="health-item">
        <span class="health-k">Thành công</span>
        <span class="health-v">${allowed}</span>
      </div>
      <div class="health-item">
        <span class="health-k">Bị chặn</span>
        <span class="health-v">${denied}</span>
      </div>
      <div class="health-item">
        <span class="health-k">Tổng hôm nay</span>
        <span class="health-v">${totalToday}</span>
      </div>
    </div>
  `;

  dashboardMiniStats.innerHTML = `
    <div class="mini-stat">
      <div class="mini-stat-label">Kho bộ cài</div>
      <div class="mini-stat-value">${escapeHtml(s.installer_files_total || 0)} file</div>
    </div>
    <div class="mini-stat">
      <div class="mini-stat-label">Người dùng online</div>
      <div class="mini-stat-value">${escapeHtml(s.users_active || 0)} user</div>
    </div>
    <div class="mini-stat">
      <div class="mini-stat-label">Lượt tải hôm nay</div>
      <div class="mini-stat-value">${escapeHtml(totalToday)}</div>
    </div>
  `;
}

function renderFiles() {
  currentFolderLabel.textContent = state.selectedFolder || '(root)';
  const keyword = String(state.fileSearchText || '').toLowerCase().trim();
  const filtered = state.files.filter((f) => {
    if (!keyword) return true;
    return [f.name, f.relative_path].some((v) => String(v || '').toLowerCase().includes(keyword));
  });

  if (!filtered.length) {
    filesBox.innerHTML = renderEmptyState('Không có file trong thư mục', 'Thử đổi thư mục hoặc tắt bộ lọc tìm kiếm.');
    return;
  }

  const rows = filtered
    .map((f) => `
      <tr>
        <td>${escapeHtml(f.relative_path || f.name)}</td>
        <td>${escapeHtml((f.name || '').split('.').pop() || '-')}</td>
        <td>${formatSize(f.size_bytes)}</td>
        <td>${formatDateTime(f.modified_at)}</td>
        <td>
          <button class="action" data-copy-path="${escapeHtml(f.relative_path || f.name)}">Copy path</button>
        </td>
      </tr>
    `)
    .join('');

  filesBox.innerHTML = `
    <table class="table">
      <thead><tr><th>File</th><th>Loại</th><th>Dung lượng</th><th>Cập nhật</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  filesBox.querySelectorAll('button[data-copy-path]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copyPath || '';
      try {
        await navigator.clipboard.writeText(value);
        setStatus(`Đã copy đường dẫn: ${value}`, false, true);
      } catch (_error) {
        setStatus('Không thể copy đường dẫn.', true);
      }
    });
  });
}

function renderFilesSummary() {
  const totalFiles = state.allFiles.length;
  const currentFiles = state.files.length;
  const totalSize = sumBytes(state.allFiles);
  const currentSize = sumBytes(state.files);
  filesSummaryStrip.innerHTML = `
    <div class="users-summary-card">
      <span class="users-summary-k">Tổng file toàn kho</span>
      <span class="users-summary-v">${totalFiles}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">Dung lượng toàn kho</span>
      <span class="users-summary-v">${formatSize(totalSize)}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">File vùng đang xem</span>
      <span class="users-summary-v">${currentFiles}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">Dung lượng vùng đang xem</span>
      <span class="users-summary-v">${formatSize(currentSize)}</span>
    </div>
    <div class="users-summary-card users-summary-selected">
      <span class="users-summary-k">Thư mục hiện tại</span>
      <span class="users-summary-v">${escapeHtml(state.selectedFolder || '(root)')}</span>
    </div>
  `;
}

function renderFolders() {
  const folders = [...state.folders].sort((a, b) => String(a.path).localeCompare(String(b.path)));

  if (!folders.length) {
    foldersBox.innerHTML = renderEmptyState('Chưa có thư mục', 'Bạn có thể tạo thư mục mới ở form phía trên.');
    uploadFolderSelect.innerHTML = '<option value="">(root)</option>';
    return;
  }

  uploadFolderSelect.innerHTML = folders
    .map((f) => `<option value="${escapeHtml(f.path)}">${escapeHtml(f.path || '(root)')}</option>`)
    .join('');
  uploadFolderSelect.value = state.selectedFolder || '';

  if (foldersQuickList) {
    foldersQuickList.innerHTML = folders
      .slice(0, 20)
      .map((f) => {
        const value = f.path || '';
        const isCurrent = String(value) === String(state.selectedFolder || '');
        return `<button class="folder-chip ${isCurrent ? 'active' : ''}" data-open-folder="${escapeHtml(value)}">${escapeHtml(value || '(root)')}</button>`;
      })
      .join('');

    foldersQuickList.querySelectorAll('button[data-open-folder]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.selectedFolder = btn.dataset.openFolder || '';
        await loadFilesByFolder();
        renderFolders();
        renderFiles();
        renderFilesSummary();
      });
    });
  }

  const rows = folders
    .map((f) => {
      const isCurrent = String(f.path || '') === String(state.selectedFolder || '');
      return `
        <tr>
          <td>${escapeHtml(f.path || '(root)')}</td>
          <td>${Number(f.file_count || 0)}</td>
          <td>${formatSize(f.total_size_bytes || 0)}</td>
          <td>
            <button class="action" data-open-folder="${escapeHtml(f.path || '')}">Mở</button>
            ${f.path ? `<button class="action action-danger" data-delete-folder="${escapeHtml(f.path)}">Xóa</button>` : ''}
            ${isCurrent ? '<span class="badge">Đang xem</span>' : ''}
          </td>
        </tr>
      `;
    })
    .join('');

  foldersBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Thư mục</th><th>Số file</th><th>Tổng dung lượng</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  foldersBox.querySelectorAll('button[data-open-folder]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.selectedFolder = btn.dataset.openFolder || '';
      await loadFilesByFolder();
      renderFolders();
      renderFiles();
      renderFilesSummary();
    });
  });

  foldersBox.querySelectorAll('button[data-delete-folder]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const folderPath = btn.dataset.deleteFolder;
      if (!confirm(`Xóa thư mục rỗng '${folderPath}'?`)) return;
      try {
        await fetchJson(`/api/folders?path=${encodeURIComponent(folderPath)}`, { method: 'DELETE' });
        if (state.selectedFolder === folderPath) {
          state.selectedFolder = '';
        }
        await loadFolderData();
        await loadFilesByFolder();
        renderFolders();
        renderFiles();
        renderFilesSummary();
        setStatus(`Đã xóa thư mục ${folderPath}.`, false, true);
      } catch (error) {
        setStatus(`Xóa thư mục thất bại: ${error.message}`, true);
      }
    });
  });
}

function estimateSizeMb(software) {
  if (Number(software.estimated_size_mb || 0) > 0) {
    return Number(software.estimated_size_mb);
  }

  const fileName = String(software.file_name || '').trim();
  if (!fileName) return 0;
  const normalized = fileName.replace(/\\/g, '/');
  const file = (state.allFiles || []).find((f) => String(f.relative_path || '').replace(/\\/g, '/') === normalized)
    || (state.allFiles || []).find((f) => String(f.name || '').toLowerCase() === String(pathBasename(normalized)).toLowerCase());
  if (!file) return 0;
  return Number((Number(file.size_bytes || 0) / 1024 / 1024).toFixed(1));
}

function pathBasename(input) {
  const raw = String(input || '').replace(/\\/g, '/');
  const parts = raw.split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : raw;
}

function calcTotalSizeMbFromFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return 0;
  const totalBytes = files.reduce((acc, file) => acc + Number(file?.size || 0), 0);
  return Number((totalBytes / 1024 / 1024).toFixed(1));
}

function normalizeCategory(value, softwareId = '') {
  const raw = String(value || '').trim();
  if (!raw) return 'Chưa phân loại';

  const byIdFallback = {
    'google-chrome': 'Trình duyệt',
    '7zip': 'Tiện ích',
    'nodejs': 'Phát triển',
    'vscode': 'Phát triển',
    'git': 'Phát triển',
    'teamviewer': 'Điều khiển từ xa',
    'anydesk': 'Điều khiển từ xa',
    'notepad-plus-plus': 'Tiện ích',
    'mysql': 'Cơ sở dữ liệu',
    'mssql': 'Cơ sở dữ liệu',
    'gx-works': 'Tự động hóa',
    'microsoft-office': 'Văn phòng',
    'easybuilder-pro': 'Tự động hóa',
    'tia-portal': 'Phần mềm tự động hóa'
  };

  const normalizedMap = {
    'trinh duyet': 'Trình duyệt',
    'trình duyệt': 'Trình duyệt',
    'tien ich': 'Tiện ích',
    'tiện ích': 'Tiện ích',
    'phat trien': 'Phát triển',
    'phát triển': 'Phát triển',
    'dieu khien tu xa': 'Điều khiển từ xa',
    'điều khiển từ xa': 'Điều khiển từ xa',
    'co so du lieu': 'Cơ sở dữ liệu',
    'cơ sở dữ liệu': 'Cơ sở dữ liệu',
    'tu dong hoa': 'Tự động hóa',
    'tự động hóa': 'Tự động hóa',
    'van phong': 'Văn phòng',
    'văn phòng': 'Văn phòng',
    'phan mem tu dong hoa': 'Phần mềm tự động hóa',
    'phần mềm tự động hóa': 'Phần mềm tự động hóa'
  };

  const canonical = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (normalizedMap[canonical]) {
    return normalizedMap[canonical];
  }

  if (raw.includes('?') || /Ã|á»|Ä|�/.test(raw)) {
    return byIdFallback[softwareId] || 'Chưa phân loại';
  }

  return raw;
}

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(SOFTWARE_CATEGORIES_KEY);
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) {
      state.customCategories = [];
      return;
    }
    state.customCategories = parsed
      .map((x) => String(x || '').trim())
      .filter(Boolean)
      .map((x) => normalizeCategory(x))
      .filter((x, idx, arr) => arr.indexOf(x) === idx)
      .sort((a, b) => a.localeCompare(b, 'vi'));
  } catch (_error) {
    state.customCategories = [];
  }
}

function saveCustomCategories() {
  try {
    localStorage.setItem(SOFTWARE_CATEGORIES_KEY, JSON.stringify(state.customCategories || []));
  } catch (_error) {
    // ignore storage errors
  }
}

function getSoftwareCategoryStats() {
  const categoryMap = new Map();
  state.software.forEach((item) => {
    const category = normalizeCategory(item.category, item.id);
    categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
  });

  (state.customCategories || []).forEach((name) => {
    if (!categoryMap.has(name)) {
      categoryMap.set(name, 0);
    }
  });

  return Array.from(categoryMap.entries())
    .sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'vi'))
    .map(([name, count]) => ({ name, count: Number(count || 0) }));
}

function renderSoftwareCategoryFilter() {
  const categories = getSoftwareCategoryStats();

  const hasCurrent = state.softwareCategoryFilter === 'all'
    || categories.some((c) => c.name === state.softwareCategoryFilter);
  if (!hasCurrent) {
    state.softwareCategoryFilter = 'all';
  }

  softwareCategoryFilter.innerHTML = `
    <option value="all">Tất cả danh mục (${state.software.length})</option>
    ${categories.map((c) => `
      <option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${c.count})</option>
    `).join('')}
  `;
  softwareCategoryFilter.value = state.softwareCategoryFilter;
}

function renderAddSoftwareCategorySelect() {
  const categories = getSoftwareCategoryStats();
  const select = document.getElementById('addSwCategory');
  if (!select) return;

  const selected = String(select.value || '');
  const options = categories.length
    ? categories
    : [{ name: 'Khác', count: 0 }];

  select.innerHTML = options
    .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
    .join('');

  const hasSelected = options.some((x) => x.name === selected);
  select.value = hasSelected ? selected : options[0].name;
}

function renderCategoryList() {
  if (!categoryListBox) return;
  const categories = getSoftwareCategoryStats();
  if (!categories.length) {
    categoryListBox.innerHTML = renderEmptyState('Chưa có danh mục', 'Hãy thêm danh mục mới để sử dụng khi tạo phần mềm.');
    return;
  }

  categoryListBox.innerHTML = `
    <div class="category-list">
      ${categories.map((c) => `
        <div class="category-row">
          <div>
            <div class="category-name">${escapeHtml(c.name)}</div>
            <div class="category-meta">${c.count} phần mềm</div>
          </div>
          <button class="danger" data-delete-category="${escapeHtml(c.name)}">Xóa danh mục</button>
        </div>
      `).join('')}
    </div>
  `;

  categoryListBox.querySelectorAll('button[data-delete-category]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const categoryName = String(btn.dataset.deleteCategory || '').trim();
      if (!categoryName) return;
      if (categoryName === 'Khác' || categoryName === 'Chưa phân loại') {
        setStatus('Không thể xóa danh mục mặc định.', true, true);
        return;
      }

      const impacted = state.software.filter((s) => normalizeCategory(s.category, s.id) === categoryName);
      const note = impacted.length
        ? `Danh mục "${categoryName}" đang có ${impacted.length} phần mềm. Xóa danh mục sẽ chuyển các phần mềm này về "Khác".`
        : `Xóa danh mục "${categoryName}"?`;
      if (!confirm(note)) return;

      try {
        btn.disabled = true;
        for (const item of impacted) {
          await fetchJson(`/api/software/${encodeURIComponent(item.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: 'Khác' })
          });
        }

        state.customCategories = (state.customCategories || []).filter((name) => name !== categoryName);
        saveCustomCategories();
        const categoryFolder = toCategoryFolderName(categoryName);
        await fetchJson(`/api/folders?path=${encodeURIComponent(categoryFolder)}`, { method: 'DELETE' }).catch(() => null);
        await reloadCoreData();
        renderCategoryList();
        setStatus(`Đã xóa danh mục "${categoryName}".`, false, true);
      } catch (error) {
        btn.disabled = false;
        setStatus(`Xóa danh mục thất bại: ${error.message}`, true, true);
      }
    });
  });
}

function renderSoftwareCards() {
  const keyword = (state.softwareSearchText || '').toLowerCase().trim();
  const selectedCategory = state.softwareCategoryFilter || 'all';
  const filtered = state.software.filter((s) => {
    const matchedKeyword = !keyword
      || [s.id, s.name, s.category, s.vendor].some((v) => String(v || '').toLowerCase().includes(keyword));
    if (!matchedKeyword) return false;
    if (selectedCategory === 'all') return true;
    return normalizeCategory(s.category, s.id) === selectedCategory;
  });

  if (!filtered.length) {
    softwareCardsWrap.innerHTML = renderEmptyState('Không có phần mềm phù hợp', 'Thử đổi bộ lọc danh mục hoặc từ khóa tìm kiếm.');
    return;
  }

  const grouped = filtered.reduce((acc, item) => {
    const category = normalizeCategory(item.category, item.id);
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {});

  const categoryKeys = Object.keys(grouped).sort((a, b) => a.localeCompare(b, 'vi'));
  softwareCardsWrap.innerHTML = categoryKeys.map((category) => {
    const cards = grouped[category].map((s) => {
      const metric = state.softwareMetrics[s.id] || { total: 0, today: 0 };
      const versionCount = Array.isArray(s.versions) ? s.versions.length : 0;
      const sizeMb = estimateSizeMb(s);
      const storageProvider = String(s.storage_provider || 'local').toUpperCase();
      const installType = String(s.install_type || 'exe').toUpperCase();
      return `
        <article class="software-card">
          <div class="software-card-head">
            <span class="software-card-icon-wrap">
              ${s.icon ? `<img class="software-card-icon" src="${escapeHtml(resolveIconUrl(s.icon))}" alt="icon ${escapeHtml(s.name)}" onerror="this.style.display='none'; if(this.nextElementSibling){ this.nextElementSibling.style.display='inline-flex'; }" />` : ''}
              <span class="software-card-icon-fallback" style="${s.icon ? 'display:none;' : ''}">${escapeHtml((s.name || '?').charAt(0).toUpperCase())}</span>
            </span>
            <div class="software-card-name-wrap">
              <h4 class="software-card-name">${escapeHtml(s.name)}</h4>
              <div class="software-card-sub">${escapeHtml(s.vendor || normalizeCategory(s.category, s.id))}</div>
            </div>
            <span class="software-card-version">v${escapeHtml(s.version || 'latest')}</span>
          </div>
          <div class="software-stat-grid">
            <div class="software-stat-item">
              <span class="software-stat-label">Dung lượng</span>
              <span class="software-stat-value">${sizeMb > 0 ? `${sizeMb} MB` : '-'}</span>
            </div>
            <div class="software-stat-item">
              <span class="software-stat-label">Phiên bản</span>
              <span class="software-stat-value">${versionCount}</span>
            </div>
            <div class="software-stat-item">
              <span class="software-stat-label">Lượt tải</span>
              <span class="software-stat-value">${Number(metric.total || 0)}</span>
            </div>
            <div class="software-stat-item">
              <span class="software-stat-label">Hôm nay</span>
              <span class="software-stat-value">${Number(metric.today || 0)}</span>
            </div>
          </div>
          <div class="software-chip-row">
            <span class="software-chip">${escapeHtml(normalizeCategory(s.category, s.id))}</span>
            <span class="software-chip">${escapeHtml(storageProvider)}</span>
            <span class="software-chip">${escapeHtml(installType)}</span>
          </div>
          <div class="actions">
            <button class="action" data-view-software-id="${escapeHtml(s.id)}">Xem chi tiết</button>
          </div>
        </article>
      `;
    }).join('');

    return `
      <section class="software-category-group">
        <div class="software-category-head">
          <h3>${escapeHtml(category)}</h3>
          <span class="badge">${grouped[category].length} phần mềm</span>
        </div>
        <div class="software-cards-grid">
          ${cards}
        </div>
      </section>
    `;
  }).join('');

  softwareCardsWrap.querySelectorAll('button[data-view-software-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedSoftwareId = btn.dataset.viewSoftwareId;
      fillSoftwareForm();
      renderVersions();
      softwareDetailModal.classList.remove('hidden');
    });
  });
}

function currentSoftware() {
  return state.software.find((s) => s.id === state.selectedSoftwareId) || null;
}

function fillSoftwareForm() {
  const item = currentSoftware();

  document.getElementById('swId').value = item?.id || '';
  document.getElementById('swName').value = item?.name || '';
  document.getElementById('swVersion').value = item?.version || 'latest';
  document.getElementById('swSizeMb').value = Number(item?.estimated_size_mb || estimateSizeMb(item || {}));
  document.getElementById('swCategory').value = normalizeCategory(item?.category || '', item?.id || '');
  document.getElementById('swIcon').value = item?.icon || '';
  renderIconPreview('swIconPreview', item?.icon || '');
  document.getElementById('swFileName').value = item?.file_name || '';
  document.getElementById('swFileType').value = item?.file_type || '';
  document.getElementById('swInstallType').value = item?.install_type || 'exe';
  document.getElementById('swStorageProvider').value = item?.storage_provider || 'local';
  document.getElementById('swStoragePath').value = item?.storage_path || '';
  document.getElementById('swStorageUrl').value = item?.storage_url || '';
  document.getElementById('swLimitGlobal').value = Number(item?.download_limit_per_day || 0);
  document.getElementById('swLimitUser').value = Number(item?.per_user_daily_limit || 0);
  document.getElementById('swSilent').value = item?.silent_install_command || '';
  document.getElementById('swRequiresAdmin').value = String(item?.requires_admin !== false);
  document.getElementById('swRequiresApproval').value = String(Boolean(item?.requires_approval));
  document.getElementById('swVendor').value = item?.vendor || '';
  document.getElementById('swHomepage').value = item?.homepage || '';
  document.getElementById('swDescription').value = item?.description || '';
  document.getElementById('swRecRam').value = Number(item?.recommendation?.min_ram_gb || 0);
  document.getElementById('swRecDisk').value = Number(item?.recommendation?.min_disk_gb || 0);
  document.getElementById('swRecCpu').value = Number(item?.recommendation?.min_cpu_cores || 0);
  document.getElementById('swRecNote').value = item?.recommendation?.note || '';

  btnDeleteSoftware.disabled = !item;
}

function renderVersions() {
  const item = currentSoftware();
  if (!item) {
    versionsBox.innerHTML = renderEmptyState('Chưa chọn phần mềm', 'Hãy chọn một phần mềm để xem hoặc quản lý phiên bản.');
    return;
  }

  const versions = Array.isArray(item.versions) ? item.versions : [];
  if (!versions.length) {
    versionsBox.innerHTML = renderEmptyState('Chưa có phiên bản nào', 'Bạn có thể thêm phiên bản mới ở form bên dưới.');
    return;
  }

  const rows = versions
    .map((v) => `
      <tr>
        <td>${escapeHtml(v.version)}</td>
        <td>${escapeHtml(v.file_name || '-')}</td>
        <td>${escapeHtml(v.install_type || '-')}</td>
        <td>${escapeHtml(v.storage_provider || '-')}</td>
        <td>${escapeHtml(v.release_date || '-')}</td>
        <td>${escapeHtml(v.notes || '-')}</td>
        <td><button class="action action-danger" data-version-id="${escapeHtml(v.version_id)}">Xóa</button></td>
      </tr>
    `)
    .join('');

  versionsBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Version</th><th>File</th><th>Type</th><th>Storage</th><th>Ngày phát hành</th><th>Ghi chú</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  versionsBox.querySelectorAll('button[data-version-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const softwareId = item.id;
      const versionId = btn.dataset.versionId;
      if (!confirm(`Xóa phiên bản ${versionId}?`)) return;

      try {
        await fetchJson(`/api/admin/software/${encodeURIComponent(softwareId)}/versions/${encodeURIComponent(versionId)}`, { method: 'DELETE' });
        await reloadCoreData();
        setStatus('Đã xóa phiên bản.');
      } catch (error) {
        setStatus(`Xóa phiên bản thất bại: ${error.message}`, true);
      }
    });
  });
}

function renderRoles() {
  const userRole = document.getElementById('userRole');
  userRole.innerHTML = state.roles
    .map((r) => `<option value="${escapeHtml(r.RoleCode)}">${escapeHtml(r.RoleCode)} - ${escapeHtml(r.RoleName)}</option>`)
    .join('');
}

function renderUsersTable() {
  if (!state.users.length) {
    usersTableWrap.innerHTML = renderEmptyState('Chưa có người dùng', 'Tạo user mới để bắt đầu phân quyền tải.');
    return;
  }

  const keyword = String(state.usersSearchText || '').toLowerCase().trim();
  const statusFilter = state.usersStatusFilter || 'all';
  const filteredUsers = state.users.filter((u) => {
    const matchedKeyword = !keyword || [u.Username, u.FullName, u.RoleCode].some((v) => String(v || '').toLowerCase().includes(keyword));
    if (!matchedKeyword) return false;
    if (statusFilter === 'active') return Boolean(u.IsActive);
    if (statusFilter === 'locked') return !Boolean(u.IsActive);
    return true;
  });

  if (!filteredUsers.length) {
    usersTableWrap.innerHTML = renderEmptyState('Không có user phù hợp', 'Thử thay đổi bộ lọc trạng thái hoặc từ khóa.');
    return;
  }

  const rows = filteredUsers
    .map((u) => {
      const selected = Number(u.UserId) === Number(state.selectedUserId) ? 'selected' : '';
      const activeClass = u.IsActive ? 'badge success' : 'badge danger';
      const avatar = renderAvatarHtml(u);
      return `
        <tr class="${selected}" data-user-id="${u.UserId}">
          <td>
            <div class="user-name-cell">
              ${avatar}
              <span>${escapeHtml(u.Username)}</span>
            </div>
          </td>
          <td>${escapeHtml(u.FullName || '-')}</td>
          <td><span class="badge">${escapeHtml(u.RoleCode)}</span></td>
          <td>${u.IsActive ? `<span class="${activeClass}">Active</span>` : `<span class="${activeClass}">Locked</span>`}</td>
          <td>${formatDateTime(u.LastLoginAt)}</td>
        </tr>
      `;
    })
    .join('');

  usersTableWrap.innerHTML = `
    <table class="table">
      <thead><tr><th>Username</th><th>Họ tên</th><th>Role</th><th>Trạng thái</th><th>Đăng nhập cuối</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  usersTableWrap.querySelectorAll('tr[data-user-id]').forEach((row) => {
    row.addEventListener('click', async () => {
      state.selectedUserId = Number(row.dataset.userId);
      fillUserForm();
      renderUsersSummary();
      renderUsersTable();
      await loadUserPermissions();
      renderPermissions();
    });
  });
}

function renderUsersSummary() {
  const total = state.users.length;
  const active = state.users.filter((u) => Boolean(u.IsActive)).length;
  const locked = Math.max(0, total - active);
  const adminCount = state.users.filter((u) => String(u.RoleCode || '').toUpperCase() === 'ADMIN').length;

  const selectedUser = state.users.find((u) => Number(u.UserId) === Number(state.selectedUserId));
  const selectedLabel = selectedUser
    ? `${selectedUser.Username}${selectedUser.FullName ? ` - ${selectedUser.FullName}` : ''}`
    : 'Chưa chọn user';

  usersSummaryStrip.innerHTML = `
    <div class="users-summary-card">
      <span class="users-summary-k">Tổng người dùng</span>
      <span class="users-summary-v">${total}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">Đang hoạt động</span>
      <span class="users-summary-v">${active}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">Bị khóa</span>
      <span class="users-summary-v">${locked}</span>
    </div>
    <div class="users-summary-card">
      <span class="users-summary-k">Tài khoản Admin</span>
      <span class="users-summary-v">${adminCount}</span>
    </div>
    <div class="users-summary-card users-summary-selected">
      <span class="users-summary-k">Đang cấu hình</span>
      <span class="users-summary-v">${escapeHtml(selectedLabel)}</span>
    </div>
  `;
}

function fillUserForm() {
  const user = state.users.find((u) => Number(u.UserId) === Number(state.selectedUserId));

  const usernameInput = document.getElementById('userUsername');
  document.getElementById('userId').value = user?.UserId || '';
  usernameInput.value = user?.Username || '';
  usernameInput.disabled = Boolean(user);

  document.getElementById('userFullName').value = user?.FullName || '';
  userAvatarUrlInput.value = user?.AvatarUrl || '';
  if (userAvatarZoomInput) userAvatarZoomInput.value = String(clampZoom(user?.AvatarZoom ?? user?.avatarZoom ?? 1.35, 1.35));
  setUserAvatarPosition(user?.AvatarPosX ?? user?.avatarPosX ?? 50, user?.AvatarPosY ?? user?.avatarPosY ?? 50);
  renderIconPreview('userAvatarPreview', user?.AvatarUrl || '');
  document.getElementById('userRole').value = user?.RoleCode || (state.roles[0]?.RoleCode || 'CLIENT');
  document.getElementById('userActive').value = String(Boolean(user?.IsActive ?? true));
  document.getElementById('userPassword').value = '';
  userAvatarFileInput.value = '';
  applyUserAvatarFrame();

  const canDelete = Boolean(user);
  btnDeleteUser.disabled = !canDelete;
  btnDeleteUser.title = canDelete ? 'Xóa tài khoản đang chọn' : 'Chọn tài khoản trước khi xóa';
}

async function loadUserPermissions() {
  if (!state.selectedUserId) {
    state.permissions = [];
    return;
  }

  state.permissions = await fetchJson(`/api/admin/users/${state.selectedUserId}/permissions`);
}

function renderPermissions() {
  if (!state.selectedUserId) {
    permissionsBox.innerHTML = renderEmptyState('Chưa chọn user', 'Hãy chọn user ở bảng bên trái để cấu hình quyền.');
    return;
  }

  if (!state.software.length) {
    permissionsBox.innerHTML = renderEmptyState('Chưa có phần mềm', 'Thêm phần mềm trước khi cấu hình quyền user.');
    return;
  }

  const permissionMap = new Map(state.permissions.map((p) => [String(p.SoftwareId), p]));

  const rows = state.software
    .map((s) => {
      const p = permissionMap.get(String(s.id));
      const canView = p ? Boolean(p.CanView) : false;
      const canDownload = p ? Boolean(p.CanDownload) : false;
      const max = p?.MaxDownloadsPerDay ? Number(p.MaxDownloadsPerDay) : 0;

      return `
        <tr data-permission-software-id="${escapeHtml(s.id)}">
          <td><div class="perm-software-name">${escapeHtml(s.name)}</div><div class="perm-software-id">${escapeHtml(s.id)}</div></td>
          <td><input type="checkbox" class="perm-view" ${canView ? 'checked' : ''}></td>
          <td><input type="checkbox" class="perm-download" ${canDownload ? 'checked' : ''}></td>
          <td><input type="number" class="perm-limit" min="0" value="${max}"></td>
        </tr>
      `;
    })
    .join('');

  permissionsBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Phần mềm</th><th>Quyền xem</th><th>Quyền tải</th><th>Giới hạn user/ngày (0 = mặc định)</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderDownloadRequests() {
  if (!state.downloadRequests.length) {
    downloadRequestsBox.innerHTML = renderEmptyState('Không có yêu cầu tải', 'Chưa có yêu cầu cần duyệt ở trạng thái hiện tại.');
    return;
  }

  const rows = state.downloadRequests.map((r) => {
    const status = String(r.Status || '').toUpperCase();
    const actions = status === 'PENDING'
      ? `<button class="action" data-approve-request-id="${r.RequestId}">Duyệt</button>
         <button class="action action-danger" data-reject-request-id="${r.RequestId}">Từ chối</button>`
      : '-';
    return `
      <tr>
        <td>${r.RequestId}</td>
        <td>${escapeHtml(r.Username || '-')}</td>
        <td>${escapeHtml(r.SoftwareId || '-')}</td>
        <td>${escapeHtml(r.FileName || '-')}</td>
        <td><span class="badge">${escapeHtml(status || '-')}</span></td>
        <td>${formatDateTime(r.RequestedAt)}</td>
        <td>${escapeHtml(r.ReviewedBy || '-')}</td>
        <td>${escapeHtml(r.ReviewNote || '-')}</td>
        <td>${actions}</td>
      </tr>
    `;
  }).join('');

  downloadRequestsBox.innerHTML = `
    <table class="table">
      <thead><tr><th>ID</th><th>User</th><th>Software</th><th>File</th><th>Status</th><th>Requested</th><th>Reviewed By</th><th>Note</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  downloadRequestsBox.querySelectorAll('button[data-approve-request-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const requestId = Number(btn.dataset.approveRequestId || 0);
      try {
        await fetchJson(`/api/admin/download-requests/${requestId}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reviewedBy: 'admin-ui', note: 'approved from admin ui', expiresMinutes: 120 })
        });
        await loadWorkflowData();
        renderDownloadRequests();
        setStatus(`Đã duyệt request #${requestId}.`);
      } catch (error) {
        setStatus(`Duyệt request thất bại: ${error.message}`, true);
      }
    });
  });

  downloadRequestsBox.querySelectorAll('button[data-reject-request-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const requestId = Number(btn.dataset.rejectRequestId || 0);
      try {
        await fetchJson(`/api/admin/download-requests/${requestId}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reviewedBy: 'admin-ui', note: 'rejected from admin ui' })
        });
        await loadWorkflowData();
        renderDownloadRequests();
        setStatus(`Đã từ chối request #${requestId}.`);
      } catch (error) {
        setStatus(`Từ chối request thất bại: ${error.message}`, true);
      }
    });
  });
}

function renderLimitAlerts() {
  if (!state.limitAlerts.length) {
    limitAlertsBox.innerHTML = renderEmptyState('Chưa có cảnh báo giới hạn', 'Hiện tại các phần mềm đều trong ngưỡng an toàn.');
    return;
  }
  const rows = state.limitAlerts.map((a) => `
    <tr>
      <td>${escapeHtml(a.level || '-')}</td>
      <td>${escapeHtml(a.softwareName || a.softwareId || '-')}</td>
      <td>${Number(a.used || 0)}</td>
      <td>${Number(a.limit || 0)}</td>
      <td>${Math.round(Number(a.ratio || 0) * 100)}%</td>
      <td>${escapeHtml(a.message || '-')}</td>
    </tr>
  `).join('');
  limitAlertsBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Mức</th><th>Phần mềm</th><th>Đã dùng</th><th>Giới hạn</th><th>Tỷ lệ</th><th>Thông điệp</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderShareSoftwareSelect() {
  if (!shareSoftwareId) return;
  if (!state.software.length) {
    shareSoftwareId.innerHTML = '<option value="">Không có phần mềm</option>';
    return;
  }
  shareSoftwareId.innerHTML = state.software
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name || item.id)} (${escapeHtml(item.id)})</option>`)
    .join('');
}

function openShareLinkModal({ shareUrl = '', qrImageUrl = '' } = {}) {
  if (!shareLinkModal) return;
  shareLinkValue.value = String(shareUrl || '');
  shareQrImage.src = String(qrImageUrl || '');
  shareLinkModal.classList.remove('hidden');
}

function closeShareLinkModal() {
  if (!shareLinkModal) return;
  shareLinkModal.classList.add('hidden');
}

function renderShareLinks() {
  if (!shareLinksBox) return;
  if (!state.shareLinks.length) {
    shareLinksBox.innerHTML = renderEmptyState('Chưa có link chia sẻ', 'Tạo link tạm để gửi tải nhanh qua URL/QR.');
    return;
  }

  const rows = state.shareLinks.map((row) => {
    const remaining = Number(row.RemainingSeconds || 0);
    const status = row.IsRevoked
      ? 'REVOKED'
      : (remaining <= 0 || Number(row.UsedCount || 0) >= Number(row.MaxDownloads || 0) ? 'EXPIRED' : 'ACTIVE');
    return `
      <tr>
        <td>${Number(row.ShareId || 0)}</td>
        <td>${escapeHtml(row.SoftwareId || '-')}</td>
        <td>${escapeHtml(row.FileName || '-')}</td>
        <td><span class="badge">${escapeHtml(status)}</span></td>
        <td>${Number(row.UsedCount || 0)} / ${Number(row.MaxDownloads || 0)}</td>
        <td>${formatDateTime(row.ExpiresAt)}</td>
        <td>${escapeHtml(row.TokenHint || '-')}</td>
        <td>${escapeHtml(row.CreatedByName || '-')}</td>
        <td>${escapeHtml(row.Note || '-')}</td>
        <td>
          <button class="action" data-share-view="${Number(row.ShareId || 0)}">Xem</button>
          ${status === 'ACTIVE' ? `<button class="action action-danger" data-share-revoke="${Number(row.ShareId || 0)}">Thu hồi</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');

  shareLinksBox.innerHTML = `
    <table class="table">
      <thead>
        <tr><th>ID</th><th>Software</th><th>File</th><th>Trạng thái</th><th>Lượt</th><th>Hết hạn</th><th>Token hint</th><th>Tạo bởi</th><th>Ghi chú</th><th></th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function minuteToClock(minute) {
  const m = Number(minute || 0);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function renderMaintenanceWindows() {
  if (!state.maintenanceWindows.length) {
    maintenanceBox.innerHTML = renderEmptyState('Chưa có lịch bảo trì', 'Tạo lịch bảo trì để khóa tải theo khung giờ.');
    return;
  }
  const rows = state.maintenanceWindows.map((w) => `
    <tr>
      <td>${w.WindowId}</td>
      <td>${escapeHtml(w.WindowName || '-')}</td>
      <td>${escapeHtml(w.DaysOfWeek || '-')}</td>
      <td>${minuteToClock(w.StartMinute)} - ${minuteToClock(w.EndMinute)}</td>
      <td>${w.IsActive ? 'Bật' : 'Tắt'}</td>
      <td>${w.BlockDownloads ? 'Khóa tải' : 'Không khóa'}</td>
      <td>
        <button class="action" data-toggle-window-id="${w.WindowId}" data-toggle-active="${w.IsActive ? '0' : '1'}">${w.IsActive ? 'Tắt' : 'Bật'}</button>
      </td>
    </tr>
  `).join('');
  maintenanceBox.innerHTML = `
    <table class="table">
      <thead><tr><th>ID</th><th>Tên</th><th>Ngày</th><th>Khung giờ</th><th>Active</th><th>Chế độ</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  maintenanceBox.querySelectorAll('button[data-toggle-window-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const windowId = Number(btn.dataset.toggleWindowId || 0);
      const isActive = btn.dataset.toggleActive === '1';
      try {
        await fetchJson(`/api/admin/maintenance-windows/${windowId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive })
        });
        await loadMaintenanceData();
        renderMaintenanceWindows();
      } catch (error) {
        setStatus(`Cập nhật lịch bảo trì thất bại: ${error.message}`, true);
      }
    });
  });
}

function renderDepartments() {
  if (!state.departments.length) {
    departmentsBox.innerHTML = renderEmptyState('Chưa có phòng ban', 'Tạo phòng ban để áp dụng chính sách theo nhóm user.');
  } else {
    const rows = state.departments.map((d) => `
      <tr class="${Number(d.DepartmentId) === Number(state.selectedDepartmentId) ? 'selected' : ''}" data-department-id="${d.DepartmentId}">
        <td>${escapeHtml(d.DepartmentCode)}</td>
        <td>${escapeHtml(d.DepartmentName)}</td>
        <td>${d.IsActive ? 'Active' : 'Inactive'}</td>
      </tr>
    `).join('');
    departmentsBox.innerHTML = `
      <table class="table">
        <thead><tr><th>Mã</th><th>Tên phòng ban</th><th>Trạng thái</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    departmentsBox.querySelectorAll('tr[data-department-id]').forEach((row) => {
      row.addEventListener('click', async () => {
        state.selectedDepartmentId = Number(row.dataset.departmentId || 0);
        await loadSelectedDepartmentPolicies();
        renderDepartments();
        renderDepartmentPolicies();
      });
    });
  }

  userDepartmentUserSelect.innerHTML = state.users
    .map((u) => `<option value="${u.UserId}">${escapeHtml(u.Username)} (${escapeHtml(u.FullName || '-')})</option>`)
    .join('');
  if (!state.selectedDepartmentUserId && state.users.length) {
    state.selectedDepartmentUserId = Number(state.users[0].UserId);
  }
  userDepartmentUserSelect.value = String(state.selectedDepartmentUserId || '');
}

function renderDepartmentPolicies() {
  if (!state.selectedDepartmentId) {
    departmentPoliciesBox.innerHTML = renderEmptyState('Chưa chọn phòng ban', 'Chọn phòng ban để cấu hình policy phần mềm.');
    return;
  }
  const map = new Map(state.departmentPolicies.map((x) => [String(x.SoftwareId), x]));
  const rows = state.software.map((s) => {
    const p = map.get(String(s.id));
    return `
      <tr data-dep-policy-software-id="${escapeHtml(s.id)}">
        <td>${escapeHtml(s.name)}</td>
        <td><input type="checkbox" class="dep-can-view" ${p?.CanView ? 'checked' : ''}></td>
        <td><input type="checkbox" class="dep-can-download" ${p?.CanDownload ? 'checked' : ''}></td>
        <td><input type="number" class="dep-limit" min="0" value="${Number(p?.MaxDownloadsPerDay || 0)}"></td>
        <td><input type="checkbox" class="dep-need-approve" ${p?.RequiresApproval ? 'checked' : ''}></td>
      </tr>
    `;
  }).join('');
  departmentPoliciesBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Phần mềm</th><th>Xem</th><th>Tải</th><th>Giới hạn/ngày</th><th>Cần duyệt</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderUserDepartments() {
  if (!state.departments.length || !state.selectedDepartmentUserId) {
    userDepartmentsBox.innerHTML = renderEmptyState('Chưa chọn user', 'Chọn user để gán phòng ban.');
    return;
  }
  const selected = new Set(state.userDepartments.map((x) => Number(x.DepartmentId)));
  const rows = state.departments.map((d) => `
    <tr>
      <td>${escapeHtml(d.DepartmentCode)}</td>
      <td>${escapeHtml(d.DepartmentName)}</td>
      <td><input type="checkbox" class="user-dep-check" data-user-dep-id="${d.DepartmentId}" ${selected.has(Number(d.DepartmentId)) ? 'checked' : ''}></td>
    </tr>
  `).join('');
  userDepartmentsBox.innerHTML = `
    <table class="table">
      <thead><tr><th>Mã</th><th>Tên phòng ban</th><th>Gán</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderPermissionAudit() {
  if (!state.permissionAudits.length) {
    permissionAuditBox.innerHTML = renderEmptyState('Chưa có audit log', 'Lịch sử thay đổi quyền sẽ hiển thị tại đây.');
    return;
  }
  const rows = state.permissionAudits.map((a) => `
    <tr>
      <td>${a.AuditId}</td>
      <td>${escapeHtml(a.ActorName || '-')}</td>
      <td>${a.TargetUserId}</td>
      <td>${escapeHtml(a.SoftwareId || '-')}</td>
      <td>${escapeHtml(String(a.OldCanView))} → ${escapeHtml(String(a.NewCanView))}</td>
      <td>${escapeHtml(String(a.OldCanDownload))} → ${escapeHtml(String(a.NewCanDownload))}</td>
      <td>${escapeHtml(String(a.OldMaxDownloadsPerDay || 0))} → ${escapeHtml(String(a.NewMaxDownloadsPerDay || 0))}</td>
      <td>${escapeHtml(a.ChangeNote || '-')}</td>
      <td>${formatDateTime(a.ChangedAt)}</td>
    </tr>
  `).join('');
  permissionAuditBox.innerHTML = `
    <table class="table">
      <thead><tr><th>ID</th><th>Actor</th><th>Target User</th><th>Software</th><th>View</th><th>Download</th><th>Limit</th><th>Ghi chú</th><th>Thời gian</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

async function loadWorkflowData() {
  const statusQuery = state.workflowStatusFilter ? `?status=${encodeURIComponent(state.workflowStatusFilter)}` : '';
  workflowStatusFilter.value = state.workflowStatusFilter;
  const [requests, alerts] = await Promise.all([
    fetchJson(`/api/admin/download-requests${statusQuery}`).catch(() => []),
    fetchJson('/api/admin/alerts/limits').catch(() => [])
  ]);
  state.downloadRequests = requests;
  state.limitAlerts = alerts;
}

async function loadShareLinksData() {
  const params = new URLSearchParams();
  params.set('status', state.shareStatusFilter || 'active');
  params.set('top', '300');
  state.shareLinks = await fetchJson(`/api/admin/share-links?${params.toString()}`).catch(() => []);
}

async function loadMaintenanceData() {
  state.maintenanceWindows = await fetchJson('/api/admin/maintenance-windows').catch(() => []);
}

async function loadDepartmentData() {
  state.departments = await fetchJson('/api/admin/departments').catch(() => []);
  if (!state.selectedDepartmentId && state.departments.length) {
    state.selectedDepartmentId = Number(state.departments[0].DepartmentId);
  }
  if (state.selectedDepartmentId && !state.departments.some((d) => Number(d.DepartmentId) === Number(state.selectedDepartmentId))) {
    state.selectedDepartmentId = Number(state.departments[0]?.DepartmentId || 0);
  }
}

async function loadSelectedDepartmentPolicies() {
  if (!state.selectedDepartmentId) {
    state.departmentPolicies = [];
    return;
  }
  state.departmentPolicies = await fetchJson(`/api/admin/departments/${state.selectedDepartmentId}/policies`).catch(() => []);
}

async function loadSelectedUserDepartments() {
  if (!state.selectedDepartmentUserId) {
    state.userDepartments = [];
    return;
  }
  state.userDepartments = await fetchJson(`/api/admin/users/${state.selectedDepartmentUserId}/departments`).catch(() => []);
}

async function loadAuditData() {
  state.permissionAudits = await fetchJson('/api/admin/audit/permissions?top=200').catch(() => []);
}

async function loadTokenSessions() {
  const params = new URLSearchParams();
  params.set('status', state.tokenStatusFilter || 'active');
  if (state.tokenUsernameFilter) {
    params.set('username', state.tokenUsernameFilter);
  }
  params.set('top', '300');
  state.tokenSessions = await fetchJson(`/api/admin/tokens?${params.toString()}`).catch(() => []);
}

function tickTokenCountdown() {
  if (!tokenSessionsBox) return;
  const nodes = tokenSessionsBox.querySelectorAll('[data-token-seconds]');
  nodes.forEach((el) => {
    const cur = Number(el.getAttribute('data-token-seconds') || 0);
    const next = Math.max(0, cur - 1);
    el.setAttribute('data-token-seconds', String(next));
    el.textContent = formatSecondsToClock(next);
  });
}

function ensureTokenCountdownTicker() {
  if (tokenCountdownTimer) return;
  tokenCountdownTimer = setInterval(tickTokenCountdown, 1000);
}

function renderTokenSessions() {
  if (!tokenSessionsBox) return;
  if (!state.tokenSessions.length) {
    tokenSessionsBox.innerHTML = renderEmptyState('Không có token phù hợp bộ lọc', 'Hãy đổi bộ lọc hoặc làm mới dữ liệu.');
    return;
  }

  tokenSessionsBox.innerHTML = `
    <table class="table token-table">
      <thead>
        <tr>
          <th>Username</th>
          <th>Role</th>
          <th>Session ID</th>
          <th>Token JTI</th>
          <th>Còn lại</th>
          <th>Client IP</th>
          <th>Tạo lúc</th>
          <th>Trạng thái</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        ${state.tokenSessions.map((row) => {
          const remaining = Number(row.AccessRemainingSeconds || 0);
          const isRevoked = Boolean(row.RevokedAt);
          const isExpired = !isRevoked && remaining <= 0;
          const statusText = isRevoked ? 'Blocked' : isExpired ? 'Expired' : 'Active';
          const statusClass = isRevoked ? 'badge danger' : isExpired ? 'badge warning' : 'badge success';
          const revokeBtn = (!isRevoked && !isExpired)
            ? `<button class="action danger" data-token-revoke="${escapeHtml(row.SessionId)}">Block ngay</button>`
            : '<span>-</span>';

          return `
            <tr>
              <td>${escapeHtml(row.Username || '-')}</td>
              <td>${escapeHtml(row.RoleCode || '-')}</td>
              <td><button class="action" data-token-view-session="${escapeHtml(row.SessionId || '')}">Xem</button></td>
              <td><button class="action" data-token-view-jti="${escapeHtml(row.AccessJti || '')}">Xem</button></td>
              <td><span class="token-countdown" data-token-seconds="${Math.max(0, remaining)}">${formatSecondsToClock(remaining)}</span></td>
              <td>${escapeHtml(row.ClientIp || '-')}</td>
              <td>${escapeHtml(formatDateTime(row.CreatedAt))}</td>
              <td><span class="${statusClass}">${statusText}</span></td>
              <td>${revokeBtn}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

async function loadFolderData() {
  state.folders = await fetchJson('/api/folders').catch(() => []);
  const hasSelected = state.folders.some((f) => String(f.path || '') === String(state.selectedFolder || ''));
  if (!hasSelected) {
    state.selectedFolder = '';
  }
}

async function loadFilesByFolder() {
  const params = new URLSearchParams();
  if (state.selectedFolder) {
    params.set('folder', state.selectedFolder);
  }
  params.set('recursive', state.fileRecursive ? 'true' : 'false');
  const query = params.toString() ? `?${params.toString()}` : '';
  state.files = await fetchJson(`/api/files${query}`).catch(() => []);
  state.allFiles = await fetchJson('/api/files?recursive=true').catch(() => []);
}

async function reloadCoreData() {
  showUiSkeleton();
  const [stats, software, users, roles, softwareMetrics] = await Promise.all([
    fetchJson('/api/admin/stats').catch(() => ({
      software_total: 0,
      installer_files_total: 0,
      users_total: 0,
      users_enabled: 0,
      users_active: 0,
      clients_online: 0,
      downloads_allowed_today: 0,
      downloads_denied_today: 0,
      download_events_total: 0
    })),
    fetchJson('/api/software/all'),
    fetchJson('/api/admin/users').catch(() => []),
    fetchJson('/api/admin/roles').catch(() => []),
    fetchJson('/api/admin/software/metrics').catch(() => [])
  ]);

  state.stats = stats;
  state.software = software;
  state.users = users;
  state.roles = roles;
  state.softwareMetrics = Object.fromEntries((softwareMetrics || []).map((x) => [String(x.SoftwareId), {
    total: Number(x.TotalAllowed || 0),
    today: Number(x.AllowedToday || 0)
  }]));

  if (!state.selectedSoftwareId && state.software.length) {
    state.selectedSoftwareId = state.software[0].id;
  }

  if (state.selectedSoftwareId && !state.software.some((s) => s.id === state.selectedSoftwareId)) {
    state.selectedSoftwareId = state.software[0]?.id || '';
  }

  if (state.selectedUserId && !state.users.some((u) => Number(u.UserId) === Number(state.selectedUserId))) {
    state.selectedUserId = 0;
  }

  renderStats();
  await loadFolderData();
  await loadFilesByFolder();
  filesRecursiveToggle.checked = Boolean(state.fileRecursive);
  usersSearchInput.value = state.usersSearchText || '';
  usersStatusFilter.value = state.usersStatusFilter || 'all';
  renderFolders();
  renderFiles();
  renderFilesSummary();
  renderSoftwareCategoryFilter();
  renderAddSoftwareCategorySelect();
  renderShareSoftwareSelect();
  renderSoftwareCards();
  renderCategoryList();
  fillSoftwareForm();
  renderVersions();
  renderRoles();
  renderUsersSummary();
  renderUsersTable();
  fillUserForm();

  if (state.selectedUserId) {
    await loadUserPermissions();
  }
  renderUsersSummary();
  renderPermissions();

  await Promise.all([
    loadWorkflowData(),
    loadShareLinksData(),
    loadMaintenanceData(),
    loadDepartmentData(),
    loadAuditData()
  ]);
  if (!state.selectedDepartmentUserId && state.users.length) {
    state.selectedDepartmentUserId = Number(state.users[0].UserId);
  }
  await Promise.all([
    loadSelectedDepartmentPolicies(),
    loadSelectedUserDepartments()
  ]);
  await loadTokenSessions();
  renderDownloadRequests();
  renderLimitAlerts();
  if (shareStatusFilter) {
    shareStatusFilter.value = state.shareStatusFilter || 'active';
  }
  renderShareLinks();
  renderMaintenanceWindows();
  renderDepartments();
  renderDepartmentPolicies();
  renderUserDepartments();
  renderPermissionAudit();
  renderTokenSessions();
}

async function refreshRealtimeStats() {
  try {
    const stats = await fetchJson('/api/admin/stats');
    state.stats = {
      ...(state.stats || {}),
      ...(stats || {})
    };
    renderStats();
  } catch (_error) {
    // keep last known dashboard data
  }
}

function startRealtimeStatsPolling() {
  if (realtimeStatsTimer) {
    clearInterval(realtimeStatsTimer);
  }
  realtimeStatsTimer = setInterval(refreshRealtimeStats, REALTIME_STATS_INTERVAL_MS);
}

softwareForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const idRaw = document.getElementById('swId').value.trim();
    const name = document.getElementById('swName').value.trim();
    const id = idRaw || slugify(name);

    if (!id || !name) {
      setStatus('Tên phần mềm không được để trống.', true);
      return;
    }

    const payload = {
      id,
      name,
      version: document.getElementById('swVersion').value.trim() || 'latest',
      estimated_size_mb: Number(document.getElementById('swSizeMb').value || 0),
      category: document.getElementById('swCategory').value.trim(),
      icon: document.getElementById('swIcon').value.trim(),
      file_name: document.getElementById('swFileName').value.trim(),
      file_type: document.getElementById('swFileType').value.trim(),
      install_type: document.getElementById('swInstallType').value,
      storage_provider: document.getElementById('swStorageProvider').value,
      storage_path: document.getElementById('swStoragePath').value.trim(),
      storage_url: document.getElementById('swStorageUrl').value.trim(),
      download_limit_per_day: Number(document.getElementById('swLimitGlobal').value || 0),
      per_user_daily_limit: Number(document.getElementById('swLimitUser').value || 0),
      silent_install_command: document.getElementById('swSilent').value.trim(),
      requires_admin: document.getElementById('swRequiresAdmin').value === 'true',
      requires_approval: document.getElementById('swRequiresApproval').value === 'true',
      vendor: document.getElementById('swVendor').value.trim(),
      homepage: document.getElementById('swHomepage').value.trim(),
      description: document.getElementById('swDescription').value.trim(),
      recommendation: {
        min_ram_gb: Number(document.getElementById('swRecRam').value || 0),
        min_disk_gb: Number(document.getElementById('swRecDisk').value || 0),
        min_cpu_cores: Number(document.getElementById('swRecCpu').value || 0),
        note: document.getElementById('swRecNote').value.trim()
      }
    };

    if (idRaw) {
      await fetchJson(`/api/software/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      setStatus(`Đã cập nhật phần mềm ${id}.`, false, true);
    } else {
      await fetchJson('/api/software', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      state.selectedSoftwareId = id;
      setStatus(`Đã tạo phần mềm ${id}.`, false, true);
    }

    await reloadCoreData();
  } catch (error) {
    setStatus(`Lưu phần mềm thất bại: ${error.message}`, true);
  }
});

btnOpenAddSoftware.addEventListener('click', () => {
  addSoftwareForm.reset();
  document.getElementById('addSwSizeMb').value = '0';
  renderIconPreview('addSwIconPreview', '');
  renderAddSoftwareCategorySelect();
  softwareAddModal.classList.remove('hidden');
});

btnOpenCategoryModal.addEventListener('click', () => {
  renderCategoryList();
  categoryNameInput.value = '';
  categoryModal.classList.remove('hidden');
});

btnCloseAddSoftware.addEventListener('click', () => {
  softwareAddModal.classList.add('hidden');
});

btnCloseCategoryModal.addEventListener('click', () => {
  categoryModal.classList.add('hidden');
});

btnCloseSoftwareDetail.addEventListener('click', () => {
  softwareDetailModal.classList.add('hidden');
});

btnDeleteSoftware.addEventListener('click', async () => {
  const item = currentSoftware();
  if (!item) return;

  if (!confirm(`Xóa phần mềm ${item.id}?`)) return;

  try {
    await fetchJson(`/api/software/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
    state.selectedSoftwareId = '';
    softwareDetailModal.classList.add('hidden');
    await reloadCoreData();
    setStatus('Đã xóa phần mềm.', false, true);
  } catch (error) {
    setStatus(`Xóa phần mềm thất bại: ${error.message}`, true);
  }
});

versionForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const item = currentSoftware();
  if (!item) {
    setStatus('Chọn phần mềm trước khi thêm phiên bản.', true);
    return;
  }

  try {
    const payload = {
      version: document.getElementById('verVersion').value.trim(),
      file_name: document.getElementById('verFileName').value.trim(),
      install_type: document.getElementById('verInstallType').value,
      storage_provider: document.getElementById('verStorageProvider').value,
      storage_path: document.getElementById('verStoragePath').value.trim(),
      storage_url: document.getElementById('verStorageUrl').value.trim(),
      release_date: document.getElementById('verReleaseDate').value,
      notes: document.getElementById('verNotes').value.trim()
    };

    await fetchJson(`/api/admin/software/${encodeURIComponent(item.id)}/versions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    versionForm.reset();
    await reloadCoreData();
    setStatus('Đã thêm phiên bản mới.', false, true);
  } catch (error) {
    setStatus(`Thêm phiên bản thất bại: ${error.message}`, true);
  }
});

addSoftwareForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const name = document.getElementById('addSwName').value.trim();
    const id = slugify(name);
    if (!id || !name) {
      setStatus('Tên phần mềm không hợp lệ.', true);
      return;
    }

    const payload = {
      id,
      name,
      version: document.getElementById('addSwVersion').value.trim() || 'latest',
      estimated_size_mb: Number(document.getElementById('addSwSizeMb').value || 0),
      category: document.getElementById('addSwCategory').value,
      icon: document.getElementById('addSwIcon').value.trim(),
      file_name: document.getElementById('addSwFileName').value.trim(),
      install_type: document.getElementById('addSwInstallType').value,
      storage_provider: document.getElementById('addSwStorageProvider').value,
      storage_url: document.getElementById('addSwStorageUrl').value.trim(),
      requires_approval: document.getElementById('addSwRequiresApproval').value === 'true'
    };
    const sourceFiles = Array.from(document.getElementById('addSwSourceFile').files || []);

    const categoryFolder = toCategoryFolderName(payload.category);
    const softwareFolder = buildSoftwareFolderPath(payload.category, payload.name, payload.id);
    payload.storage_path = `installers/${softwareFolder}`;

    await fetchJson('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: categoryFolder })
    });
    await fetchJson('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: softwareFolder })
    });

    if (sourceFiles.length > 0) {
      const stableFiles = await Promise.all(sourceFiles.map((file) => toStableUploadFile(file)));
      const formData = new FormData();
      formData.append('folder', softwareFolder);
      formData.append('id', payload.id);
      formData.append('name', payload.name);
      formData.append('version', payload.version || 'latest');
      formData.append('category', payload.category || 'Khác');
      formData.append('install_type', payload.install_type || 'exe');
      formData.append('estimated_size_mb', String(payload.estimated_size_mb || 0));
      formData.append('requires_approval', payload.requires_approval ? 'true' : 'false');
      formData.append('storage_provider', 'local');
      if (payload.file_name) {
        formData.append('file_name', payload.file_name);
      }
      stableFiles.forEach((file) => {
        formData.append('installers', file, file.name);
      });
      addSwUploadProgressWrap.classList.remove('hidden');
      addSwUploadProgressBar.style.width = '0%';
      addSwUploadProgressText.textContent = '0%';
      await uploadFormDataWithProgress('/api/software/upload', formData, (percent) => {
        addSwUploadProgressBar.style.width = `${percent}%`;
        addSwUploadProgressText.textContent = `${percent}%`;
      });
      addSwUploadProgressBar.style.width = '100%';
      addSwUploadProgressText.textContent = '100%';
    } else {
      await fetchJson('/api/software', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    state.selectedSoftwareId = id;
    softwareAddModal.classList.add('hidden');
    await reloadCoreData();
    if (sourceFiles.length > 0) {
      setStatus(`Đã tạo phần mềm ${id} và tải lên ${sourceFiles.length} file vào kho lưu trữ.`, false, true);
    } else {
      setStatus(`Đã tạo phần mềm ${id} và thư mục lưu trữ. Bạn có thể copy bộ cài vào thư mục này trên server.`, false, true);
    }
  } catch (error) {
    setStatus(normalizeUploadErrorMessage(error, 'Tạo phần mềm thất bại'), true);
  } finally {
    setTimeout(() => {
      addSwUploadProgressWrap.classList.add('hidden');
      addSwUploadProgressBar.style.width = '0%';
      addSwUploadProgressText.textContent = '0%';
    }, 450);
  }
});

document.getElementById('addSwSourceFile').addEventListener('change', (event) => {
  const sizeMb = calcTotalSizeMbFromFiles(event.target?.files);
  document.getElementById('addSwSizeMb').value = String(sizeMb || 0);
});

document.getElementById('swIcon').addEventListener('input', (event) => {
  renderIconPreview('swIconPreview', event.target.value || '');
});

document.getElementById('addSwIcon').addEventListener('input', (event) => {
  renderIconPreview('addSwIconPreview', event.target.value || '');
});

document.getElementById('swIconFile').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    setStatus('Đang tải icon lên server...');
    const iconPath = await uploadIconFile(file);
    document.getElementById('swIcon').value = iconPath;
    renderIconPreview('swIconPreview', iconPath);
    setStatus('Đã tải icon lên server.', false, true);
  } catch (error) {
    setStatus(`Upload icon thất bại: ${error.message}`, true, true);
  } finally {
    event.target.value = '';
  }
});

document.getElementById('addSwIconFile').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    setStatus('Đang tải icon lên server...');
    const iconPath = await uploadIconFile(file);
    document.getElementById('addSwIcon').value = iconPath;
    renderIconPreview('addSwIconPreview', iconPath);
    setStatus('Đã tải icon lên server.', false, true);
  } catch (error) {
    setStatus(`Upload icon thất bại: ${error.message}`, true, true);
  } finally {
    event.target.value = '';
  }
});

categoryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const raw = String(categoryNameInput.value || '').trim();
  if (!raw) {
    setStatus('Nhập tên danh mục trước khi thêm.', true, true);
    return;
  }

  const category = normalizeCategory(raw);
  const existing = getSoftwareCategoryStats().map((x) => x.name);
  if (existing.includes(category)) {
    setStatus(`Danh mục "${category}" đã tồn tại.`, true, true);
    return;
  }

  try {
    await fetchJson('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: toCategoryFolderName(category) })
    });

    state.customCategories = [...(state.customCategories || []), category]
      .filter((x, idx, arr) => arr.indexOf(x) === idx)
      .sort((a, b) => a.localeCompare(b, 'vi'));
    saveCustomCategories();
    renderSoftwareCategoryFilter();
    renderAddSoftwareCategorySelect();
    renderCategoryList();
    categoryNameInput.value = '';
    setStatus(`Đã thêm danh mục "${category}" và tạo thư mục lưu trữ.`, false, true);
  } catch (error) {
    setStatus(`Thêm danh mục thất bại: ${error.message}`, true, true);
  }
});

btnNewUser.addEventListener('click', () => {
  state.selectedUserId = 0;
  fillUserForm();
  renderUsersSummary();
  renderUsersTable();
  renderPermissions();
});

usersSearchInput.addEventListener('input', (event) => {
  state.usersSearchText = event.target.value || '';
  renderUsersTable();
});

usersStatusFilter.addEventListener('change', (event) => {
  state.usersStatusFilter = event.target.value || 'all';
  renderUsersTable();
});

userForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const userId = Number(document.getElementById('userId').value || 0);
    const payload = {
      username: document.getElementById('userUsername').value.trim(),
      fullName: document.getElementById('userFullName').value.trim(),
      avatarUrl: userAvatarUrlInput.value.trim(),
      avatarPosX: clampPercent(userAvatarPosXInput?.value, 50),
      avatarPosY: clampPercent(userAvatarPosYInput?.value, 50),
      avatarZoom: clampZoom(userAvatarZoomInput?.value, 1.35),
      roleCode: document.getElementById('userRole').value,
      isActive: document.getElementById('userActive').value === 'true',
      password: document.getElementById('userPassword').value
    };

    if (!payload.username) {
      setStatus('Username không được để trống.', true);
      return;
    }

    if (userId) {
      await fetchJson(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      state.selectedUserId = userId;
      setStatus('Đã cập nhật người dùng.');
    } else {
      if (!payload.password) {
        setStatus('Mật khẩu là bắt buộc khi tạo user.', true);
        return;
      }

      await fetchJson('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      setStatus('Đã tạo người dùng mới.');
    }

    await reloadCoreData();
  } catch (error) {
    setStatus(`Lưu user thất bại: ${error.message}`, true);
  }
});

userAvatarUrlInput?.addEventListener('input', (event) => {
  renderIconPreview('userAvatarPreview', event.target.value || '');
  updateAvatarPreviewScale();
});

btnResetAvatarPosition?.addEventListener('click', () => {
  setUserAvatarPosition(50, 50);
});
btnAvatarZoomOut?.addEventListener('click', () => {
  setUserAvatarZoom(clampZoom(userAvatarZoomInput?.value, 1.35) - 0.1);
});
btnAvatarZoomIn?.addEventListener('click', () => {
  setUserAvatarZoom(clampZoom(userAvatarZoomInput?.value, 1.35) + 0.1);
});

userAvatarPreview?.addEventListener('mousedown', startAvatarDrag);
userAvatarPreview?.addEventListener('dragstart', (event) => event.preventDefault());
userAvatarPreview?.addEventListener('load', updateAvatarPreviewScale);
userAvatarPreview?.addEventListener('wheel', (event) => {
  event.preventDefault();
  const current = clampZoom(userAvatarZoomInput?.value, 1.35);
  const delta = event.deltaY < 0 ? 0.08 : -0.08;
  setUserAvatarZoom(current + delta);
}, { passive: false });
window.addEventListener('mousemove', moveAvatarDrag);
window.addEventListener('mouseup', endAvatarDrag);
userAvatarPreview?.addEventListener('touchstart', startAvatarDrag, { passive: false });
window.addEventListener('touchmove', moveAvatarDrag, { passive: false });
window.addEventListener('touchend', endAvatarDrag);

userAvatarFileInput?.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    setStatus('Đang tải ảnh đại diện lên server...');
    const avatarPath = await uploadUserAvatarFile(file);
    userAvatarUrlInput.value = avatarPath;
    setUserAvatarPosition(50, 50);
    renderIconPreview('userAvatarPreview', avatarPath);
    setStatus('Đã tải ảnh đại diện.', false, true);
  } catch (error) {
    setStatus(`Upload avatar thất bại: ${error.message}`, true, true);
  } finally {
    event.target.value = '';
  }
});

btnDeleteUser.addEventListener('click', async () => {
  const userId = Number(document.getElementById('userId').value || 0);
  if (!userId) {
    setStatus('Chọn tài khoản trước khi xóa.', true, true);
    return;
  }

  if (Number(state.currentUser?.userId || 0) === userId) {
    setStatus('Không thể tự xóa tài khoản đang đăng nhập.', true, true);
    return;
  }

  const user = state.users.find((u) => Number(u.UserId) === userId);
  const name = user?.Username || `ID ${userId}`;
  if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản "${name}"?`)) {
    return;
  }

  try {
    await fetchJson(`/api/admin/users/${userId}`, { method: 'DELETE' });
    if (Number(state.selectedDepartmentUserId || 0) === userId) {
      state.selectedDepartmentUserId = 0;
    }
    state.selectedUserId = 0;
    await reloadCoreData();
    fillUserForm();
    setStatus(`Đã xóa tài khoản "${name}".`, false, true);
  } catch (error) {
    setStatus(`Xóa tài khoản thất bại: ${error.message}`, true, true);
  }
});

btnSavePermissions.addEventListener('click', async () => {
  if (!state.selectedUserId) {
    setStatus('Chọn user trước khi lưu phân quyền.', true);
    return;
  }

  try {
    const rows = Array.from(permissionsBox.querySelectorAll('tr[data-permission-software-id]'));
    const permissions = rows.map((row) => {
      const softwareId = row.dataset.permissionSoftwareId;
      return {
        softwareId,
        canView: row.querySelector('.perm-view').checked,
        canDownload: row.querySelector('.perm-download').checked,
        maxDownloadsPerDay: Number(row.querySelector('.perm-limit').value || 0)
      };
    });

    await fetchJson(`/api/admin/users/${state.selectedUserId}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions, actorName: 'admin-ui' })
    });

    await loadUserPermissions();
    renderPermissions();
    setStatus('Đã lưu phân quyền cho user.');
  } catch (error) {
    setStatus(`Lưu phân quyền thất bại: ${error.message}`, true);
  }
});

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  uploadMsg.textContent = 'Đang upload...';
  setStatus('Đang upload bộ cài...');
  uploadProgressWrap.classList.remove('hidden');
  uploadProgressBar.style.width = '0%';
  uploadProgressText.textContent = '0%';

  try {
    const fileInput = uploadForm.querySelector('input[name="installers"]');
    const sourceFiles = Array.from(fileInput?.files || []);
    if (!sourceFiles.length) {
      throw new Error('Vui lòng chọn ít nhất 1 file installer trước khi upload.');
    }
    const stableFiles = await Promise.all(sourceFiles.map((file) => toStableUploadFile(file)));
    const formData = new FormData();
    const folderValue = String(uploadForm.querySelector('select[name="folder"]')?.value || '').trim();
    const nameValue = String(uploadForm.querySelector('input[name="name"]')?.value || '').trim();
    const categoryValue = String(uploadForm.querySelector('input[name="category"]')?.value || '').trim();
    const expectedChecksumValue = String(uploadForm.querySelector('input[name="expected_checksum"]')?.value || '').trim();
    if (folderValue) formData.append('folder', folderValue);
    if (nameValue) formData.append('name', nameValue);
    if (categoryValue) formData.append('category', categoryValue);
    if (expectedChecksumValue) formData.append('expected_checksum', expectedChecksumValue);
    stableFiles.forEach((file) => {
      formData.append('installers', file, file.name);
    });
    await uploadFormDataWithProgress('/api/software/upload', formData, (percent) => {
      uploadProgressBar.style.width = `${percent}%`;
      uploadProgressText.textContent = `${percent}%`;
    });
    uploadProgressBar.style.width = '100%';
    uploadProgressText.textContent = '100%';
    uploadForm.reset();
    uploadFolderSelect.value = state.selectedFolder || '';
    uploadMsg.textContent = 'Upload thành công.';
    await reloadCoreData();
    setStatus('Upload bộ cài thành công.', false, true);
  } catch (error) {
    uploadMsg.textContent = normalizeUploadErrorMessage(error, 'Upload thất bại');
    setStatus(uploadMsg.textContent, true, true);
  } finally {
    setTimeout(() => {
      uploadProgressWrap.classList.add('hidden');
      uploadProgressBar.style.width = '0%';
      uploadProgressText.textContent = '0%';
    }, 450);
  }
});

uploadFolderSelect.addEventListener('change', async (event) => {
  state.selectedFolder = event.target.value || '';
  await loadFilesByFolder();
  renderFolders();
  renderFiles();
  renderFilesSummary();
});

folderForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const folderPath = (folderPathInput.value || '').trim();
  if (!folderPath) {
    setStatus('Nhập tên thư mục cần tạo.', true);
    return;
  }

  try {
    await fetchJson('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: folderPath })
    });
    folderPathInput.value = '';
    await loadFolderData();
    await loadFilesByFolder();
    renderFolders();
    renderFiles();
    renderFilesSummary();
    setStatus(`Đã tạo thư mục ${folderPath}.`);
  } catch (error) {
    setStatus(`Tạo thư mục thất bại: ${error.message}`, true);
  }
});

filesSearchInput.addEventListener('input', (event) => {
  state.fileSearchText = event.target.value || '';
  renderFiles();
});

filesRecursiveToggle.addEventListener('change', async (event) => {
  state.fileRecursive = Boolean(event.target.checked);
  await loadFilesByFolder();
  renderFiles();
  renderFilesSummary();
});

workflowStatusFilter.addEventListener('change', async (event) => {
  state.workflowStatusFilter = event.target.value || '';
  await loadWorkflowData();
  renderDownloadRequests();
  renderLimitAlerts();
});

btnReloadWorkflow.addEventListener('click', async () => {
  try {
    await loadWorkflowData();
    renderDownloadRequests();
    renderLimitAlerts();
    setStatus('Đã làm mới workflow.');
  } catch (error) {
    setStatus(`Làm mới workflow thất bại: ${error.message}`, true);
  }
});

shareStatusFilter?.addEventListener('change', async (event) => {
  state.shareStatusFilter = event.target.value || 'active';
  await loadShareLinksData();
  renderShareLinks();
});

btnReloadShareLinks?.addEventListener('click', async () => {
  try {
    await loadShareLinksData();
    renderShareLinks();
    setStatus('Đã làm mới danh sách link tạm.');
  } catch (error) {
    setStatus(`Làm mới link tạm thất bại: ${error.message}`, true);
  }
});

shareLinkForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const softwareId = String(shareSoftwareId?.value || '').trim();
    if (!softwareId) {
      setStatus('Chọn phần mềm trước khi tạo link tạm.', true, true);
      return;
    }
    const payload = {
      softwareId,
      expiresMinutes: Number(document.getElementById('shareExpiresMinutes')?.value || 120),
      maxDownloads: Number(document.getElementById('shareMaxDownloads')?.value || 1),
      note: String(document.getElementById('shareNote')?.value || '').trim()
    };
    const created = await fetchJson('/api/admin/share-links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    await loadShareLinksData();
    renderShareLinks();
    if (created.shareId) {
      state.shareLinkSecrets[String(created.shareId)] = {
        shareUrl: String(created.shareUrl || ''),
        qrImageUrl: String(created.qrImageUrl || '')
      };
    }
    openShareLinkModal({
      shareUrl: created.shareUrl || '',
      qrImageUrl: created.qrImageUrl || ''
    });
    setStatus('Đã tạo link tải tạm.', false, true);
  } catch (error) {
    setStatus(`Tạo link tạm thất bại: ${error.message}`, true, true);
  }
});

shareLinksBox?.addEventListener('click', async (event) => {
  const viewBtn = event.target.closest('[data-share-view]');
  if (viewBtn) {
    const shareId = Number(viewBtn.getAttribute('data-share-view') || 0);
    const row = state.shareLinks.find((x) => Number(x.ShareId) === shareId);
    if (!row) return;
    const secret = state.shareLinkSecrets[String(shareId)] || {};
    const shareUrl = String(secret.shareUrl || '');
    const qrImageUrl = String(secret.qrImageUrl || '');
    openShareLinkModal({
      shareUrl,
      qrImageUrl
    });
    if (!shareUrl) {
      setStatus('Vì bảo mật hệ thống chỉ lưu token hash nên không thể xem lại full URL của link cũ. Hãy tạo link mới nếu cần gửi lại.', false, true);
    }
    return;
  }

  const revokeBtn = event.target.closest('[data-share-revoke]');
  if (!revokeBtn) return;
  const shareId = Number(revokeBtn.getAttribute('data-share-revoke') || 0);
  if (!shareId) return;
  if (!confirm(`Thu hồi link tạm #${shareId}?`)) return;
  try {
    await fetchJson(`/api/admin/share-links/${shareId}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'revoked-from-admin-ui' })
    });
    await loadShareLinksData();
    renderShareLinks();
    setStatus(`Đã thu hồi link #${shareId}.`, false, true);
  } catch (error) {
    setStatus(`Thu hồi link thất bại: ${error.message}`, true, true);
  }
});

maintenanceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await fetchJson('/api/admin/maintenance-windows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        windowName: document.getElementById('mtName').value.trim(),
        daysOfWeek: document.getElementById('mtDays').value.trim(),
        startMinute: Number(document.getElementById('mtStartMinute').value || 0),
        endMinute: Number(document.getElementById('mtEndMinute').value || 0)
      })
    });
    maintenanceForm.reset();
    await loadMaintenanceData();
    renderMaintenanceWindows();
    setStatus('Đã tạo lịch bảo trì.');
  } catch (error) {
    setStatus(`Tạo lịch bảo trì thất bại: ${error.message}`, true);
  }
});

departmentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await fetchJson('/api/admin/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        departmentCode: document.getElementById('depCodeInput').value.trim(),
        departmentName: document.getElementById('depNameInput').value.trim()
      })
    });
    departmentForm.reset();
    await loadDepartmentData();
    await loadSelectedDepartmentPolicies();
    renderDepartments();
    renderDepartmentPolicies();
    setStatus('Đã tạo phòng ban.');
  } catch (error) {
    setStatus(`Tạo phòng ban thất bại: ${error.message}`, true);
  }
});

btnSaveDepartmentPolicies.addEventListener('click', async () => {
  if (!state.selectedDepartmentId) {
    setStatus('Chọn phòng ban trước khi lưu policy.', true);
    return;
  }
  try {
    const rows = Array.from(departmentPoliciesBox.querySelectorAll('tr[data-dep-policy-software-id]'));
    const policies = rows.map((row) => ({
      softwareId: row.dataset.depPolicySoftwareId,
      canView: row.querySelector('.dep-can-view').checked,
      canDownload: row.querySelector('.dep-can-download').checked,
      maxDownloadsPerDay: Number(row.querySelector('.dep-limit').value || 0),
      requiresApproval: row.querySelector('.dep-need-approve').checked
    }));
    await fetchJson(`/api/admin/departments/${state.selectedDepartmentId}/policies`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ policies })
    });
    await loadSelectedDepartmentPolicies();
    renderDepartmentPolicies();
    setStatus('Đã lưu policy phòng ban.');
  } catch (error) {
    setStatus(`Lưu policy phòng ban thất bại: ${error.message}`, true);
  }
});

userDepartmentUserSelect.addEventListener('change', async (event) => {
  state.selectedDepartmentUserId = Number(event.target.value || 0);
  await loadSelectedUserDepartments();
  renderUserDepartments();
});

btnSaveUserDepartments.addEventListener('click', async () => {
  if (!state.selectedDepartmentUserId) {
    setStatus('Chọn user trước khi gán phòng ban.', true);
    return;
  }
  try {
    const checks = Array.from(userDepartmentsBox.querySelectorAll('input.user-dep-check:checked'));
    const departmentIds = checks.map((c) => Number(c.dataset.userDepId || 0)).filter((x) => x > 0);
    await fetchJson(`/api/admin/users/${state.selectedDepartmentUserId}/departments`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ departmentIds })
    });
    await loadSelectedUserDepartments();
    renderUserDepartments();
    setStatus('Đã cập nhật phòng ban cho user.');
  } catch (error) {
    setStatus(`Lưu phòng ban user thất bại: ${error.message}`, true);
  }
});

btnReloadAudit.addEventListener('click', async () => {
  try {
    await loadAuditData();
    renderPermissionAudit();
    setStatus('Đã làm mới audit log.');
  } catch (error) {
    setStatus(`Làm mới audit log thất bại: ${error.message}`, true);
  }
});

tokenStatusFilter?.addEventListener('change', async (event) => {
  state.tokenStatusFilter = event.target.value || 'active';
  await loadTokenSessions();
  renderTokenSessions();
});

tokenUsernameFilter?.addEventListener('input', async (event) => {
  state.tokenUsernameFilter = String(event.target.value || '').trim();
  await loadTokenSessions();
  renderTokenSessions();
});

btnReloadTokens?.addEventListener('click', async () => {
  try {
    await loadTokenSessions();
    renderTokenSessions();
    setStatus('Đã làm mới danh sách token.');
  } catch (error) {
    setStatus(`Làm mới token thất bại: ${error.message}`, true);
  }
});

tokenSessionsBox?.addEventListener('click', async (event) => {
  const viewSessionBtn = event.target.closest('[data-token-view-session]');
  if (viewSessionBtn) {
    const value = String(viewSessionBtn.getAttribute('data-token-view-session') || '').trim();
    if (value) openTokenValueModal('Session ID', value);
    return;
  }

  const viewJtiBtn = event.target.closest('[data-token-view-jti]');
  if (viewJtiBtn) {
    const value = String(viewJtiBtn.getAttribute('data-token-view-jti') || '').trim();
    if (value) openTokenValueModal('Token JTI', value);
    return;
  }

  const btn = event.target.closest('[data-token-revoke]');
  if (!btn) return;
  const sessionId = String(btn.getAttribute('data-token-revoke') || '').trim();
  if (!sessionId) return;
  if (!confirm(`Block ngay session ${sessionId}?`)) return;

  try {
    await fetchJson(`/api/admin/tokens/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'blocked-from-admin-ui' })
    });
    await loadTokenSessions();
    renderTokenSessions();
    setStatus('Đã block token/session ngay lập tức.', false, true);
  } catch (error) {
    setStatus(`Block token thất bại: ${error.message}`, true, true);
  }
});

btnCloseTokenValueModal?.addEventListener('click', closeTokenValueModal);
tokenValueModal?.addEventListener('click', (event) => {
  if (event.target === tokenValueModal) {
    closeTokenValueModal();
  }
});
btnCopyTokenValue?.addEventListener('click', async () => {
  const value = String(tokenValueText?.value || '');
  if (!value) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    } else {
      tokenValueText.focus();
      tokenValueText.select();
      document.execCommand('copy');
    }
    setStatus('Đã copy vào clipboard.', false, true);
  } catch (error) {
    setStatus(`Copy thất bại: ${error.message}`, true, true);
  }
});

btnCloseShareLinkModal?.addEventListener('click', closeShareLinkModal);
shareLinkModal?.addEventListener('click', (event) => {
  if (event.target === shareLinkModal) {
    closeShareLinkModal();
  }
});
btnCopyShareLink?.addEventListener('click', async () => {
  const value = String(shareLinkValue?.value || '').trim();
  if (!value) {
    setStatus('Không có link đầy đủ để copy. Hãy tạo link mới để lấy URL.', true, true);
    return;
  }
  try {
    await navigator.clipboard.writeText(value);
    setStatus('Đã copy link tạm.', false, true);
  } catch (error) {
    setStatus(`Copy link thất bại: ${error.message}`, true, true);
  }
});
btnOpenShareLink?.addEventListener('click', () => {
  const value = String(shareLinkValue?.value || '').trim();
  if (!value) {
    setStatus('Không có link để mở.', true, true);
    return;
  }
  window.open(value, '_blank');
});

btnScan.addEventListener('click', async () => {
  btnScan.disabled = true;
  setStatus('Đang scan thư mục installers...');
  try {
    await fetchJson('/api/software/scan', { method: 'POST' });
    await reloadCoreData();
    setStatus('Scan thành công.');
  } catch (error) {
    setStatus(`Scan thất bại: ${error.message}`, true);
  } finally {
    btnScan.disabled = false;
  }
});

btnRefresh.addEventListener('click', async () => {
  try {
    setStatus('Đang tải dữ liệu...');
    await reloadCoreData();
    setStatus('Đã làm mới dữ liệu.');
  } catch (error) {
    setStatus(`Làm mới thất bại: ${error.message}`, true);
  }
});

document.querySelectorAll('.menu-btn').forEach((btn) => {
  btn.addEventListener('click', () => openTab(btn.dataset.tab));
});

softwareSubtabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    openSoftwareSubtab(btn.dataset.softwareSubtab);
  });
});

btnToggleSidebar.addEventListener('click', () => {
  const next = !document.body.classList.contains('sidebar-collapsed');
  setSidebarCollapsed(next);
});

btnLogout.addEventListener('click', async () => {
  try {
    await fetchJson('/api/auth/logout', { method: 'POST' });
  } catch (_error) {
    // Ignore and continue logout client-side.
  }
  redirectToLogin('Đã đăng xuất.');
});

btnChangePassword.addEventListener('click', () => {
  changePasswordForm.reset();
  changePasswordModal.classList.remove('hidden');
});

btnCloseChangePassword.addEventListener('click', () => {
  changePasswordModal.classList.add('hidden');
});

changePasswordModal.addEventListener('click', (event) => {
  if (event.target === changePasswordModal) {
    changePasswordModal.classList.add('hidden');
  }
});

changePasswordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const currentPassword = document.getElementById('currentPasswordInput').value;
  const newPassword = document.getElementById('newPasswordInput').value;
  const confirmPassword = document.getElementById('confirmPasswordInput').value;

  if (!currentPassword || !newPassword || !confirmPassword) {
    setStatus('Vui lòng nhập đủ thông tin đổi mật khẩu.', true, true);
    return;
  }
  if (newPassword.length < 6) {
    setStatus('Mật khẩu mới tối thiểu 6 ký tự.', true, true);
    return;
  }
  if (newPassword !== confirmPassword) {
    setStatus('Xác nhận mật khẩu không khớp.', true, true);
    return;
  }

  try {
    await fetchJson('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
    });
    changePasswordModal.classList.add('hidden');
    setStatus('Đổi mật khẩu thành công.', false, true);
  } catch (error) {
    setStatus(`Đổi mật khẩu thất bại: ${error.message}`, true, true);
  }
});

softwareSearchInput.addEventListener('input', (event) => {
  state.softwareSearchText = event.target.value || '';
  renderSoftwareCards();
});

softwareCategoryFilter.addEventListener('change', (event) => {
  state.softwareCategoryFilter = event.target.value || 'all';
  renderSoftwareCards();
});

softwareDetailModal.addEventListener('click', (event) => {
  if (event.target === softwareDetailModal) {
    softwareDetailModal.classList.add('hidden');
  }
});

softwareAddModal.addEventListener('click', (event) => {
  if (event.target === softwareAddModal) {
    softwareAddModal.classList.add('hidden');
  }
});

categoryModal.addEventListener('click', (event) => {
  if (event.target === categoryModal) {
    categoryModal.classList.add('hidden');
  }
});

(async () => {
  try {
    initSidebarState();
    renderIconPreview('swIconPreview', '');
    renderIconPreview('addSwIconPreview', '');
    applyUserAvatarFrame();
    loadCustomCategories();
    const ok = await ensureAuthenticatedAdmin();
    if (!ok) return;
    ensureTokenCountdownTicker();
    openTab('dashboard');
    await reloadCoreData();
    startRealtimeStatsPolling();
    setStatus('Đã tải dữ liệu admin.');
  } catch (error) {
    setStatus(`Không tải được dữ liệu: ${error.message}`, true);
  }
})();

window.addEventListener('beforeunload', () => {
  if (realtimeStatsTimer) {
    clearInterval(realtimeStatsTimer);
    realtimeStatsTimer = null;
  }
  if (tokenCountdownTimer) {
    clearInterval(tokenCountdownTimer);
    tokenCountdownTimer = null;
  }
});
