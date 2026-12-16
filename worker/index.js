import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { hashPassword, verifyPassword, signJwt, verifyJwt } from './auth.js';
import { ensureDbReady, buildComplaints, buildComplaint } from './db.js';

const app = new Hono();

app.use('/api/*', cors());

// Ensure D1 binding exists and schema/seed is initialized
app.use('/api/*', async (c, next) => {
  if (!c.env.DB) {
    return c.json(
      { error: 'D1 database (binding: DB) is not configured yet in Cloudflare.' },
      503
    );
  }
  await ensureDbReady(c.env.DB);
  await next();
});

app.use('/uploads/*', async (c, next) => {
  if (c.env.DB) {
    await ensureDbReady(c.env.DB);
  }
  await next();
});

async function authMiddleware(c, next) {
  const token = c.req.header('authorization')?.split(' ')[1];
  if (!token) return c.json({ error: 'Not authenticated' }, 401);
  try {
    c.set('user', await verifyJwt(token, c.env.JWT_SECRET));
    await next();
  } catch {
    return c.json({ error: 'Token invalid or expired' }, 401);
  }
}

function requireRole(...roles) {
  return async (c, next) => {
    const user = c.get('user');
    if (!roles.includes(user?.role)) return c.json({ error: 'Forbidden' }, 403);
    await next();
  };
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function saveUpload(env, file) {
  const safeName = (file.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `${crypto.randomUUID()}-${safeName}`;
  const contentType = file.type || 'image/jpeg';
  const buffer = await file.arrayBuffer();

  if (buffer.byteLength > 10_000_000) {
    throw new Error('Image must be under 10 MB.');
  }

  if (env.UPLOADS) {
    await env.UPLOADS.put(key, buffer, { httpMetadata: { contentType } });
    return key;
  }

  // Fallback to D1 storage when R2 is not bound (keep under D1 1 MB row limit)
  if (buffer.byteLength > 720_000) {
    throw new Error('Image is too large (max ~700 KB without R2). Please choose a smaller photo.');
  }
  const b64 = arrayBufferToBase64(buffer);
  await env.DB.prepare('INSERT INTO media_files (key, content_type, data_base64) VALUES (?, ?, ?)')
    .bind(key, contentType, b64)
    .run();
  return key;
}

async function notify(db, userId, message, complaintId = null) {
  await db
    .prepare('INSERT INTO notifications (user_id, message, complaint_id) VALUES (?, ?, ?)')
    .bind(userId, message, complaintId)
    .run();
}

// ── Uploads ──────────────────────────────────────────────────────────────────
app.get('/uploads/:key', async (c) => {
  const key = c.req.param('key');

  if (c.env.UPLOADS) {
    const obj = await c.env.UPLOADS.get(key);
    if (obj) {
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }
  }

  if (c.env.DB) {
    const row = await c.env.DB.prepare('SELECT content_type, data_base64 FROM media_files WHERE key = ?')
      .bind(key)
      .first();
    if (row) {
      return new Response(base64ToUint8Array(row.data_base64), {
        headers: {
          'Content-Type': row.content_type || 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }
  }

  return c.json({ error: 'Image not found' }, 404);
});

// ── Auth Routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (c) => {
  const { name, email, password, role } = await c.req.json();
  if (!name || !email || !password) return c.json({ error: 'Name, email, and password required.' }, 400);
  if (!['citizen', 'cleaner'].includes(role)) return c.json({ error: 'Invalid role.' }, 400);

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
    .bind(email.trim())
    .first();
  if (existing) {
    return c.json({ error: 'Email already registered. Log in instead.' }, 409);
  }

  const id = crypto.randomUUID();
  const pwHash = await hashPassword(password);
  await c.env.DB.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .bind(id, name.trim(), email.trim(), pwHash, role)
    .run();

  const user = { id, name: name.trim(), email: email.trim(), role };
  const token = await signJwt(user, c.env.JWT_SECRET);
  return c.json({ user, token });
});

app.post('/api/auth/login', async (c) => {
  const { email, password } = await c.req.json();
  const row = await c.env.DB.prepare('SELECT * FROM users WHERE lower(email) = lower(?)')
    .bind((email || '').trim())
    .first();

  if (!row || !(await verifyPassword(password || '', row.password_hash))) {
    return c.json({ error: 'Invalid email or password.' }, 401);
  }

  const user = { id: row.id, name: row.name, email: row.email, role: row.role };
  const token = await signJwt(user, c.env.JWT_SECRET);
  return c.json({ user, token });
});

app.get('/api/auth/me', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const row = await c.env.DB.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .bind(authUser.id)
    .first();
  if (!row) return c.json({ error: 'User not found' }, 404);
  return c.json(row);
});

app.put('/api/auth/profile', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const { name } = await c.req.json();
  if (!name?.trim()) return c.json({ error: 'Name is required.' }, 400);
  await c.env.DB.prepare('UPDATE users SET name = ? WHERE id = ?')
    .bind(name.trim(), authUser.id)
    .run();
  return c.json({ ok: true });
});

app.put('/api/auth/password', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const { current, next: nextPw } = await c.req.json();
  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
    .bind(authUser.id)
    .first();
  if (!row || !(await verifyPassword(current || '', row.password_hash))) {
    return c.json({ error: 'Current password incorrect.' }, 400);
  }
  const newHash = await hashPassword(nextPw || '');
  await c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .bind(newHash, authUser.id)
    .run();
  return c.json({ ok: true });
});

