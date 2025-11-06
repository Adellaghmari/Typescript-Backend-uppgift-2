import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { initDatabase } from './db';
import authRoutes from './routes/auth';
import propertyRoutes from './routes/properties';
import bookingRoutes from './routes/bookings';
import seedRoutes from './routes/seed';

const app = new Hono();

// CORS middleware
app.use('*', cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));

// Routes
app.route('/api/auth', authRoutes);
app.route('/api/properties', propertyRoutes);
app.route('/api/bookings', bookingRoutes);
app.route('/api', seedRoutes);

// Health check
app.get('/api/health', (c) => {
  return c.json({ status: 'ok' });
});

const port = 3000;

// Initialize database and start server
initDatabase()
  .then(() => {
    console.log('Database initialized');
    console.log(`Server is running on port ${port}`);
    
    serve({
      fetch: app.fetch,
      port,
    });
  })
  .catch((error) => {
    console.error('Database initialization error:', error);
    process.exit(1);
  });

