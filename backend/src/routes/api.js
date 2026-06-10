import express from 'express';
import { register, login, getProfile } from '../controllers/authController.js';
import { getAllSlots, updateSlotStatus, addSlot, deleteSlot } from '../controllers/slotController.js';
import { getParkingAreas, addParkingArea } from '../controllers/parkingAreaController.js';
import { getPriceEstimate, createBooking, cancelBooking } from '../controllers/bookingController.js';
import { getUserDashboard, getAdminDashboard, getOwnerDashboard } from '../controllers/dashboardController.js';
import { getUserNotifications, markAsRead, clearNotifications } from '../controllers/notificationsController.js';
import { authenticateToken, requireAdmin, requireOwnerOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// --- AUTHENTICATION ROUTES ---
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/profile', authenticateToken, getProfile);

// --- PARKING AREAS ROUTES ---
router.get('/parking-areas', authenticateToken, requireOwnerOrAdmin, getParkingAreas);
router.post('/parking-areas/add', authenticateToken, requireOwnerOrAdmin, addParkingArea);

// --- SLOTS ROUTES ---
router.get('/slots', getAllSlots);
router.post('/slots/add', authenticateToken, requireOwnerOrAdmin, addSlot);
router.patch('/slots/:id/status', authenticateToken, requireOwnerOrAdmin, updateSlotStatus);
router.delete('/slots/:id', authenticateToken, requireOwnerOrAdmin, deleteSlot);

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
router.get('/dashboard/owner', authenticateToken, requireOwnerOrAdmin, getOwnerDashboard);

export default router;
