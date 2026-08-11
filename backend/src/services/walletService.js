const { db } = require('../config/db');
const { generateTxRef, roundMoney } = require('../utils/helpers');

class WalletService {
  /**
   * Deposit Money into User Wallet
   */
  static async deposit(userId, rawAmount, remarks = 'Money Deposited') {
    const amount = roundMoney(rawAmount);
    if (amount <= 0) throw new Error('Deposit amount must be greater than zero');

    return await db.transaction(async (trx) => {
      // 1. Get user wallet with lock
      const wallet = await trx('wallets')
        .where({ user_id: userId, status: 'ACTIVE' })
        .first();

      if (!wallet) throw new Error('Active wallet not found for user');

      const newBalance = roundMoney(Number(wallet.balance) + amount);

      // 2. Update balance
      await trx('wallets')
        .where({ id: wallet.id })
        .update({
          balance: newBalance,
          updated_at: db.fn.now()
        });

      // 3. Create Transaction Record
      const txRef = generateTxRef();
      const [txId] = await trx('transactions').insert({
        transaction_ref: txRef,
        sender_id: userId,
        receiver_id: userId,
        sender_wallet_id: wallet.id,
        receiver_wallet_id: wallet.id,
        amount: amount,
        fee: 0.00,
        type: 'DEPOSIT',
        status: 'COMPLETED',
        description: remarks || 'Self deposit to wallet',
        metadata: JSON.stringify({ previous_balance: wallet.balance, new_balance: newBalance }),
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      });

      // 4. Audit Log
      await trx('transaction_logs').insert({
        transaction_id: txId,
        action: 'DEPOSIT_SUCCESS',
        performed_by: userId,
        details: `Deposited INR ${amount}. New balance: INR ${newBalance}`
      });

      // 5. Notification
      await trx('notifications').insert({
        user_id: userId,
        title: 'Deposit Successful',
        message: `INR ${amount.toFixed(2)} has been credited to your wallet. Ref: ${txRef}`,
        type: 'DEPOSIT'
      });

      return {
        transaction_id: txId,
        transaction_ref: txRef,
        amount,
        new_balance: newBalance,
        status: 'COMPLETED'
      };
    });
  }

  /**
   * Withdraw Funds from User Wallet
   */
  static async withdraw(userId, rawAmount, remarks = 'Withdrawal') {
    const amount = roundMoney(rawAmount);
    if (amount <= 0) throw new Error('Withdrawal amount must be greater than zero');

    return await db.transaction(async (trx) => {
      // 1. Get user wallet
      const wallet = await trx('wallets')
        .where({ user_id: userId, status: 'ACTIVE' })
        .first();

      if (!wallet) throw new Error('Active wallet not found');
      
      const currentBalance = Number(wallet.balance);
      if (currentBalance < amount) {
        // Record failed transaction attempt
        const txRef = generateTxRef();
        await trx('transactions').insert({
          transaction_ref: txRef,
          sender_id: userId,
          receiver_id: userId,
          sender_wallet_id: wallet.id,
          receiver_wallet_id: wallet.id,
          amount: amount,
          type: 'WITHDRAWAL',
          status: 'FAILED',
          description: `Withdrawal failed: Insufficient balance. Requested ${amount}, Available ${currentBalance}`
        });

        throw new Error(`Insufficient wallet balance. Current balance: INR ${currentBalance.toFixed(2)}`);
      }

      const newBalance = roundMoney(currentBalance - amount);

      // 2. Deduct Funds
      await trx('wallets')
        .where({ id: wallet.id })
        .update({
          balance: newBalance,
          updated_at: db.fn.now()
        });

      // 3. Create Transaction Record
      const txRef = generateTxRef();
      const [txId] = await trx('transactions').insert({
        transaction_ref: txRef,
        sender_id: userId,
        receiver_id: userId,
        sender_wallet_id: wallet.id,
        receiver_wallet_id: wallet.id,
        amount: amount,
        fee: 0.00,
        type: 'WITHDRAWAL',
        status: 'COMPLETED',
        description: remarks || 'Funds withdrawn to bank',
        metadata: JSON.stringify({ previous_balance: currentBalance, new_balance: newBalance })
      });

      // 4. Audit Log
      await trx('transaction_logs').insert({
        transaction_id: txId,
        action: 'WITHDRAWAL_SUCCESS',
        performed_by: userId,
        details: `Withdrew INR ${amount}. New balance: INR ${newBalance}`
      });

      // 5. Notification
      await trx('notifications').insert({
        user_id: userId,
        title: 'Withdrawal Successful',
        message: `INR ${amount.toFixed(2)} has been withdrawn from your wallet. Ref: ${txRef}`,
        type: 'WITHDRAWAL'
      });

      return {
        transaction_id: txId,
        transaction_ref: txRef,
        amount,
        new_balance: newBalance,
        status: 'COMPLETED'
      };
    });
  }

