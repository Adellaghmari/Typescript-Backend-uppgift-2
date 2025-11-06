import { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import { getDatabase } from '../db';
import { User } from '../types';

export interface AuthContext extends Context {
  user?: User;
}

export async function authMiddleware(c: AuthContext, next: Next) {
  const userId = getCookie(c, 'userId');
  
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const db = getDatabase();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(parseInt(userId)) as User | undefined;

  if (!userRow) {
    return c.json({ error: 'User not found' }, 401);
  }

  const user: User = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    password: userRow.password,
    isAdmin: userRow.isAdmin,
  };

  c.set('user', user);
  await next();
}

export function optionalAuth(c: AuthContext, next: Next) {
  const userId = getCookie(c, 'userId');
  
  if (userId) {
    const db = getDatabase();
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(parseInt(userId)) as User | undefined;

    if (userRow) {
      const user: User = {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        password: userRow.password,
        isAdmin: userRow.isAdmin,
      };
      c.set('user', user);
    }
  }
  
  return next();
}

