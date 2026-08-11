const WalletService = require('../services/walletService');
const { db } = require('../config/db');
const { generateCSV, generatePDFReport } = require('../utils/exportHelper');

class AdminController {
  static async getDashboardStats(req, res) {
    try {
      const [{ totalUsers }] = await db('users').where({ role: 'USER' }).count('id as totalUsers');
      const [{ activeUsers }] = await db('users').where({ role: 'USER', is_active: 1 }).count('id as activeUsers');
      const [{ totalWallets }] = await db('wallets').count('id as totalWallets');

      const [{ totalVolume }] = await db('transactions')
        .where({ status: 'COMPLETED' })
        .sum('amount as totalVolume');

      const [{ totalDeposits }] = await db('transactions')
        .where({ type: 'DEPOSIT', status: 'COMPLETED' })
        .sum('amount as totalDeposits');

      const [{ totalWithdrawals }] = await db('transactions')
        .where({ type: 'WITHDRAWAL', status: 'COMPLETED' })
        .sum('amount as totalWithdrawals');

      const [{ failedTransactions }] = await db('transactions')
        .where({ status: 'FAILED' })
        .count('id as failedTransactions');

      const [{ suspiciousCount }] = await db('transactions')
        .where('amount', '>=', 50000)
        .count('id as suspiciousCount');

      const recentTransactions = await db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .select(
          'transactions.*',
          'sender.name as sender_name',
          'receiver.name as receiver_name'
        )
        .orderBy('transactions.created_at', 'desc')
        .limit(10);

      // Volume by Type Breakdown
      const typeBreakdown = await db('transactions')
        .where({ status: 'COMPLETED' })
        .select('type')
        .sum('amount as volume')
        .count('id as count')
        .groupBy('type');

      return res.status(200).json({
        success: true,
        data: {
          metrics: {
            totalUsers: parseInt(totalUsers || 0),
            activeUsers: parseInt(activeUsers || 0),
            totalWallets: parseInt(totalWallets || 0),
            totalVolume: Number(totalVolume || 0),
            totalDeposits: Number(totalDeposits || 0),
            totalWithdrawals: Number(totalWithdrawals || 0),
            failedTransactions: parseInt(failedTransactions || 0),
            suspiciousCount: parseInt(suspiciousCount || 0)
          },
          typeBreakdown,
          recentTransactions
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch admin stats', error: error.message });
    }
  }

  static async getUsers(req, res) {
    try {
      const { search = '', status = 'ALL', page = 1, limit = 20 } = req.query;
      const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

      let query = db('users')
        .join('wallets', 'users.id', 'wallets.user_id')
        .select(
          'users.id',
          'users.name',
          'users.email',
          'users.phone',
          'users.role',
          'users.is_active',
          'users.created_at',
          'wallets.wallet_number',
          'wallets.balance',
          'wallets.status as wallet_status'
        );

      if (search) {
        query = query.where(function() {
          this.where('users.name', 'like', `%${search}%`)
            .orWhere('users.email', 'like', `%${search}%`)
            .orWhere('users.phone', 'like', `%${search}%`)
            .orWhere('wallets.wallet_number', 'like', `%${search}%`);
        });
      }

      if (status !== 'ALL') {
        const isActive = status === 'ACTIVE' ? 1 : 0;
        query = query.andWhere('users.is_active', isActive);
      }

      const users = await query
        .orderBy('users.created_at', 'desc')
        .limit(parseInt(limit))
        .offset(offset);

      return res.status(200).json({
        success: true,
        data: users.map(u => ({ ...u, balance: Number(u.balance) }))
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch users', error: error.message });
    }
  }

  static async updateUserStatus(req, res) {
    try {
      const { id } = req.params;
      const { is_active } = req.body;

      const user = await db('users').where({ id }).first();
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      if (user.role === 'ADMIN') {
        return res.status(400).json({ success: false, message: 'Admin accounts cannot be deactivated' });
      }

      await db('users').where({ id }).update({
        is_active: is_active ? 1 : 0,
        updated_at: db.fn.now()
      });

      // Notification
      await db('notifications').insert({
        user_id: id,
        title: `Account Status ${is_active ? 'Activated' : 'Deactivated'}`,
        message: `Your wallet account status has been changed by system administrator.`,
        type: 'SECURITY'
      });

      return res.status(200).json({
        success: true,
        message: `User account has been ${is_active ? 'activated' : 'deactivated'}`
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to update user status', error: error.message });
    }
  }

  static async getAllTransactions(req, res) {
    try {
      const { search = '', type = 'ALL', status = 'ALL', suspiciousOnly = 'false', page = 1, limit = 20 } = req.query;
      const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

      let query = db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .select(
          'transactions.*',
          'sender.name as sender_name',
          'sender.email as sender_email',
          'receiver.name as receiver_name',
          'receiver.email as receiver_email'
        );

      if (search) {
        query = query.where(function() {
          this.where('transactions.transaction_ref', 'like', `%${search}%`)
            .orWhere('sender.email', 'like', `%${search}%`)
            .orWhere('receiver.email', 'like', `%${search}%`);
        });
      }

      if (type !== 'ALL') query = query.andWhere('transactions.type', type);
      if (status !== 'ALL') query = query.andWhere('transactions.status', status);

      if (suspiciousOnly === 'true') {
        query = query.andWhere('transactions.amount', '>=', 50000);
      }

      const transactions = await query
        .orderBy('transactions.created_at', 'desc')
        .limit(parseInt(limit))
        .offset(offset);

      return res.status(200).json({
        success: true,
        data: transactions.map(t => ({ ...t, amount: Number(t.amount) }))
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch admin transactions', error: error.message });
    }
  }

  static async reverseTransaction(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const result = await WalletService.reverseTransaction(req.user.id, id, reason);

      return res.status(200).json({
        success: true,
        message: 'Transaction successfully reversed and funds refunded',
        data: result
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  static async generateReport(req, res) {
    try {
      const { format = 'csv' } = req.query;

      const transactions = await db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .select(
          'transactions.id',
          'transactions.transaction_ref',
          'transactions.type',
          'transactions.amount',
          'transactions.status',
          'sender.email as sender_email',
          'receiver.email as receiver_email',
          'transactions.created_at'
        )
        .orderBy('transactions.created_at', 'desc');

      const [{ totalVolume }] = await db('transactions').where({ status: 'COMPLETED' }).sum('amount as totalVolume');
      const [{ totalDeposits }] = await db('transactions').where({ type: 'DEPOSIT', status: 'COMPLETED' }).sum('amount as totalDeposits');
      const [{ totalWithdrawals }] = await db('transactions').where({ type: 'WITHDRAWAL', status: 'COMPLETED' }).sum('amount as totalWithdrawals');

      const summary = {
        totalVolume: Number(totalVolume || 0).toFixed(2),
        totalCount: transactions.length,
        totalDeposits: Number(totalDeposits || 0).toFixed(2),
        totalWithdrawals: Number(totalWithdrawals || 0).toFixed(2)
      };

      if (format.toLowerCase() === 'pdf') {
        const pdfBuffer = await generatePDFReport(
          'System Admin Transaction Report',
          `Generated by Admin: ${req.user.name} (${req.user.email})`,
          transactions,
          summary
        );

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="admin_report_${Date.now()}.pdf"`);
        return res.send(pdfBuffer);
      } else {
        const headers = ['id', 'transaction_ref', 'type', 'amount', 'status', 'sender_email', 'receiver_email', 'created_at'];
        const csvContent = generateCSV(transactions, headers);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="admin_report_${Date.now()}.csv"`);
        return res.send(csvContent);
      }
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Report generation failed', error: error.message });
    }
  }
}

module.exports = AdminController;
