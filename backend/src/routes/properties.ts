import { Hono } from 'hono';
import { getDatabase } from '../db';
import { authMiddleware, AuthContext } from '../middleware/auth';
import { CreatePropertyRequest, UpdatePropertyRequest, Property } from '../types';

const properties = new Hono();

// Get all properties
properties.get('/', (c) => {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT p.*, u.name as creatorName 
    FROM properties p 
    JOIN users u ON p.userId = u.id
    ORDER BY p.id DESC
  `).all() as Array<Property & { creatorName: string }>;

  return c.json(rows);
});

// Get single property
properties.get('/:id', (c) => {
  const id = parseInt(c.req.param('id'));
  
  if (isNaN(id)) {
    return c.json({ error: 'Invalid property ID' }, 400);
  }

  const db = getDatabase();
  const property = db.prepare(
    'SELECT p.*, u.name as creatorName FROM properties p JOIN users u ON p.userId = u.id WHERE p.id = ?'
  ).get(id) as (Property & { creatorName: string }) | undefined;

  if (!property) {
    return c.json({ error: 'Property not found' }, 404);
  }

  return c.json(property);
});

// Create property (requires auth)
properties.post('/', authMiddleware, async (c: AuthContext) => {
  try {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const body: CreatePropertyRequest = await c.req.json();
    const { name, description, location, pricePerNight, availability } = body;

    if (!name || !description || !location || !pricePerNight) {
      return c.json({ error: 'Name, description, location, and pricePerNight are required' }, 400);
    }

    if (pricePerNight <= 0) {
      return c.json({ error: 'Price per night must be greater than 0' }, 400);
    }

    const db = getDatabase();
    const result = db.prepare(
      'INSERT INTO properties (name, description, location, pricePerNight, availability, userId) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, description, location, pricePerNight, availability ?? 1, user.id);

    const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(result.lastInsertRowid) as Property;

    return c.json(property, 201);
  } catch (error) {
    console.error('Create property error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Update property (requires auth - only creator or admin)
properties.put('/:id', authMiddleware, async (c: AuthContext) => {
  try {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid property ID' }, 400);
    }

    const db = getDatabase();
    
    // Check if property exists and get owner
    const propertyRow = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Property | undefined;
    if (!propertyRow) {
      return c.json({ error: 'Property not found' }, 404);
    }

    const propertyUserId = propertyRow.userId;

    // Check if user is creator or admin
    if (propertyUserId !== user.id && user.isAdmin !== 1) {
      return c.json({ error: 'Forbidden: Only the creator or admin can update this property' }, 403);
    }

    const body: UpdatePropertyRequest = await c.req.json();
    const { name, description, location, pricePerNight, availability } = body;

    // Build update query dynamically
    const updates: string[] = [];
    const values: unknown[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      values.push(location);
    }
    if (pricePerNight !== undefined) {
      if (pricePerNight <= 0) {
        return c.json({ error: 'Price per night must be greater than 0' }, 400);
      }
      updates.push('pricePerNight = ?');
      values.push(pricePerNight);
    }
    if (availability !== undefined) {
      updates.push('availability = ?');
      values.push(availability);
    }

    if (updates.length === 0) {
      return c.json({ error: 'No fields to update' }, 400);
    }

    values.push(id);
    db.prepare(
      `UPDATE properties SET ${updates.join(', ')} WHERE id = ?`
    ).run(...values);

    const updatedProperty = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Property;

    return c.json(updatedProperty);
  } catch (error) {
    console.error('Update property error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Delete property (requires auth - only creator or admin)
properties.delete('/:id', authMiddleware, async (c: AuthContext) => {
  try {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid property ID' }, 400);
    }

    const db = getDatabase();
    
    // Check if property exists and get owner
    const propertyRow = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Property | undefined;
    if (!propertyRow) {
      return c.json({ error: 'Property not found' }, 404);
    }

    const propertyUserId = propertyRow.userId;

    // Check if user is creator or admin
    if (propertyUserId !== user.id && user.isAdmin !== 1) {
      return c.json({ error: 'Forbidden: Only the creator or admin can delete this property' }, 403);
    }

    // Delete property
    db.prepare('DELETE FROM properties WHERE id = ?').run(id);

    return c.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Delete property error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

export default properties;

