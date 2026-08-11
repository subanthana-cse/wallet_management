const WalletService = require('../services/walletService');
const { db } = require('../config/db');
const { generateCSV, generatePDFReport } = require('../utils/exportHelper');

class TransactionController {
  static async transfer(req, res) {
    try {
      const { recipient, amount, remarks } = req.body;
      const result = await WalletService.transfer(req.user.id, recipient, amount, remarks);

      return res.status(200).json({
        success: true,
        message: `Successfully transferred INR ${Number(amount).toFixed(2)} to ${result.receiver_name}`,
        data: result
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  }

  static async getTransactions(req, res) {
    try {
      const userId = req.user.id;
      const {
        search = '',
        type = 'ALL',
        status = 'ALL',
        startDate,
        endDate,
        sortBy = 'created_at',
        order = 'DESC',
        page = 1,
        limit = 20
      } = req.query;

      const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

      let query = db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .where(function() {
          this.where('transactions.sender_id', userId)
            .orWhere('transactions.receiver_id', userId);
        })
        .select(
          'transactions.*',
          'sender.name as sender_name',
          'sender.email as sender_email',
          'receiver.name as receiver_name',
          'receiver.email as receiver_email'
        );

      // Search filter
      if (search) {
        query = query.andWhere(function() {
          this.where('transactions.transaction_ref', 'like', `%${search}%`)
            .orWhere('transactions.description', 'like', `%${search}%`)
            .orWhere('sender.name', 'like', `%${search}%`)
            .orWhere('receiver.name', 'like', `%${search}%`);
        });
      }

      // Type filter
      if (type !== 'ALL') {
        query = query.andWhere('transactions.type', type);
      }

      // Status filter
      if (status !== 'ALL') {
        query = query.andWhere('transactions.status', status);
      }

      // Date range filter
      if (startDate) {
        query = query.andWhere('transactions.created_at', '>=', `${startDate} 00:00:00`);
      }
      if (endDate) {
        query = query.andWhere('transactions.created_at', '<=', `${endDate} 23:59:59`);
      }

      // Total Count query clone
      const countQuery = db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .where(function() {
          this.where('transactions.sender_id', userId)
            .orWhere('transactions.receiver_id', userId);
        });

      if (type !== 'ALL') countQuery.andWhere('transactions.type', type);
      if (status !== 'ALL') countQuery.andWhere('transactions.status', status);

      const [{ total }] = await countQuery.count('transactions.id as total');

      const transactions = await query
        .orderBy(`transactions.${sortBy}`, order.toUpperCase() === 'ASC' ? 'asc' : 'desc')
        .limit(parseInt(limit))
        .offset(offset);

      // Enhance transaction type perspective for current user (e.g. RECEIVED vs TRANSFER)
      const formattedTransactions = transactions.map(tx => {
        let userDirectionType = tx.type;
        if (tx.type === 'TRANSFER' && tx.receiver_id === userId) {
          userDirectionType = 'RECEIVED';
        }
        return {
          ...tx,
          display_type: userDirectionType,
          amount: Number(tx.amount)
        };
      });

      return res.status(200).json({
        success: true,
        data: formattedTransactions,
        pagination: {
          total: parseInt(total),
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch transactions', error: error.message });
    }
  }

  static async getTransactionById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const tx = await db('transactions')
        .leftJoin('users as sender', 'transactions.sender_id', 'sender.id')
        .leftJoin('users as receiver', 'transactions.receiver_id', 'receiver.id')
        .where('transactions.id', id)
        .andWhere(function() {
          this.where('transactions.sender_id', userId)
            .orWhere('transactions.receiver_id', userId)
            .orWhere(req.user.role === 'ADMIN' ? 1 : 0, 1);
        })
        .select(
          'transactions.*',
          'sender.name as sender_name',
          'sender.email as sender_email',
          'receiver.name as receiver_name',
          'receiver.email as receiver_email'
        )
        .first();

      if (!tx) {
        return res.status(404).json({ success: false, message: 'Transaction record not found' });
      }

      const auditLogs = await db('transaction_logs')
        .where({ transaction_id: id })
        .orderBy('created_at', 'desc');

      return res.status(200).json({
        success: true,
        data: {
          ...tx,
          amount: Number(tx.amount),
          audit_logs: auditLogs
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch transaction details', error: error.message });
    }
  }

  static async exportTransactions(req, res) {
    try {
      const userId = req.user.id;
      const { format = 'csv', type = 'ALL', status = 'ALL' } = req.query;

      let query = db('transactions')
        .where(function() {
          this.where('sender_id', userId).orWhere('receiver_id', userId);
        });

      if (type !== 'ALL') query = query.andWhere('type', type);
      if (status !== 'ALL') query = query.andWhere('status', status);

      const transactions = await query.orderBy('created_at', 'desc');

      if (format.toLowerCase() === 'pdf') {
        const pdfBuffer = await generatePDFReport(
          `Personal Transaction History`,
          `User: ${req.user.name} (${req.user.email})`,
          transactions
        );

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="wallet_statement_${Date.now()}.pdf"`);
        return res.send(pdfBuffer);
      } else {
        const headers = ['id', 'transaction_ref', 'type', 'amount', 'status', 'description', 'created_at'];
        const csvContent = generateCSV(transactions, headers);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="wallet_statement_${Date.now()}.csv"`);
        return res.send(csvContent);
      }
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Export failed', error: error.message });
    }
  }
}

module.exports = TransactionController;
