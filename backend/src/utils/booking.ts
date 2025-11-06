import { getDatabase } from '../db';
import { Property } from '../types';

export function calculateTotalPrice(
  checkInDate: string,
  checkOutDate: string,
  pricePerNight: number
): number {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const diffTime = checkOut.getTime() - checkIn.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 0) {
    throw new Error('Check-out date must be after check-in date');
  }

  return diffDays * pricePerNight;
}

export function getPropertyById(propertyId: number): Property | null {
  const db = getDatabase();
  const propertyRow = db.prepare('SELECT * FROM properties WHERE id = ?').get(propertyId) as Property | undefined;

  if (!propertyRow) {
    return null;
  }

  return propertyRow as Property;
}

