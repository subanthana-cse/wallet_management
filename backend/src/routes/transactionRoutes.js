const express = require('express');
const router = express.Router();
const TransactionController = require('../controllers/transactionController');
const { authenticateToken } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { transferSchema } = require('../validators/schemas');

router.use(authenticateToken);

router.post('/transfer', validateBody(transferSchema), TransactionController.transfer);
router.get('/', TransactionController.getTransactions);
router.get('/export', TransactionController.exportTransactions);
router.get('/:id', TransactionController.getTransactionById);

module.exports = router;
