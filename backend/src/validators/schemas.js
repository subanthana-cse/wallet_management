const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().min(10).max(15).pattern(/^[0-9+--]+$/).required(),
  password: Joi.string().min(6).max(100).required(),
  role: Joi.string().valid('USER', 'ADMIN').optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required()
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

const amountSchema = Joi.object({
  amount: Joi.number().positive().precision(2).min(1).max(1000000).required(),
  remarks: Joi.string().max(255).allow('', null).optional()
});

const transferSchema = Joi.object({
  recipient: Joi.string().required(), // email, phone, or wallet_number
  amount: Joi.number().positive().precision(2).min(1).max(500000).required(),
  remarks: Joi.string().max(255).allow('', null).optional()
});

const reverseTransactionSchema = Joi.object({
  reason: Joi.string().min(5).max(255).required()
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  amountSchema,
  transferSchema,
  reverseTransactionSchema
};
