const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.xlsx', '.xls', '.csv'].includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only Excel files (.xlsx, .xls, .csv) are allowed'));
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
});

// Upload students for a department
router.post('/students', authenticateToken, requireAdmin, upload.single('file'), (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

        const { exam_id, department } = req.body;
        if (!exam_id || !department) {
            return res.status(400).json({ error: 'exam_id and department are required' });
        }

        const dept = department.toUpperCase();

        // Parse Excel
        const workbook = XLSX.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet);

        if (rows.length === 0) {
            return res.status(400).json({ error: 'File is empty or has invalid format' });
        }

        // Validate columns exist
        const firstRow = rows[0];
        const hasUSN = Object.keys(firstRow).some(k => k.toLowerCase().includes('usn') || k.toLowerCase().includes('roll'));
        const hasName = Object.keys(firstRow).some(k => k.toLowerCase().includes('name'));

        if (!hasUSN || !hasName) {
            return res.status(400).json({ error: 'File must have USN/Roll and Name columns' });
        }

        // Find the column names
        const usnCol = Object.keys(firstRow).find(k => k.toLowerCase().includes('usn') || k.toLowerCase().includes('roll'));
        const nameCol = Object.keys(firstRow).find(k => k.toLowerCase().includes('name'));

        const defaultPassword = bcrypt.hashSync('student123', 10);

        const insertStmt = db.prepare('INSERT OR IGNORE INTO students (usn, name, department, exam_id, password_hash) VALUES (?, ?, ?, ?, ?)');

        let inserted = 0;
        let skipped = 0;

        const insertMany = db.transaction((rows) => {
            for (const row of rows) {
                const usn = String(row[usnCol] || '').trim().toUpperCase();
                const name = String(row[nameCol] || '').trim();
                if (!usn || !name) { skipped++; continue; }

                const result = insertStmt.run(usn, name, dept, parseInt(exam_id), defaultPassword);
                if (result.changes > 0) inserted++;
                else skipped++;
            }
        });

        insertMany(rows);

        // Clean up uploaded file
        fs.unlinkSync(req.file.path);

        res.json({
            message: `Upload complete: ${inserted} students added, ${skipped} skipped (duplicates/invalid)`,
            inserted,
            skipped
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get students by exam and department
router.get('/students/:examId', authenticateToken, (req, res) => {
    try {
        const { department } = req.query;
        let query = 'SELECT id, usn, name, department FROM students WHERE exam_id = ?';
        const params = [req.params.examId];

        if (department) {
            query += ' AND department = ?';
            params.push(department.toUpperCase());
        }

        query += ' ORDER BY department, usn';
        const students = db.prepare(query).all(...params);
        res.json(students);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete students of a department for an exam
router.delete('/students/:examId/:department', authenticateToken, requireAdmin, (req, res) => {
    try {
        db.prepare('DELETE FROM students WHERE exam_id = ? AND department = ?')
            .run(req.params.examId, req.params.department.toUpperCase());
        res.json({ message: 'Students deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
