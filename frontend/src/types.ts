export interface User {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
}

export interface Property {
  id: number;
  name: string;
  description: string;
  location: string;
  pricePerNight: number;
  availability: number;
  userId: number;
  creatorName?: string;
}

export interface Booking {
  id: number;
  createdAt: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  userId: number;
  propertyId: number;
  propertyName?: string;
  location?: string;
  userName?: string;
}