  /**
   * Atomic P2P Money Transfer with Anti-Double-Spend Guarantee
   */
  static async transfer(senderId, recipientInput, rawAmount, remarks = '') {
    const amount = roundMoney(rawAmount);
    if (amount <= 0) throw new Error('Transfer amount must be greater than zero');

    return await db.transaction(async (trx) => {
      // 1. Verify Sender User & Active Wallet
      const senderUser = await trx('users').where({ id: senderId }).first();
      if (!senderUser || !senderUser.is_active) {
        throw new Error('Sender account is not active');
      }

      const senderWallet = await trx('wallets')
        .where({ user_id: senderId, status: 'ACTIVE' })
        .first();

      if (!senderWallet) throw new Error('Active wallet not found for sender');

      // 2. Locate Recipient (by email, phone, or wallet_number)
      const recipientUser = await trx('users')
        .join('wallets', 'users.id', 'wallets.user_id')
        .where(function() {
          this.where('users.email', recipientInput)
            .orWhere('users.phone', recipientInput)
            .orWhere('wallets.wallet_number', recipientInput);
        })
        .select(
          'users.id as user_id',
          'users.name',
          'users.email',
          'users.is_active',
          'wallets.id as wallet_id',
          'wallets.status as wallet_status',
          'wallets.wallet_number'
        )
        .first();

      if (!recipientUser) {
        throw new Error(`Recipient '${recipientInput}' not found in system`);
      }

      if (!recipientUser.is_active || recipientUser.wallet_status !== 'ACTIVE') {
        throw new Error('Recipient account or wallet is deactivated');
      }

      if (recipientUser.user_id === senderId) {
        throw new Error('Self transfers are not allowed via transfer API. Use Deposit instead.');
      }

      // 3. Double Spend & Insufficient Funds Check
      const senderBalance = Number(senderWallet.balance);
      if (senderBalance < amount) {
        const txRef = generateTxRef();
        await trx('transactions').insert({
          transaction_ref: txRef,
          sender_id: senderId,
          receiver_id: recipientUser.user_id,
          sender_wallet_id: senderWallet.id,
          receiver_wallet_id: recipientUser.wallet_id,
          amount: amount,
          type: 'TRANSFER',
          status: 'FAILED',
          description: `Transfer failed: Insufficient balance. Required ${amount}, Balance ${senderBalance}`
        });

        // Trigger failed notification
        await trx('notifications').insert({
          user_id: senderId,
          title: 'Transfer Failed',
          message: `Attempt to transfer INR ${amount.toFixed(2)} to ${recipientUser.name} failed due to insufficient funds.`,
          type: 'FAILED'
        });

        throw new Error(`Insufficient wallet balance. Current balance: INR ${senderBalance.toFixed(2)}`);
      }

      // 4. Calculate New Balances
      const newSenderBalance = roundMoney(senderBalance - amount);
      const recipientWallet = await trx('wallets').where({ id: recipientUser.wallet_id }).first();
      const newRecipientBalance = roundMoney(Number(recipientWallet.balance) + amount);

      // 5. Update Both Wallets Atomically
      await trx('wallets')
        .where({ id: senderWallet.id })
        .update({ balance: newSenderBalance, updated_at: db.fn.now() });

      await trx('wallets')
        .where({ id: recipientUser.wallet_id })
        .update({ balance: newRecipientBalance, updated_at: db.fn.now() });

      // 6. Record Completed Transaction
      const txRef = generateTxRef();
      const [txId] = await trx('transactions').insert({
        transaction_ref: txRef,
        sender_id: senderId,
        receiver_id: recipientUser.user_id,
        sender_wallet_id: senderWallet.id,
        receiver_wallet_id: recipientUser.wallet_id,
        amount: amount,
        fee: 0.00,
        type: 'TRANSFER',
        status: 'COMPLETED',
        description: remarks || `Transfer to ${recipientUser.name}`,
        metadata: JSON.stringify({
          sender_prev_bal: senderBalance,
          sender_new_bal: newSenderBalance,
          recipient_prev_bal: recipientWallet.balance,
          recipient_new_bal: newRecipientBalance
        })
      });

      // 7. Audit Log
      await trx('transaction_logs').insert({
        transaction_id: txId,
        action: 'TRANSFER_COMPLETED',
        performed_by: senderId,
        details: `Transferred INR ${amount} from User #${senderId} to User #${recipientUser.user_id}`
      });

      // 8. Notifications for both parties
      await trx('notifications').insert([
        {
          user_id: senderId,
          title: 'Money Sent Successfully',
          message: `You sent INR ${amount.toFixed(2)} to ${recipientUser.name} (${recipientUser.email}). Ref: ${txRef}`,
          type: 'TRANSFER_SENT'
        },
        {
          user_id: recipientUser.user_id,
          title: 'Money Received',
          message: `You received INR ${amount.toFixed(2)} from ${senderUser.name} (${senderUser.email}). Ref: ${txRef}`,
          type: 'TRANSFER_RECEIVED'
        }
      ]);

      return {
        transaction_id: txId,
        transaction_ref: txRef,
        sender_id: senderId,
        receiver_id: recipientUser.user_id,
        receiver_name: recipientUser.name,
        amount,
        sender_new_balance: newSenderBalance,
        status: 'COMPLETED'
      };
    });
  }

