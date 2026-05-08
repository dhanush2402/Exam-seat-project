const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all exams
router.get('/', authenticateToken, (req, res) => {
    try {
        const exams = db.prepare('SELECT * FROM exams ORDER BY created_at DESC').all();
        res.json(exams);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single exam with details
router.get('/:id', authenticateToken, (req, res) => {
    try {
        const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.id);
        if (!exam) return res.status(404).json({ error: 'Exam not found' });

        const periods = db.prepare('SELECT * FROM exam_periods WHERE exam_id = ? ORDER BY department, period_number').all(req.params.id);
        const subjects = db.prepare('SELECT * FROM subjects WHERE exam_id = ? ORDER BY department').all(req.params.id);
        const classrooms = db.prepare('SELECT * FROM classrooms WHERE exam_id = ? ORDER BY block, floor, room_number').all(req.params.id);
        const studentCount = db.prepare('SELECT department, COUNT(*) as count FROM students WHERE exam_id = ? GROUP BY department').all(req.params.id);
        const allotmentCount = db.prepare('SELECT COUNT(*) as count FROM seat_allotments WHERE exam_id = ?').get(req.params.id);

        res.json({ ...exam, periods, subjects, classrooms, studentCount, allotmentCount: allotmentCount.count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create exam
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { name, date } = req.body;
        if (!name || !date) return res.status(400).json({ error: 'Name and date are required' });

        const result = db.prepare('INSERT INTO exams (name, date, created_by) VALUES (?, ?, ?)').run(name, date, req.user.id);
        res.status(201).json({ id: result.lastInsertRowid, name, date });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete exam
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        db.prepare('DELETE FROM exams WHERE id = ?').run(req.params.id);
        res.json({ message: 'Exam deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// === Periods ===
router.post('/:id/periods', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { department, period_number, session } = req.body;
        if (!department || !period_number || !session) {
            return res.status(400).json({ error: 'Department, period number, and session are required' });
        }
        const result = db.prepare('INSERT INTO exam_periods (exam_id, department, period_number, session) VALUES (?, ?, ?, ?)')
            .run(req.params.id, department.toUpperCase(), period_number, session);
        res.status(201).json({ id: result.lastInsertRowid });
    } catch (err) {
        if (err.message.includes('UNIQUE')) {
            return res.status(409).json({ error: 'This period already exists for this department' });
        }
        res.status(500).json({ error: err.message });
    }
});

router.delete('/periods/:periodId', authenticateToken, requireAdmin, (req, res) => {
    try {
        db.prepare('DELETE FROM exam_periods WHERE id = ?').run(req.params.periodId);
        res.json({ message: 'Period deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// === Subjects ===
router.post('/:id/subjects', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { department, subject_name, subject_code, period_number } = req.body;
        if (!department || !subject_name || !subject_code) {
            return res.status(400).json({ error: 'Department, subject name, and subject code are required' });
        }
        const result = db.prepare('INSERT INTO subjects (exam_id, department, subject_name, subject_code, period_number) VALUES (?, ?, ?, ?, ?)')
            .run(req.params.id, department.toUpperCase(), subject_name, subject_code.toUpperCase(), period_number || 1);
        res.status(201).json({ id: result.lastInsertRowid });
    } catch (err) {
        if (err.message.includes('UNIQUE')) {
            return res.status(409).json({ error: 'This subject code already exists for this department' });
        }
        res.status(500).json({ error: err.message });
    }
});

router.delete('/subjects/:subjectId', authenticateToken, requireAdmin, (req, res) => {
    try {
        db.prepare('DELETE FROM subjects WHERE id = ?').run(req.params.subjectId);
        res.json({ message: 'Subject deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
