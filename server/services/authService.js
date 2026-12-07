const jwt = require('jsonwebtoken');
const config = require('../config/config');

const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role, email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpire,
  });
};

const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user);
  const options = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
  };
  res.status(statusCode).cookie('token', token, options).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};

module.exports = { generateToken, sendTokenResponse };
