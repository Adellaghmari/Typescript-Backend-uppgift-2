export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  isAdmin: number; // SQLite uses 0/1 for boolean
}

export interface Property {
  id: number;
  name: string;
  description: string;
  location: string;
  pricePerNight: number;
  availability: number; // 0 = unavailable, 1 = available
  userId: number; // Creator of the property
}

export interface Booking {
  id: number;
  createdAt: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  userId: number;
  propertyId: number;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreatePropertyRequest {
  name: string;
  description: string;
  location: string;
  pricePerNight: number;
  availability?: number;
}

export interface UpdatePropertyRequest {
  name?: string;
  description?: string;
  location?: string;
  pricePerNight?: number;
  availability?: number;
}

export interface CreateBookingRequest {
  propertyId: number;
  checkInDate: string;
  checkOutDate: string;
}

