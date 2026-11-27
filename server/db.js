import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import bcrypt from 'bcryptjs';

const __dir = dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(join(__dir, 'cleen.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// ── Schema ────────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'citizen',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS complaints (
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
  );

  CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT,
    by_name TEXT,
    at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    stars INTEGER NOT NULL,
    UNIQUE(complaint_id, user_id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    vote INTEGER NOT NULL,
    UNIQUE(complaint_id, user_id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    message TEXT NOT NULL,
    complaint_id TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE SET NULL
  );
`);

// ── Seed data ─────────────────────────────────────────────────────────────────
const seedUsers = [
  { id: 'u1', name: 'Admin',        email: 'admin@cleenstreet.com',   password: 'admin123',   role: 'admin'   },
  { id: 'u2', name: 'Ravi Cleaner', email: 'cleaner@cleenstreet.com', password: 'cleaner123', role: 'cleaner' },
  { id: 'u3', name: 'Demo Citizen', email: 'user@cleenstreet.com',    password: 'user123',    role: 'citizen' },
];

const existing = db.prepare('SELECT id FROM users WHERE id = ?');
const insertUser = db.prepare(
  'INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
);
for (const u of seedUsers) {
  if (!existing.get(u.id)) {
    insertUser.run(u.id, u.name, u.email, bcrypt.hashSync(u.password, 10), u.role);
  }
}

// Seed 6 sample complaints if none exist
const anyComplaint = db.prepare('SELECT id FROM complaints LIMIT 1').get();
if (!anyComplaint) {
  const ago = (h) => new Date(Date.now() - h * 3_600_000).toISOString();
  const insC = db.prepare(
    `INSERT INTO complaints (id,title,category,description,address,lat,lng,status,reporter_id,cleaner_id,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  );
  const insH = db.prepare(
    `INSERT INTO complaint_history (complaint_id,status,note,by_name,at) VALUES (?,?,?,?,?)`
  );
  const insR = db.prepare(
    `INSERT INTO ratings (complaint_id,user_id,stars) VALUES (?,?,?)`
  );
  const insV = db.prepare(
    `INSERT INTO verifications (complaint_id,user_id,vote) VALUES (?,?,?)`
  );

  const seeds = [
    { id:'CS-1001', title:'Overflowing bin near the market',  cat:'Garbage',        status:'Pending',    h:5,   cl:null, hist:[['Pending',5,'Complaint submitted',null]] },
    { id:'CS-1002', title:'Blocked drain after rain',         cat:'Drain / Sewage', status:'Assigned',   h:20,  cl:'u2', hist:[['Pending',20,'Complaint submitted',null],['Assigned',18,'Assigned to Ravi Cleaner','Admin']] },
    { id:'CS-1003', title:'Plastic dumped by the roadside',   cat:'Plastic waste',  status:'In Progress',h:30,  cl:'u2', hist:[['Pending',30,'Complaint submitted',null],['Assigned',28,'Assigned to Ravi Cleaner','Admin'],['In Progress',2,'Cleaner started work','Ravi Cleaner']] },
    { id:'CS-1004', title:'Garbage heap near school gate',    cat:'Garbage',        status:'Resolved',   h:72,  cl:'u2', hist:[['Pending',72,'Complaint submitted',null],['Assigned',70,'Assigned to Ravi Cleaner','Admin'],['In Progress',60,'Cleaner started work','Ravi Cleaner'],['Resolved',48,'Work marked done','Ravi Cleaner']], rate:5, verify:1 },
    { id:'CS-1005', title:'Drain flooding the street',        cat:'Drain / Sewage', status:'Resolved',   h:100, cl:'u2', hist:[['Pending',100,'Complaint submitted',null],['Assigned',96,'Assigned to Ravi Cleaner','Admin'],['Resolved',70,'Work marked done','Ravi Cleaner']], rate:4, verify:1 },
    { id:'CS-1006', title:'Dumping behind the bus stand',     cat:'Illegal dumping',status:'Pending',    h:2,   cl:null, hist:[['Pending',2,'Complaint submitted',null]] },
  ];

  const addrs = [
    'Gandhi Market Road, Brahmapur','Station Road, Brahmapur',
    'Berhampur–Gopalpur Rd','Municipal School, Ganjam',
    'Lanjipalli, Brahmapur','New Bus Stand, Brahmapur',
  ];

  seeds.forEach((s, i) => {
    insC.run(s.id, s.title, s.cat, 'Waste has been piling up here for days. It smells bad and is a health risk.', addrs[i], 19.31 + i * 0.002, 84.79 + i * 0.0025, s.status, 'u3', s.cl, ago(s.h));
    s.hist.forEach(([st, h, note, by]) => insH.run(s.id, st, note, by, ago(h)));
    if (s.rate) insR.run(s.id, 'u3', s.rate);
    if (s.verify != null) insV.run(s.id, 'u3', s.verify);
  });
}

export default db;
