// Register, log in, log out, and check who is logged in.
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { ApiError, pool } from './db.js';

export const authRouter = Router();

/** Lets a request through only if the user is logged in. */
export function requireLogin(req, res, next) {
  if (!req.session.userId) throw new ApiError(401, 'Please log in again.');
  next();
}

function readCredentials(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  return { email, password };
}

// A new session id at every login, so an old id cannot be reused.
function startSession(req, res, userId, email) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.email = email;
      res.json({ email });
      resolve();
    });
  });
}

authRouter.get('/me', (req, res) => {
  res.json({ email: req.session.email ?? null });
});

authRouter.post('/register', async (req, res) => {
  const { email, password } = readCredentials(req.body);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    throw new ApiError(422, 'Enter a valid email address.');
  }
  // bcrypt only reads the first 72 bytes of a password
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new ApiError(422, 'The password must be 8 to 72 characters long.');
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (email, password_hash) VALUES (?, ?)',
      [email, hash]
    );
    await startSession(req, res, result.insertId, email);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw err;
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = readCredentials(req.body);
  const [rows] = await pool.execute('SELECT id, password_hash FROM users WHERE email = ?', [
    email,
  ]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new ApiError(401, 'Wrong email or password.');
  }
  await startSession(req, res, user.id, email);
});

authRouter.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.json({ email: null });
  });
});
