const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { reverseTransactionSchema } = require('../validators/schemas');

router.use(authenticateToken);
router.use(requireRole('ADMIN'));

router.get('/dashboard', AdminController.getDashboardStats);
router.get('/users', AdminController.getUsers);
router.patch('/users/:id/status', AdminController.updateUserStatus);
router.get('/transactions', AdminController.getAllTransactions);
router.post('/transactions/:id/reverse', validateBody(reverseTransactionSchema), AdminController.reverseTransaction);
router.get('/reports', AdminController.generateReport);

module.exports = router;