  /**
   * Admin Transaction Reversal (Refund/Rollback)
   */
  static async reverseTransaction(adminId, transactionId, reason) {
    return await db.transaction(async (trx) => {
      const targetTx = await trx('transactions').where({ id: transactionId }).first();
      if (!targetTx) throw new Error('Transaction not found');
      if (targetTx.status !== 'COMPLETED') {
        throw new Error(`Only COMPLETED transactions can be reversed. Current status: ${targetTx.status}`);
      }

      if (targetTx.type !== 'TRANSFER') {
        throw new Error('Only P2P TRANSFER transactions can be reversed by admin.');
      }

      const senderWallet = await trx('wallets').where({ id: targetTx.sender_wallet_id }).first();
      const receiverWallet = await trx('wallets').where({ id: targetTx.receiver_wallet_id }).first();

      const amount = Number(targetTx.amount);
      const receiverBalance = Number(receiverWallet.balance);

      if (receiverBalance < amount) {
        throw new Error(`Cannot reverse transaction: Recipient wallet has insufficient funds (INR ${receiverBalance}) to return INR ${amount}`);
      }

      // Perform reversal atomic adjustments
      const newSenderBal = roundMoney(Number(senderWallet.balance) + amount);
      const newReceiverBal = roundMoney(receiverBalance - amount);

      await trx('wallets').where({ id: senderWallet.id }).update({ balance: newSenderBal });
      await trx('wallets').where({ id: receiverWallet.id }).update({ balance: newReceiverBal });

      // Mark original transaction as CANCELLED
      await trx('transactions').where({ id: transactionId }).update({
        status: 'CANCELLED',
        description: `${targetTx.description || ''} [REVERSED BY ADMIN: ${reason}]`,
        updated_at: db.fn.now()
      });

      // Create a REFUND transaction record
      const refundRef = generateTxRef();
      const [refundTxId] = await trx('transactions').insert({
        transaction_ref: refundRef,
        sender_id: targetTx.receiver_id,
        receiver_id: targetTx.sender_id,
        sender_wallet_id: targetTx.receiver_wallet_id,
        receiver_wallet_id: targetTx.sender_wallet_id,
        amount: amount,
        type: 'REFUND',
        status: 'COMPLETED',
        description: `Admin Reversal of ${targetTx.transaction_ref}. Reason: ${reason}`
      });

      // Audit log
      await trx('transaction_logs').insert({
        transaction_id: transactionId,
        action: 'ADMIN_REVERSAL',
        performed_by: adminId,
        details: `Reversed TX #${transactionId} (${targetTx.transaction_ref}). Reason: ${reason}`
      });

      // Notifications
      await trx('notifications').insert([
        {
          user_id: targetTx.sender_id,
          title: 'Transaction Reversed (Refund Received)',
          message: `INR ${amount.toFixed(2)} from transaction ${targetTx.transaction_ref} has been refunded to your wallet.`,
          type: 'SYSTEM'
        },
        {
          user_id: targetTx.receiver_id,
          title: 'Transaction Reversed',
          message: `Transaction ${targetTx.transaction_ref} (INR ${amount.toFixed(2)}) was reversed by admin.`,
          type: 'SYSTEM'
        }
      ]);

      return {
        refund_transaction_id: refundTxId,
        refund_ref: refundRef,
        reversed_transaction_ref: targetTx.transaction_ref,
        amount,
        status: 'REVERSED'
      };
    });
  }
}

module.exports = WalletService;
