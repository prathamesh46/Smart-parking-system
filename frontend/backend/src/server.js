import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRouter from './routes/api.js';
import { initializeSchema } from './schema.js';
import { autoCompleteExpiredBookings } from './controllers/bookingController.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS with support for auth headers
app.use(cors({
  origin: '*', // In development allow any origin, can specify frontend domain in production
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dynamic Logger Middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Bind API Routes
app.use('/api', apiRouter);

// Database Auto-Initialization and Express Start
async function startServer() {
  try {
    // Perform database schemas creation & migrations
    await initializeSchema();
    
    // Auto-complete/cancel expired bookings on startup and then periodically
    await autoCompleteExpiredBookings();
    setInterval(autoCompleteExpiredBookings, 10000);
    console.log('⏰ Expired reservations auto-completion worker active [Interval: 10s]');

    app.listen(PORT, () => {
      console.log(`🚀 Smart Parking System Backend Server running on port ${PORT}`);
      console.log(`👉 API Documentation Health Check at http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Critical server boot failure:', error);
    process.exit(1);
  }
}

startServer();
