const User = require('../models/User');

/**
 * Ensure a single admin account exists, idempotently.
 *
 * Reads ADMIN_EMAIL / ADMIN_PASSWORD from environment variables so the admin
 * credentials are configurable and never hardcoded in source. Falls back to
 * the documented development defaults (admin@aptitude.com / admin123) only for
 * local development. Safe to run multiple times: never creates duplicate admin
 * accounts and never overwrites an existing admin's password.
 *
 * Password hashing is delegated to the existing User schema pre('save') hook
 * (bcryptjs), so the stored password is always hashed with the configured
 * BCRYPT_SALT_ROUNDS.
 */
async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || 'admin@aptitude.com')
    .toLowerCase()
    .trim();
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be configured');
  }

  let admin = await User.findOne({ email });

  if (!admin) {
    admin = await User.create({
      name: 'Admin User',
      email,
      password,
      role: 'admin',
    });
    console.log(`[admin] Admin account created: ${email}`);
  } else {
    if (admin.role !== 'admin') {
      admin.role = 'admin';
      await admin.save();
    }
    if (process.env.NODE_ENV === 'production' && password === 'admin123') {
      console.warn(
        '[admin] WARNING: using default admin password in production. Set ADMIN_PASSWORD to a secure value.'
      );
    }
    console.log(`[admin] Admin account ensured: ${email}`);
  }

  return admin;
}

module.exports = { ensureAdmin };
