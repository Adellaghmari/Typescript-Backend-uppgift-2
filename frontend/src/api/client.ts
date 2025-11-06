const API_BASE = '/api';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  register: (name: string, email: string, password: string) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request('/auth/logout', {
      method: 'POST',
    }),

  getCurrentUser: () => request('/auth/me'),

  // Properties
  getProperties: () => request<Property[]>('/properties'),

  getProperty: (id: number) => request<Property>(`/properties/${id}`),

  createProperty: (property: {
    name: string;
    description: string;
    location: string;
    pricePerNight: number;
    availability?: number;
  }) =>
    request<Property>('/properties', {
      method: 'POST',
      body: JSON.stringify(property),
    }),

  updateProperty: (id: number, property: {
    name?: string;
    description?: string;
    location?: string;
    pricePerNight?: number;
    availability?: number;
  }) =>
    request<Property>(`/properties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(property),
    }),

  deleteProperty: (id: number) =>
    request(`/properties/${id}`, {
      method: 'DELETE',
    }),

  // Bookings
  getBookings: () => request<Booking[]>('/bookings'),

  getBooking: (id: number) => request<Booking>(`/bookings/${id}`),

  createBooking: (booking: {
    propertyId: number;
    checkInDate: string;
    checkOutDate: string;
  }) =>
    request<Booking>('/bookings', {
      method: 'POST',
      body: JSON.stringify(booking),
    }),

  deleteBooking: (id: number) =>
    request(`/bookings/${id}`, {
      method: 'DELETE',
    }),
};

import { Property, Booking } from './types';

