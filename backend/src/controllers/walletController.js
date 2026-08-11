const WalletService = require('../services/walletService');
const { db } = require('../config/db');

class WalletController {
  static async getWallet(req, res) {
    try {
      const wallet = await db('wallets').where({ user_id: req.user.id }).first();
      if (!wallet) {
        return res.status(404).json({ success: false, message: 'Wallet not found' });
      }

      return res.status(200).json({
        success: true,
        data: {
          id: wallet.id,
          wallet_number: wallet.wallet_number,
          currency: wallet.currency,
          balance: Number(wallet.balance),
          status: wallet.status,
          created_at: wallet.created_at
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch wallet', error: error.message });
    }
  }

  static async deposit(req, res) {
    try {
      const { amount, remarks } = req.body;
      const result = await WalletService.deposit(req.user.id, amount, remarks);

      return res.status(200).json({
        success: true,
        message: `Deposit of INR ${Number(amount).toFixed(2)} completed successfully`,
        data: result
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  static async withdraw(req, res) {
    try {
      const { amount, remarks } = req.body;
      const result = await WalletService.withdraw(req.user.id, amount, remarks);

      return res.status(200).json({
        success: true,
        message: `Withdrawal of INR ${Number(amount).toFixed(2)} completed successfully`,
        data: result
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }
}

module.exports = WalletController;
