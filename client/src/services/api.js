const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('voyageflow_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('voyageflow_token', token);
  } else {
    localStorage.removeItem('voyageflow_token');
  }
}

async function request(path, { method = 'GET', body, params } = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers = {};
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url.pathname + url.search, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  forgotPassword: (payload) => request('/auth/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (payload) => request('/auth/reset-password', { method: 'POST', body: payload }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) => request('/auth/password', { method: 'PUT', body: payload }),

  // Destinations
  getDestinations: (params) => request('/destinations', { params }),
  getDestination: (id) => request(`/destinations/${id}`),
  createDestination: (payload) => request('/destinations', { method: 'POST', body: payload }),
  updateDestination: (id, payload) => request(`/destinations/${id}`, { method: 'PUT', body: payload }),
  deleteDestination: (id) => request(`/destinations/${id}`, { method: 'DELETE' }),
  getSavedDestinations: () => request('/destinations/saved'),
  toggleSavedDestination: (id) => request(`/destinations/${id}/save`, { method: 'POST' }),

  // Packages
  getPackages: (params) => request('/packages', { params }),
  getPackage: (id) => request(`/packages/${id}`),
  checkAvailability: (id, params) => request(`/packages/${id}/availability`, { params }),
  createPackage: (payload) => request('/packages', { method: 'POST', body: payload }),
  updatePackage: (id, payload) => request(`/packages/${id}`, { method: 'PUT', body: payload }),
  deletePackage: (id) => request(`/packages/${id}`, { method: 'DELETE' }),

  // Trips & Itinerary
  getTrips: () => request('/trips'),
  getTrip: (id) => request(`/trips/${id}`),
  createTrip: (payload) => request('/trips', { method: 'POST', body: payload }),
  updateTrip: (id, payload) => request(`/trips/${id}`, { method: 'PUT', body: payload }),
  deleteTrip: (id) => request(`/trips/${id}`, { method: 'DELETE' }),
  addItineraryItem: (tripId, payload) => request(`/trips/${tripId}/items`, { method: 'POST', body: payload }),
  updateItineraryItem: (tripId, itemId, payload) =>
    request(`/trips/${tripId}/items/${itemId}`, { method: 'PUT', body: payload }),
  reorderItineraryItems: (tripId, items) =>
    request(`/trips/${tripId}/items/reorder`, { method: 'PUT', body: { items } }),
  deleteItineraryItem: (tripId, itemId) =>
    request(`/trips/${tripId}/items/${itemId}`, { method: 'DELETE' }),

  // Bookings & Mock Payment
  getBookings: (params) => request('/bookings', { params }),
  getBooking: (id) => request(`/bookings/${id}`),
  createBooking: (payload) => request('/bookings', { method: 'POST', body: payload }),
  simulatePayment: (id, payload) => request(`/bookings/${id}/pay`, { method: 'POST', body: payload }),
  updateBookingStatus: (id, payload) => request(`/bookings/${id}/status`, { method: 'PATCH', body: payload }),

  // Reviews
  getReviews: (params) => request('/reviews', { params }),
  createReview: (payload) => request('/reviews', { method: 'POST', body: payload }),
  deleteReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),

  // Admin
  getAdminReports: () => request('/admin/reports'),
  getAdminUsers: (params) => request('/admin/users', { params }),
  updateAdminUser: (id, payload) => request(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
};
