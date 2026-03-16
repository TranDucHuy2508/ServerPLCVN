const { ValidationError } = require('./errors');

function cleanString(value) {
  return String(value ?? '').trim();
}

function requireNonEmptyString(value, fieldName, maxLength = 255) {
  const text = cleanString(value);
  if (!text) {
    throw new ValidationError(`${fieldName} is required`, { field: fieldName });
  }
  if (text.length > maxLength) {
    throw new ValidationError(`${fieldName} is too long`, { field: fieldName, maxLength });
  }
  return text;
}

function optionalString(value, fieldName, maxLength = 255) {
  const text = cleanString(value);
  if (!text) return '';
  if (text.length > maxLength) {
    throw new ValidationError(`${fieldName} is too long`, { field: fieldName, maxLength });
  }
  return text;
}

function parsePositiveInt(value, fieldName) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new ValidationError(`${fieldName} invalid`, { field: fieldName });
  }
  return Math.floor(parsed);
}

function optionalPercent(value, fieldName, fallback = 50) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new ValidationError(`${fieldName} invalid`, { field: fieldName });
  }
  return Math.max(0, Math.min(100, Math.round(n)));
}

function optionalZoom(value, fieldName, fallback = 1.35) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new ValidationError(`${fieldName} invalid`, { field: fieldName });
  }
  return Math.max(0.6, Math.min(2.4, Number(n.toFixed(2))));
}

function validateLoginBody(body) {
  return {
    username: requireNonEmptyString(body?.username, 'username', 120),
    password: requireNonEmptyString(body?.password, 'password', 300)
  };
}

function validateCreateUserBody(body) {
  return {
    username: requireNonEmptyString(body?.username, 'username', 120),
    password: requireNonEmptyString(body?.password, 'password', 300),
    fullName: optionalString(body?.fullName, 'fullName', 200),
    avatarUrl: optionalString(body?.avatarUrl, 'avatarUrl', 500),
    avatarPosX: optionalPercent(body?.avatarPosX, 'avatarPosX', 50),
    avatarPosY: optionalPercent(body?.avatarPosY, 'avatarPosY', 50),
    avatarZoom: optionalZoom(body?.avatarZoom, 'avatarZoom', 1.35),
    roleCode: requireNonEmptyString(body?.roleCode, 'roleCode', 50),
    isActive: body?.isActive !== false
  };
}

function validateUpdateUserBody(body) {
  const roleCode = requireNonEmptyString(body?.roleCode, 'roleCode', 50);
  const password = cleanString(body?.password);
  if (password && password.length > 300) {
    throw new ValidationError('password is too long', { field: 'password', maxLength: 300 });
  }
  return {
    fullName: optionalString(body?.fullName, 'fullName', 200),
    avatarUrl: optionalString(body?.avatarUrl, 'avatarUrl', 500),
    avatarPosX: optionalPercent(body?.avatarPosX, 'avatarPosX', 50),
    avatarPosY: optionalPercent(body?.avatarPosY, 'avatarPosY', 50),
    avatarZoom: optionalZoom(body?.avatarZoom, 'avatarZoom', 1.35),
    roleCode,
    isActive: body?.isActive !== false,
    password
  };
}

function validatePermissionsPayload(body, toInt) {
  const payload = Array.isArray(body?.permissions) ? body.permissions : [];
  return payload
    .filter((item) => item && item.softwareId)
    .map((item) => ({
      softwareId: String(item.softwareId).trim(),
      canView: Boolean(item.canView),
      canDownload: Boolean(item.canDownload),
      maxDownloadsPerDay: toInt(item.maxDownloadsPerDay, 0)
    }))
    .filter((item) => item.softwareId);
}

function validateSoftwareUpsertBody(body, options = {}) {
  const payload = body || {};
  const requireIdentity = options.requireIdentity !== false;
  const hasId = cleanString(payload.id).length > 0;
  const hasName = cleanString(payload.name).length > 0;
  if (requireIdentity && !hasId && !hasName) {
    throw new ValidationError('id or name is required');
  }
  return payload;
}

function validateVersionCreateBody(body) {
  const payload = body || {};
  const version = requireNonEmptyString(payload.version, 'version', 64);
  return {
    ...payload,
    version
  };
}

module.exports = {
  parsePositiveInt,
  validateLoginBody,
  validateCreateUserBody,
  validateUpdateUserBody,
  validatePermissionsPayload,
  validateSoftwareUpsertBody,
  validateVersionCreateBody
};
