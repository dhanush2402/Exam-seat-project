const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Add classroom
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { exam_id, block, floor, room_number, bench_count } = req.body;
        if (!exam_id || !block || floor === undefined || !room_number || !bench_count) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Check if classroom already exists for this exam
        const existing = db.prepare('SELECT id FROM classrooms WHERE exam_id = ? AND block = ? AND room_number = ?')
            .get(exam_id, block.toUpperCase(), room_number);
        if (existing) {
            return res.status(409).json({ error: 'Classroom already exists for this exam' });
        }

        const result = db.prepare('INSERT INTO classrooms (exam_id, block, floor, room_number, bench_count) VALUES (?, ?, ?, ?, ?)')
            .run(exam_id, block.toUpperCase(), parseInt(floor), room_number, parseInt(bench_count));

        res.status(201).json({ id: result.lastInsertRowid, block: block.toUpperCase(), floor: parseInt(floor), room_number, bench_count: parseInt(bench_count) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get classrooms for an exam
router.get('/:examId', authenticateToken, (req, res) => {
    try {
        const classrooms = db.prepare('SELECT * FROM classrooms WHERE exam_id = ? ORDER BY block, floor, room_number')
            .all(req.params.examId);
        res.json(classrooms);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete classroom
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        db.prepare('DELETE FROM classrooms WHERE id = ?').run(req.params.id);
        res.json({ message: 'Classroom deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
