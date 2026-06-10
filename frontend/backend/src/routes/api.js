import express from 'express';
import { register, login, getProfile } from '../controllers/authController.js';
import { getAllSlots, updateSlotStatus, addSlot, deleteSlot } from '../controllers/slotController.js';
import { getPriceEstimate, createBooking, cancelBooking } from '../controllers/bookingController.js';
import { getUserDashboard, getAdminDashboard } from '../controllers/dashboardController.js';
import { getUserNotifications, markAsRead, clearNotifications } from '../controllers/notificationsController.js';
import { getAllAreas, addParkingArea } from '../controllers/parkingAreaController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// --- AUTHENTICATION ROUTES ---
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/profile', authenticateToken, getProfile);

// --- SLOTS ROUTES ---
router.get('/slots', getAllSlots);
router.post('/slots/add', authenticateToken, requireAdmin, addSlot);
router.patch('/slots/:id/status', authenticateToken, requireAdmin, updateSlotStatus);
router.delete('/slots/:id', authenticateToken, requireAdmin, deleteSlot);
router.get('/parking-areas', authenticateToken, getAllAreas);
router.post('/parking-areas/add', authenticateToken, requireAdmin, addParkingArea);
// --- BOOKINGS & PRICING ROUTES ---
router.get('/bookings/estimate', authenticateToken, getPriceEstimate);
router.post('/bookings', authenticateToken, createBooking);
router.post('/bookings/:id/cancel', authenticateToken, cancelBooking);

// --- NOTIFICATIONS ROUTES ---
router.get('/notifications', authenticateToken, getUserNotifications);
router.patch('/notifications/:id/read', authenticateToken, markAsRead);
router.delete('/notifications/clear', authenticateToken, clearNotifications);

// --- DASHBOARD ROUTES ---
router.get('/dashboard/user', authenticateToken, getUserDashboard);
router.get('/dashboard/admin', authenticateToken, requireAdmin, getAdminDashboard);

export default router;
