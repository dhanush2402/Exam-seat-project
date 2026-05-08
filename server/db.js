const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'exam.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    created_by INTEGER REFERENCES admins(id),
    status TEXT DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exam_periods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    department TEXT NOT NULL,
    period_number INTEGER NOT NULL,
    session TEXT NOT NULL CHECK(session IN ('Morning','Afternoon')),
    UNIQUE(exam_id, department, period_number)
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    department TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    period_number INTEGER NOT NULL DEFAULT 1,
    UNIQUE(exam_id, department, subject_code)
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usn TEXT NOT NULL,
    name TEXT NOT NULL,
    department TEXT NOT NULL,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    password_hash TEXT,
    UNIQUE(usn, exam_id)
  );

  CREATE TABLE IF NOT EXISTS classrooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    block TEXT NOT NULL,
    floor INTEGER NOT NULL,
    room_number TEXT NOT NULL,
    bench_count INTEGER NOT NULL,
    UNIQUE(exam_id, block, room_number)
  );

  CREATE TABLE IF NOT EXISTS seat_allotments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
    classroom_id INTEGER REFERENCES classrooms(id) ON DELETE CASCADE,
    bench_number INTEGER NOT NULL,
    seat_side TEXT NOT NULL CHECK(seat_side IN ('Left','Right')),
    period_number INTEGER NOT NULL DEFAULT 1,
    UNIQUE(exam_id, student_id, period_number)
  );
`);

// Seed default admin if not exists
const adminExists = db.prepare('SELECT id FROM admins WHERE username = ?').get('admin');
if (!adminExists) {
  const hash = bcrypt.hashSync('Admin@123', 10);
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('admin', hash);
  console.log('Default admin created: admin / Admin@123');
}

module.exports = db;
