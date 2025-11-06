import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import { getDatabase } from '../db';
import { CreateUserRequest, LoginRequest, User } from '../types';
import bcrypt from 'bcryptjs';

const auth = new Hono();

auth.post('/register', async (c) => {
  try {
    const body: CreateUserRequest = await c.req.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return c.json({ error: 'Name, email, and password are required' }, 400);
    }

    const db = getDatabase();
    
    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;

    if (existingUser) {
      return c.json({ error: 'User already exists' }, 400);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const result = db.prepare(
      'INSERT INTO users (name, email, password, isAdmin) VALUES (?, ?, ?, ?)'
    ).run(name, email, hashedPassword, 0);

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as User;
    const user: User = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      password: userRow.password,
      isAdmin: userRow.isAdmin,
    };

    // Set cookie
    setCookie(c, 'userId', user.id.toString(), {
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return c.json({
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin === 1,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

auth.post('/login', async (c) => {
  try {
    const body: LoginRequest = await c.req.json();
    const { email, password } = body;

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const db = getDatabase();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;

    if (!userRow) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const isValid = await bcrypt.compare(password, userRow.password);
    if (!isValid) {
      return c.json({ error: 'Invalid credentials' }, 401);
    }

    const user: User = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      password: userRow.password,
      isAdmin: userRow.isAdmin,
    };

    // Set cookie
    setCookie(c, 'userId', user.id.toString(), {
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return c.json({
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin === 1,
    });
  } catch (error) {
    console.error('Login error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

auth.post('/logout', (c) => {
  setCookie(c, 'userId', '', {
    httpOnly: true,
    secure: false,
    sameSite: 'Lax',
    maxAge: 0,
  });
  return c.json({ message: 'Logged out successfully' });
});

auth.get('/me', async (c) => {
  const userId = c.req.cookie('userId');
  
  if (!userId) {
    return c.json({ error: 'Not authenticated' }, 401);
  }

  const db = getDatabase();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(parseInt(userId)) as User | undefined;

  if (!userRow) {
    return c.json({ error: 'User not found' }, 404);
  }

  return c.json({
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    isAdmin: userRow.isAdmin === 1,
  });
});

export default auth;

