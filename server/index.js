import express from 'express';
import cors from 'cors';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';

import db from './db.js';
import { auth, requireRole, JWT_SECRET } from './middleware.js';

const __dir = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dir, 'uploads');
mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use('/uploads', express.static(uploadsDir));

// ── Multer (disk storage) ─────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_, file, cb) => cb(null, `${uuid()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10_000_000 } });

// Helper: build full complaint object from DB rows
function buildComplaint(row) {
  if (!row) return null;
  const history = db.prepare(
    'SELECT status, note, by_name AS by, at FROM complaint_history WHERE complaint_id = ? ORDER BY at ASC'
  ).all(row.id);
  const ratings = db.prepare(
    'SELECT user_id AS userId, stars FROM ratings WHERE complaint_id = ?'
  ).all(row.id);
  const verifications = db.prepare(
    'SELECT user_id AS userId, vote FROM verifications WHERE complaint_id = ?'
  ).all(row.id).map(v => ({ ...v, vote: Boolean(v.vote) }));
  const cleaner = row.cleaner_id
    ? db.prepare('SELECT name FROM users WHERE id = ?').get(row.cleaner_id)
    : null;
  const reporter = db.prepare('SELECT name FROM users WHERE id = ?').get(row.reporter_id);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    status: row.status,
    image: row.image_path ? `/uploads/${row.image_path}` : null,
    afterImage: row.after_image_path ? `/uploads/${row.after_image_path}` : null,
    reporterId: row.reporter_id,
    reporterName: reporter?.name || 'Unknown',
    cleanerId: row.cleaner_id || null,
    cleanerName: cleaner?.name || null,
    createdAt: row.created_at,
    history,
    ratings,
    verifications,
  };
}

function notify(userId, message, complaintId = null) {
  db.prepare(
    'INSERT INTO notifications (user_id, message, complaint_id) VALUES (?, ?, ?)'
  ).run(userId, message, complaintId);
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════════════════════════

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (!['citizen', 'cleaner'].includes(role)) return res.status(400).json({ error: 'Role must be citizen or cleaner.' });
  if (db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email)) {
    return res.status(409).json({ error: 'This email already has an account. Log in instead.' });
  }
  const id = uuid();
  db.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(id, name, email, bcrypt.hashSync(password, 10), role);
  const user = { id, name, email, role };
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const row = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Email or password is wrong. Try again.' });
  }
  const user = { id: row.id, name: row.name, email: row.email, role: row.role };
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

app.get('/api/auth/me', auth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json(row);
});

app.put('/api/auth/profile', auth, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
  res.json({ ok: true });
});

app.put('/api/auth/password', auth, (req, res) => {
  const { current, next: next_ } = req.body;
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current, row.password_hash))
    return res.status(400).json({ error: 'Current password is wrong.' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(bcrypt.hashSync(next_, 10), req.user.id);
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════════════════════
// COMPLAINTS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/complaints', (req, res) => {
  const rows = db.prepare('SELECT * FROM complaints ORDER BY created_at DESC').all();
  res.json(rows.map(buildComplaint));
});

app.get('/api/complaints/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(buildComplaint(row));
});

