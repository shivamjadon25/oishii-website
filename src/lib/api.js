export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
);

const TOKEN_KEY = 'oishii_auth_token_v1';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `Could not reach the server (${API_URL}). If it's hosted on Render, it may be waking up — please wait 15–30 seconds and try again.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function fetchMenu() {
  return request('/api/menu');
}

export function googleSignIn(credential) {
  return request('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
}

export function requestOtp(phone) {
  return request('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export function verifyOtp(phone, code) {
  return request('/api/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

export function fetchMe() {
  return request('/api/me');
}

export function updateMe(payload) {
  return request('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function addAddress(payload) {
  return request('/api/me/addresses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAddress(addressId, payload) {
  return request(`/api/me/addresses/${encodeURIComponent(addressId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAddress(addressId) {
  return request(`/api/me/addresses/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
  });
}

export function fetchMyOrders() {
  return request('/api/me/orders');
}

export function placeOrder(payload) {
  return request('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchTrackedOrder(orderId) {
  return request(`/api/orders/track/${encodeURIComponent(orderId)}`);
}
