import { hashPassword } from './auth.js';

let initPromise = null;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'citizen',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS complaints (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    address TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    image_path TEXT,
    after_image_path TEXT,
    reporter_id TEXT NOT NULL,
    cleaner_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (reporter_id) REFERENCES users(id),
    FOREIGN KEY (cleaner_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT,
    by_name TEXT,
    at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    stars INTEGER NOT NULL,
    UNIQUE(complaint_id, user_id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    vote INTEGER NOT NULL,
    UNIQUE(complaint_id, user_id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    message TEXT NOT NULL,
    complaint_id TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS media_files (
    key TEXT PRIMARY KEY,
    content_type TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
];

async function runSchemaAndSeed(db) {
  try {
    const fastCheck = await db.prepare('SELECT 1 AS ok FROM users LIMIT 1').first();
    if (fastCheck?.ok === 1) return;
  } catch {
    // Table does not exist yet; proceed with schema creation & seeding
  }

  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));

  const existingUser = await db.prepare('SELECT id FROM users LIMIT 1').first();
  if (!existingUser) {
    const seedUsers = [
      { id: 'u1', name: 'Admin', email: 'admin@cleenstreet.com', password: 'admin123', role: 'admin' },
      { id: 'u2', name: 'Ravi Cleaner', email: 'cleaner@cleenstreet.com', password: 'cleaner123', role: 'cleaner' },
      { id: 'u3', name: 'Demo Citizen', email: 'user@cleenstreet.com', password: 'user123', role: 'citizen' },
    ];

    const userStmts = [];
    for (const u of seedUsers) {
      const pwHash = await hashPassword(u.password);
      userStmts.push(
        db
          .prepare('INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)')
          .bind(u.id, u.name, u.email, pwHash, u.role)
      );
    }
    await db.batch(userStmts);
  }

  const anyComplaint = await db.prepare('SELECT id FROM complaints LIMIT 1').first();
  if (!anyComplaint) {
    const ago = (h) => new Date(Date.now() - h * 3_600_000).toISOString();
    const seeds = [
      { id: 'CS-1001', title: 'Overflowing bin near the market', cat: 'Garbage', status: 'Pending', h: 5, cl: null, hist: [['Pending', 5, 'Complaint submitted', null]] },
      { id: 'CS-1002', title: 'Blocked drain after rain', cat: 'Drain / Sewage', status: 'Assigned', h: 20, cl: 'u2', hist: [['Pending', 20, 'Complaint submitted', null], ['Assigned', 18, 'Assigned to Ravi Cleaner', 'Admin']] },
      { id: 'CS-1003', title: 'Plastic dumped by the roadside', cat: 'Plastic waste', status: 'In Progress', h: 30, cl: 'u2', hist: [['Pending', 30, 'Complaint submitted', null], ['Assigned', 28, 'Assigned to Ravi Cleaner', 'Admin'], ['In Progress', 2, 'Cleaner started work', 'Ravi Cleaner']] },
      { id: 'CS-1004', title: 'Garbage heap near school gate', cat: 'Garbage', status: 'Resolved', h: 72, cl: 'u2', hist: [['Pending', 72, 'Complaint submitted', null], ['Assigned', 70, 'Assigned to Ravi Cleaner', 'Admin'], ['In Progress', 60, 'Cleaner started work', 'Ravi Cleaner'], ['Resolved', 48, 'Work marked done', 'Ravi Cleaner']], rate: 5, verify: 1 },
      { id: 'CS-1005', title: 'Drain flooding the street', cat: 'Drain / Sewage', status: 'Resolved', h: 100, cl: 'u2', hist: [['Pending', 100, 'Complaint submitted', null], ['Assigned', 96, 'Assigned to Ravi Cleaner', 'Admin'], ['Resolved', 70, 'Work marked done', 'Ravi Cleaner']], rate: 4, verify: 1 },
      { id: 'CS-1006', title: 'Dumping behind the bus stand', cat: 'Illegal dumping', status: 'Pending', h: 2, cl: null, hist: [['Pending', 2, 'Complaint submitted', null]] },
    ];
    const addrs = [
      'Gandhi Market Road, Brahmapur',
      'Station Road, Brahmapur',
      'Berhampur–Gopalpur Rd',
      'Municipal School, Ganjam',
      'Lanjipalli, Brahmapur',
      'New Bus Stand, Brahmapur',
    ];

    const stmts = [];
    seeds.forEach((s, i) => {
      stmts.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO complaints (id,title,category,description,address,lat,lng,status,reporter_id,cleaner_id,created_at)
             VALUES (?,?,?,?,?,?,?,?,?,?,?)`
          )
          .bind(
            s.id,
            s.title,
            s.cat,
            'Waste has been piling up here for days. It smells bad and is a health risk.',
            addrs[i],
            19.31 + i * 0.002,
            84.79 + i * 0.0025,
            s.status,
            'u3',
            s.cl,
            ago(s.h)
          )
      );
      s.hist.forEach(([st, h, note, by]) => {
        stmts.push(
          db
            .prepare('INSERT INTO complaint_history (complaint_id,status,note,by_name,at) VALUES (?,?,?,?,?)')
            .bind(s.id, st, note, by, ago(h))
        );
      });
      if (s.rate) {
        stmts.push(
          db
            .prepare('INSERT OR IGNORE INTO ratings (complaint_id,user_id,stars) VALUES (?,?,?)')
            .bind(s.id, 'u3', s.rate)
        );
      }
      if (s.verify != null) {
        stmts.push(
          db
            .prepare('INSERT OR IGNORE INTO verifications (complaint_id,user_id,vote) VALUES (?,?,?)')
            .bind(s.id, 'u3', s.verify)
        );
      }
    });
    await db.batch(stmts);
  }
}

export async function ensureDbReady(db) {
  if (!initPromise) {
    initPromise = runSchemaAndSeed(db).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function buildComplaints(db, rows) {
  if (!rows || rows.length === 0) return [];

  const [historyRes, ratingsRes, verificationsRes, usersRes] = await db.batch([
    db.prepare('SELECT complaint_id, status, note, by_name AS by, at FROM complaint_history ORDER BY at ASC'),
    db.prepare('SELECT complaint_id, user_id AS userId, stars FROM ratings'),
    db.prepare('SELECT complaint_id, user_id AS userId, vote FROM verifications'),
    db.prepare('SELECT id, name FROM users'),
  ]);

  const userNameById = new Map((usersRes.results || []).map((u) => [u.id, u.name]));

  const groupBy = (list, fn) => {
    const map = new Map();
    for (const item of list || []) {
      const k = item.complaint_id;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(fn(item));
    }
    return map;
  };

  const historyMap = groupBy(historyRes.results, ({ status, note, by, at }) => ({ status, note, by, at }));
  const ratingsMap = groupBy(ratingsRes.results, ({ userId, stars }) => ({ userId, stars }));
  const verifyMap = groupBy(verificationsRes.results, ({ userId, vote }) => ({
    userId,
    vote: Boolean(vote),
  }));

  return rows.map((row) => ({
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
    reporterName: userNameById.get(row.reporter_id) || 'Citizen',
    cleanerId: row.cleaner_id || null,
    cleanerName: row.cleaner_id ? userNameById.get(row.cleaner_id) || null : null,
    createdAt: row.created_at,
    history: historyMap.get(row.id) || [],
    ratings: ratingsMap.get(row.id) || [],
    verifications: verifyMap.get(row.id) || [],
  }));
}

export async function buildComplaint(db, row) {
  if (!row) return null;
  const list = await buildComplaints(db, [row]);
  return list[0] || null;
}