// ── Complaint Routes ──────────────────────────────────────────────────────────
app.get('/api/complaints', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM complaints ORDER BY created_at DESC').all();
  return c.json(await buildComplaints(c.env.DB, results || []));
});

app.get('/api/complaints/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM complaints WHERE id = ?')
    .bind(c.req.param('id'))
    .first();
  if (!row) return c.json({ error: 'Complaint not found.' }, 404);
  return c.json(await buildComplaint(c.env.DB, row));
});

app.post('/api/complaints', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const fd = await c.req.formData();
  const title = fd.get('title');
  const category = fd.get('category');
  const description = fd.get('description');
  const address = fd.get('address');
  const lat = fd.get('lat');
  const lng = fd.get('lng');
  const image = fd.get('image');

  if (!title || !category || !description || !address || !lat || !lng) {
    return c.json({ error: 'All fields and location are required.' }, 400);
  }
  if (!image || typeof image === 'string') {
    return c.json({ error: 'A photo is required.' }, 400);
  }

  let imagePath;
  try {
    imagePath = await saveUpload(c.env, image);
  } catch (err) {
    return c.json({ error: err.message }, 400);
  }

  const id = 'CS-' + Date.now().toString().slice(-6);
  const now = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO complaints (id, title, category, description, address, lat, lng, status, image_path, reporter_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)`
    ).bind(
      id,
      String(title).trim(),
      String(category),
      String(description).trim(),
      String(address).trim(),
      Number.parseFloat(lat),
      Number.parseFloat(lng),
      imagePath,
      authUser.id,
      now
    ),
    c.env.DB.prepare(
      'INSERT INTO complaint_history (complaint_id, status, note, by_name, at) VALUES (?, ?, ?, ?, ?)'
    ).bind(id, 'Pending', 'Complaint submitted', authUser.name, now),
  ]);

  const created = await c.env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(id).first();
  return c.json(await buildComplaint(c.env.DB, created), 201);
});

app.patch('/api/complaints/:id/status', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const id = c.req.param('id');
  const row = await c.env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(id).first();
  if (!row) return c.json({ error: 'Complaint not found.' }, 404);

  const fd = await c.req.formData();
  const status = String(fd.get('status') || '');
  const note = fd.get('note') ? String(fd.get('note')) : '';
  const cleanerId = fd.get('cleanerId') ? String(fd.get('cleanerId')) : null;
  const afterImage = fd.get('afterImage');

  const allowed = {
    admin: ['Pending', 'Assigned', 'In Progress', 'Resolved'],
    cleaner: ['Assigned', 'In Progress', 'Resolved'],
    citizen: [],
  };
  if (!allowed[authUser.role]?.includes(status)) {
    return c.json({ error: 'Action not allowed for your role.' }, 403);
  }

  let newCleanerId = row.cleaner_id;
  let afterPath = row.after_image_path;

  if (status === 'Assigned') {
    newCleanerId = cleanerId || (authUser.role === 'cleaner' ? authUser.id : newCleanerId);
  }
  if (status === 'Pending') {
    newCleanerId = null;
    afterPath = null;
  }
  if (afterImage && typeof afterImage !== 'string') {
    try {
      afterPath = await saveUpload(c.env, afterImage);
    } catch (err) {
      return c.json({ error: err.message }, 400);
    }
  }

  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE complaints SET status = ?, cleaner_id = ?, after_image_path = ? WHERE id = ?').bind(
      status,
      newCleanerId,
      afterPath,
      row.id
    ),
    c.env.DB.prepare('INSERT INTO complaint_history (complaint_id, status, note, by_name) VALUES (?, ?, ?, ?)').bind(
      row.id,
      status,
      note || `Status changed to ${status}`,
      authUser.name
    ),
  ]);

  if (row.reporter_id !== authUser.id) {
    await notify(c.env.DB, row.reporter_id, `Status update: "${row.title}" is now ${status}.`, row.id);
  }
  if (status === 'Assigned' && newCleanerId && newCleanerId !== authUser.id) {
    await notify(c.env.DB, newCleanerId, `New assignment: "${row.title}".`, row.id);
  }

  const updated = await c.env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(row.id).first();
  return c.json(await buildComplaint(c.env.DB, updated));
});

app.delete('/api/complaints/:id', authMiddleware, requireRole('admin'), async (c) => {
  const id = c.req.param('id');
  const row = await c.env.DB.prepare('SELECT id FROM complaints WHERE id = ?').bind(id).first();
  if (!row) return c.json({ error: 'Not found' }, 404);
  await c.env.DB.prepare('DELETE FROM complaints WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ── Rating & Verification ─────────────────────────────────────────────────────
app.post('/api/complaints/:id/rate', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const { stars } = await c.req.json();
  if (!stars || stars < 1 || stars > 5) return c.json({ error: 'Stars must be 1 to 5.' }, 400);

  await c.env.DB.prepare(
    `INSERT INTO ratings (complaint_id, user_id, stars) VALUES (?, ?, ?)
     ON CONFLICT(complaint_id, user_id) DO UPDATE SET stars = excluded.stars`
  )
    .bind(c.req.param('id'), authUser.id, stars)
    .run();

  return c.json({ ok: true });
});

app.post('/api/complaints/:id/verify', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const { vote } = await c.req.json();
  await c.env.DB.prepare(
    `INSERT INTO verifications (complaint_id, user_id, vote) VALUES (?, ?, ?)
     ON CONFLICT(complaint_id, user_id) DO UPDATE SET vote = excluded.vote`
  )
    .bind(c.req.param('id'), authUser.id, vote ? 1 : 0)
    .run();

  return c.json({ ok: true });
});

// ── Notifications ─────────────────────────────────────────────────────────────
app.get('/api/notifications', authMiddleware, async (c) => {
  const authUser = c.get('user');
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30'
  )
    .bind(authUser.id)
    .all();
  return c.json(results || []);
});

app.patch('/api/notifications/read-all', authMiddleware, async (c) => {
  const authUser = c.get('user');
  await c.env.DB.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').bind(authUser.id).run();
  return c.json({ ok: true });
});

app.patch('/api/notifications/:id/read', authMiddleware, async (c) => {
  const authUser = c.get('user');
  await c.env.DB.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), authUser.id)
    .run();
  return c.json({ ok: true });
});

// ── Admin ─────────────────────────────────────────────────────────────────────
app.get('/api/users', authMiddleware, requireRole('admin'), async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, name, email, role, created_at FROM users').all();
  return c.json(results || []);
});

// Fallback to Cloudflare Static Assets (SPA)
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default app;
