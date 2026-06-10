// src/utils/api.js
const BASE = '/api';

function getToken() {
  return localStorage.getItem('spotflow_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Auth
  login:    (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  me:       ()     => request('/auth/me'),

  // Slots
  slots:        (floor) => request(`/slots${floor ? `?floor=${floor}` : ''}`),
  slotPrice:    (id, startTime, endTime) =>
    request(`/slots/${id}/price?startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`),
  updateSlotStatus: (id, status) =>
    request(`/slots/${id}/status`, { method: 'PATCH', body: { status } }),

  // Bookings
  myBookings:    ()    => request('/bookings'),
  booking:       (id)  => request(`/bookings/${id}`),
  createBooking: (body)=> request('/bookings', { method: 'POST', body }),
  cancelBooking: (id)  => request(`/bookings/${id}/cancel`, { method: 'PATCH' }),

  // Admin
  adminStats:    ()    => request('/admin/stats'),
  adminBookings: ()    => request('/admin/bookings'),
  adminSlots:    ()    => request('/admin/slots'),
};
