// MediVault API server: Express + MySQL
import { randomBytes } from 'node:crypto';
import express from 'express';
import session from 'express-session';
import { authRouter } from './auth.js';
import { ApiError } from './db.js';
import { vaultRouter } from './vault.js';

const PORT = Number(process.env.PORT ?? 3000);
const app = express();

app.disable('x-powered-by');
app.use(express.static('dist')); // the built app, after `npm run build`

// Sessions are kept in memory, so restarting the server logs everyone out.
app.use(
  session({
    name: 'medivault',
    secret: process.env.SESSION_SECRET ?? randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  })
);

// Requiring JSON also stops plain HTML forms on other sites from posting here.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' && !req.is('application/json')) {
    throw new ApiError(415, 'Expected a JSON request.');
  }
  next();
});
app.use('/api', express.json({ limit: '40mb' }));

app.use('/api/auth', authRouter);
app.use('/api/vault', vaultRouter);
app.use('/api', () => {
  throw new ApiError(404, 'Not found.');
});

// Every error ends up here and is sent as { error: message }.
app.use((err, _req, res, _next) => {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The archive is too large to save (40 MB limit).' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request was not valid JSON.' });
  }
  console.error(err.code ?? '', err.message);
  if (err.fatal) {
    return res.status(503).json({ error: 'Cannot connect to the database. Is MySQL running?' });
  }
  // 1264, 1265, 1292, 1366, 1406: a value does not fit its column
  if ([1264, 1265, 1292, 1366, 1406].includes(err.errno)) {
    return res.status(422).json({ error: 'One of the values is too long or not valid.' });
  }
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, 'localhost', () => {
  console.log(`MediVault server running on http://localhost:${PORT}`);
});
