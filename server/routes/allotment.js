const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { allocateSeats } = require('../utils/allocator');

const router = express.Router();

// Generate seat allotment
router.post('/generate', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { exam_id } = req.body;
        if (!exam_id) return res.status(400).json({ error: 'exam_id is required' });

        // Get students
        const students = db.prepare('SELECT * FROM students WHERE exam_id = ? ORDER BY department, usn').all(exam_id);
        if (students.length === 0) return res.status(400).json({ error: 'No students found for this exam' });

        // Get classrooms
        const classrooms = db.prepare('SELECT * FROM classrooms WHERE exam_id = ? ORDER BY block, floor, room_number').all(exam_id);
        if (classrooms.length === 0) return res.status(400).json({ error: 'No classrooms configured for this exam' });

        // Check capacity
        const totalSeats = classrooms.reduce((sum, c) => sum + c.bench_count * 2, 0);
        if (students.length > totalSeats) {
            return res.status(400).json({
                error: `Not enough seats. Students: ${students.length}, Available seats: ${totalSeats}. Add more classrooms.`
            });
        }

        // Clear existing allotments
        db.prepare('DELETE FROM seat_allotments WHERE exam_id = ?').run(exam_id);

        // Run allocation
        const allotments = allocateSeats(students, classrooms);

        // Insert allotments
        const insertStmt = db.prepare(
            'INSERT INTO seat_allotments (exam_id, student_id, classroom_id, bench_number, seat_side, period_number) VALUES (?, ?, ?, ?, ?, ?)'
        );

        const insertAll = db.transaction((allotments) => {
            for (const a of allotments) {
                insertStmt.run(exam_id, a.student_id, a.classroom_id, a.bench_number, a.seat_side, 1);
            }
        });

        insertAll(allotments);

        // Update exam status
        db.prepare("UPDATE exams SET status = 'allotted' WHERE id = ?").run(exam_id);

        res.json({
            message: `Seat allotment complete: ${allotments.length} seats assigned`,
            total_assigned: allotments.length,
            total_students: students.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get allotments for an exam
router.get('/:examId', authenticateToken, (req, res) => {
    try {
        const allotments = db.prepare(`
      SELECT sa.*, s.usn, s.name as student_name, s.department,
             c.block, c.floor, c.room_number, c.bench_count
      FROM seat_allotments sa
      JOIN students s ON sa.student_id = s.id
      JOIN classrooms c ON sa.classroom_id = c.id
      WHERE sa.exam_id = ?
      ORDER BY c.block, c.floor, c.room_number, sa.bench_number, sa.seat_side
    `).all(req.params.examId);

        res.json(allotments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get allotment for a specific student
router.get('/student/:usn', authenticateToken, (req, res) => {
    try {
        const allotment = db.prepare(`
      SELECT sa.*, s.usn, s.name as student_name, s.department,
             c.block, c.floor, c.room_number,
             sub.subject_name, sub.subject_code,
             ep.session, ep.period_number
      FROM seat_allotments sa
      JOIN students s ON sa.student_id = s.id
      JOIN classrooms c ON sa.classroom_id = c.id
      LEFT JOIN subjects sub ON sub.exam_id = sa.exam_id AND sub.department = s.department
      LEFT JOIN exam_periods ep ON ep.exam_id = sa.exam_id AND ep.department = s.department
      WHERE s.usn = ?
      ORDER BY sa.period_number
    `).all(req.params.usn.toUpperCase());

        if (allotment.length === 0) {
            return res.status(404).json({ error: 'No seat allotment found' });
        }

        res.json(allotment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
