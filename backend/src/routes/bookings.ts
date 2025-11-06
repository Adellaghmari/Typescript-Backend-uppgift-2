import { Hono } from 'hono';
import { getDatabase } from '../db';
import { authMiddleware, AuthContext } from '../middleware/auth';
import { CreateBookingRequest, Booking } from '../types';
import { calculateTotalPrice, getPropertyById } from '../utils/booking';

const bookings = new Hono();

// Get all bookings (requires auth)
bookings.get('/', authMiddleware, (c: AuthContext) => {
  const user = c.get('user');
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const db = getDatabase();
  
  // If admin, show all bookings; otherwise only user's bookings
  let rows: Array<Booking & { propertyName: string; location: string; userName: string }>;
  if (user.isAdmin === 1) {
    rows = db.prepare(`
      SELECT b.*, p.name as propertyName, p.location, u.name as userName
      FROM bookings b
      JOIN properties p ON b.propertyId = p.id
      JOIN users u ON b.userId = u.id
      ORDER BY b.id DESC
    `).all() as Array<Booking & { propertyName: string; location: string; userName: string }>;
  } else {
    rows = db.prepare(`
      SELECT b.*, p.name as propertyName, p.location, u.name as userName
      FROM bookings b
      JOIN properties p ON b.propertyId = p.id
      JOIN users u ON b.userId = u.id
      WHERE b.userId = ?
      ORDER BY b.id DESC
    `).all(user.id) as Array<Booking & { propertyName: string; location: string; userName: string }>;
  }

  return c.json(rows);
});

// Get single booking (requires auth)
bookings.get('/:id', authMiddleware, (c: AuthContext) => {
  const user = c.get('user');
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const id = parseInt(c.req.param('id'));
  if (isNaN(id)) {
    return c.json({ error: 'Invalid booking ID' }, 400);
  }

  const db = getDatabase();
  const booking = db.prepare(
    `SELECT b.*, p.name as propertyName, p.location, u.name as userName
     FROM bookings b
     JOIN properties p ON b.propertyId = p.id
     JOIN users u ON b.userId = u.id
     WHERE b.id = ?`
  ).get(id) as (Booking & { propertyName: string; location: string; userName: string }) | undefined;

  if (!booking) {
    return c.json({ error: 'Booking not found' }, 404);
  }

  // Check if user owns the booking or is admin
  if (booking.userId !== user.id && user.isAdmin !== 1) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  return c.json(booking);
});

// Create booking (requires auth)
bookings.post('/', authMiddleware, async (c: AuthContext) => {
  try {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const body: CreateBookingRequest = await c.req.json();
    const { propertyId, checkInDate, checkOutDate } = body;

    if (!propertyId || !checkInDate || !checkOutDate) {
      return c.json({ error: 'Property ID, check-in date, and check-out date are required' }, 400);
    }

    // Validate dates
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const now = new Date();

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
      return c.json({ error: 'Invalid date format' }, 400);
    }

    if (checkIn >= checkOut) {
      return c.json({ error: 'Check-out date must be after check-in date' }, 400);
    }

    if (checkIn < now) {
      return c.json({ error: 'Check-in date cannot be in the past' }, 400);
    }

    // Get property
    const property = getPropertyById(propertyId);
    if (!property) {
      return c.json({ error: 'Property not found' }, 404);
    }

    if (property.availability === 0) {
      return c.json({ error: 'Property is not available' }, 400);
    }

    // Calculate total price
    const totalPrice = calculateTotalPrice(checkInDate, checkOutDate, property.pricePerNight);

    // Create booking
    const db = getDatabase();
    const createdAt = new Date().toISOString();
    
    const result = db.prepare(
      'INSERT INTO bookings (createdAt, checkInDate, checkOutDate, totalPrice, userId, propertyId) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(createdAt, checkInDate, checkOutDate, totalPrice, user.id, propertyId);

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid) as Booking;

    return c.json(booking, 201);
  } catch (error) {
    console.error('Create booking error:', error);
    return c.json({ error: error instanceof Error ? error.message : 'Internal server error' }, 500);
  }
});

// Delete booking (requires auth - only owner or admin)
bookings.delete('/:id', authMiddleware, async (c: AuthContext) => {
  try {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid booking ID' }, 400);
    }

    const db = getDatabase();
    
    // Check if booking exists and get owner
    const bookingRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Booking | undefined;
    if (!bookingRow) {
      return c.json({ error: 'Booking not found' }, 404);
    }

    const bookingUserId = bookingRow.userId;

    // Check if user is owner or admin
    if (bookingUserId !== user.id && user.isAdmin !== 1) {
      return c.json({ error: 'Forbidden: Only the owner or admin can delete this booking' }, 403);
    }

    // Delete booking
    db.prepare('DELETE FROM bookings WHERE id = ?').run(id);

    return c.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    console.error('Delete booking error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

export default bookings;