app.post('/api/complaints', auth, upload.single('image'), (req, res) => {
  const { title, category, description, address, lat, lng } = req.body;
  if (!title || !category || !description || !address || !lat || !lng) {
    return res.status(400).json({ error: 'All fields including location are required.' });
  }
  if (!req.file) return res.status(400).json({ error: 'A photo is required.' });

  const id = 'CS-' + Date.now().toString().slice(-6);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO complaints (id,title,category,description,address,lat,lng,status,image_path,reporter_id,created_at)
     VALUES (?,?,?,?,?,?,?,'Pending',?,?,?)`
  ).run(id, title, category, description, address, parseFloat(lat), parseFloat(lng), req.file.filename, req.user.id, now);
  db.prepare(
    'INSERT INTO complaint_history (complaint_id,status,note,by_name,at) VALUES (?,?,?,?,?)'
  ).run(id, 'Pending', 'Complaint submitted', req.user.name, now);

  res.status(201).json(buildComplaint(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id)));
});

app.patch('/api/complaints/:id/status', auth, upload.single('afterImage'), (req, res) => {
  const { status, note, cleanerId } = req.body;
  const row = db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });

  const validTransitions = {
    admin:   ['Pending','Assigned','In Progress','Resolved'],
    cleaner: ['Assigned','In Progress','Resolved'],
    citizen: [],
  };
  if (!validTransitions[req.user.role]?.includes(status))
    return res.status(403).json({ error: 'You cannot set that status.' });

  let newCleanerId = row.cleaner_id;
  let afterPath = row.after_image_path;

  if (status === 'Assigned' && cleanerId) {
    newCleanerId = cleanerId;
  }
  if (status === 'Assigned' && req.user.role === 'cleaner') {
    newCleanerId = req.user.id;
  }
  if (status === 'Pending') {
    newCleanerId = null;
    afterPath = null;
  }
  if (req.file) afterPath = req.file.filename;

  db.prepare(
    `UPDATE complaints SET status=?, cleaner_id=?, after_image_path=? WHERE id=?`
  ).run(status, newCleanerId, afterPath, row.id);

  const cleanerRow = newCleanerId ? db.prepare('SELECT name FROM users WHERE id = ?').get(newCleanerId) : null;
  const histNote = note || `Status changed to ${status}`;
  db.prepare('INSERT INTO complaint_history (complaint_id,status,note,by_name) VALUES (?,?,?,?)')
    .run(row.id, status, histNote, req.user.name);

  // Notify reporter on status changes
  if (row.reporter_id !== req.user.id) {
    notify(row.reporter_id, `Your complaint "${row.title}" is now ${status}.`, row.id);
  }
  // Notify assigned cleaner
  if (status === 'Assigned' && newCleanerId && newCleanerId !== req.user.id) {
    notify(newCleanerId, `You have been assigned to "${row.title}".`, row.id);
  }

  res.json(buildComplaint(db.prepare('SELECT * FROM complaints WHERE id = ?').get(row.id)));
});

app.delete('/api/complaints/:id', auth, requireRole('admin'), (req, res) => {
  const row = db.prepare('SELECT id FROM complaints WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM complaints WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ── Upload standalone image (for after-photo via JSON base64 fallback) ────────
app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  res.json({ path: `/uploads/${req.file.filename}` });
});

// ═══════════════════════════════════════════════════════════════════════════════
// RATINGS & VERIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════════

app.post('/api/complaints/:id/rate', auth, (req, res) => {
  const { stars } = req.body;
  if (!stars || stars < 1 || stars > 5) return res.status(400).json({ error: 'Stars must be 1–5.' });
  db.prepare(
    `INSERT INTO ratings (complaint_id, user_id, stars) VALUES (?, ?, ?)
     ON CONFLICT(complaint_id, user_id) DO UPDATE SET stars = excluded.stars`
  ).run(req.params.id, req.user.id, stars);
  const row = db.prepare('SELECT reporter_id, title FROM complaints WHERE id = ?').get(req.params.id);
  if (row && row.reporter_id !== req.user.id)
    notify(row.reporter_id, `Someone rated the cleanup of "${row.title}": ${stars} ★`, req.params.id);
  res.json({ ok: true });
});

app.post('/api/complaints/:id/verify', auth, (req, res) => {
  const { vote } = req.body; // boolean
  db.prepare(
    `INSERT INTO verifications (complaint_id, user_id, vote) VALUES (?, ?, ?)
     ON CONFLICT(complaint_id, user_id) DO UPDATE SET vote = excluded.vote`
  ).run(req.params.id, req.user.id, vote ? 1 : 0);
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/notifications', auth, (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30'
  ).all(req.user.id);
  res.json(rows);
});

app.patch('/api/notifications/read-all', auth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

app.patch('/api/notifications/:id/read', auth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN — users list
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/users', auth, requireRole('admin'), (req, res) => {
  const rows = db.prepare('SELECT id, name, email, role, created_at FROM users').all();
  res.json(rows);
});

// ═══════════════════════════════════════════════════════════════════════════════
// START
// ═══════════════════════════════════════════════════════════════════════════════

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅  Cleen Street API listening on http://localhost:${PORT}`));
