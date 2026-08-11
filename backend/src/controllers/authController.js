const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db } = require('../config/db');
const { generateToken } = require('../utils/jwt');
const { generateWalletNumber } = require('../utils/helpers');

class AuthController {
  static async register(req, res) {
    try {
      const { name, email, phone, password, role = 'USER' } = req.body;

      // Check duplicate email or phone
      const existingUser = await db('users')
        .where('email', email)
        .orWhere('phone', phone)
        .first();

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: existingUser.email === email ? 'Email is already registered' : 'Phone number is already registered'
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const result = await db.transaction(async (trx) => {
        // Create user
        const [userId] = await trx('users').insert({
          name,
          email,
          phone,
          password_hash: passwordHash,
          role,
          is_active: 1,
          is_verified: 1,
          created_at: db.fn.now(),
          updated_at: db.fn.now()
        });

        // Automatically create Digital Wallet
        const walletNumber = generateWalletNumber();
        const [walletId] = await trx('wallets').insert({
          user_id: userId,
          wallet_number: walletNumber,
          currency: 'INR',
          balance: 0.00,
          status: 'ACTIVE',
          created_at: db.fn.now(),
          updated_at: db.fn.now()
        });

        // System notification
        await trx('notifications').insert({
          user_id: userId,
          title: 'Welcome to Digital Wallet!',
          message: `Your account and wallet (${walletNumber}) have been created successfully.`,
          type: 'SYSTEM'
        });

        const user = { id: userId, name, email, phone, role };
        const token = generateToken(user);

        return { user, wallet: { id: walletId, wallet_number: walletNumber, balance: 0.00 }, token };
      });

      return res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: result
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;

      const user = await db('users').where({ email }).first();
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      if (!user.is_active) {
        return res.status(403).json({ success: false, message: 'Your account is deactivated. Please contact support.' });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      const wallet = await db('wallets').where({ user_id: user.id }).first();

      const userData = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      };

      const token = generateToken(userData);

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: userData,
          wallet: wallet ? { id: wallet.id, wallet_number: wallet.wallet_number, balance: Number(wallet.balance), status: wallet.status } : null,
          token
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Login failed', error: error.message });
    }
  }

  static async me(req, res) {
    try {
      const user = await db('users').where({ id: req.user.id }).first();
      const wallet = await db('wallets').where({ user_id: req.user.id }).first();

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            is_active: user.is_active,
            created_at: user.created_at
          },
          wallet: wallet ? {
            id: wallet.id,
            wallet_number: wallet.wallet_number,
            balance: Number(wallet.balance),
            currency: wallet.currency,
            status: wallet.status
          } : null
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Error fetching profile', error: error.message });
    }
  }

  static async forgotPassword(req, res) {
    try {
      const { email } = req.body;
      const user = await db('users').where({ email }).first();

      if (!user) {
        // Return 200 to prevent email enumeration
        return res.status(200).json({
          success: true,
          message: 'If an account exists with this email, a password reset token has been issued.'
        });
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetExpires = new Date(Date.now() + 3600000); // 1 hour

      await db('users').where({ id: user.id }).update({
        reset_password_token: resetToken,
        reset_password_expires: resetExpires
      });

      return res.status(200).json({
        success: true,
        message: 'Password reset token generated successfully.',
        demoResetToken: resetToken // Exposed for easy demo testing
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Forgot password request failed', error: error.message });
    }
  }

  static async resetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;

      const user = await db('users')
        .where({ reset_password_token: token })
        .andWhere('reset_password_expires', '>', new Date())
        .first();

      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);

      await db('users').where({ id: user.id }).update({
        password_hash: passwordHash,
        reset_password_token: null,
        reset_password_expires: null
      });

      // Notification
      await db('notifications').insert({
        user_id: user.id,
        title: 'Security Alert: Password Changed',
        message: 'Your wallet account password was successfully reset.',
        type: 'SECURITY'
      });

      return res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You can now login with your new password.'
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Password reset failed', error: error.message });
    }
  }
}

module.exports = AuthController;
