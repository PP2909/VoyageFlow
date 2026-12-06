const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const AppError = require('../utils/AppError');
const { isValidEmail } = require('../utils/validators');

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, role = 'traveller', phone = '', city = '', companyName = '' } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (!password || String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const allowedRoles = ['traveller', 'provider'];
    if (!allowedRoles.includes(role)) {
      throw new AppError('Role must be either traveller or provider.', 400);
    }
    if (role === 'provider' && !String(companyName || '').trim()) {
      throw new AppError('Company or agency name is required for Travel Partners.', 400);
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await userModel.create({
      name,
      email,
      passwordHash,
      role,
      phone,
      city,
      companyName,
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!isValidEmail(email) || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const userWithSecrets = await userModel.findByEmail(email, true);
    if (!userWithSecrets) {
      throw new AppError('Invalid email or password.', 401);
    }
    if (!userWithSecrets.isActive) {
      throw new AppError('This account has been deactivated by an administrator.', 403);
    }

    const isMatch = await bcrypt.compare(password, userWithSecrets.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = await userModel.findById(userWithSecrets.id);
    const token = signToken(user);

    res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
}

function getMe(req, res) {
  res.json({
    success: true,
    user: req.user,
  });
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, city, bio, companyName, preferences, savedTravellers } = req.body;

    if (name !== undefined && String(name).trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    if (savedTravellers !== undefined && !Array.isArray(savedTravellers)) {
      throw new AppError('Saved travellers must be an array.', 400);
    }

    const updated = await userModel.updateProfile(req.user.id, {
      name,
      phone,
      city,
      bio,
      companyName,
      preferences,
      savedTravellers,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required.', 400);
    }
    if (String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters long.', 400);
    }

    const userWithSecrets = await userModel.findById(req.user.id, true);
    const isMatch = await bcrypt.compare(currentPassword, userWithSecrets.passwordHash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 401);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(req.user.id, passwordHash);

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!isValidEmail(email)) {
      throw new AppError('Please enter a valid email address.', 400);
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account with that email exists, a reset code has been generated.',
      });
    }

    const token = crypto.randomBytes(4).toString('hex').toUpperCase();
    const expiresIso = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await userModel.setResetToken(email, token, expiresIso);

    res.json({
      success: true,
      message: 'Password reset code generated (demo sandbox mode).',
      demoResetToken: token,
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      throw new AppError('Reset code and new password are required.', 400);
    }
    if (String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters long.', 400);
    }

    const user = await userModel.findByResetToken(String(token).trim().toUpperCase());
    if (!user || !user.resetExpires || new Date(user.resetExpires) < new Date()) {
      throw new AppError('Invalid or expired reset code.', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(user.id, passwordHash);

    res.json({
      success: true,
      message: 'Password has been reset. You can now log in.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
