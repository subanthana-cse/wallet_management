const express = require('express');
const router = express.Router();
const WalletController = require('../controllers/walletController');
const { authenticateToken } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { amountSchema } = require('../validators/schemas');

router.use(authenticateToken);

router.get('/', WalletController.getWallet);
router.post('/deposit', validateBody(amountSchema), WalletController.deposit);
router.post('/withdraw', validateBody(amountSchema), WalletController.withdraw);

module.exports = router;
