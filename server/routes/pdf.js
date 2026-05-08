const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');
const { generateClassroomPDF, generateDepartmentPDF } = require('../utils/pdfGenerator');

const router = express.Router();

// Middleware: accept token from query string for PDF downloads (new tabs)
function pdfAuth(req, res, next) {
    const token = req.query.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);
    if (!token) return res.status(401).json({ error: 'Token required' });
    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Invalid token' });
    }
}

// Department-wise PDF
router.get('/department/:examId/:department', pdfAuth, (req, res) => {
    try {
        const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.examId);
        if (!exam) return res.status(404).json({ error: 'Exam not found' });

        const dept = req.params.department.toUpperCase();

        const allotments = db.prepare(`
      SELECT sa.bench_number, sa.seat_side, s.usn, s.name as student_name, s.department,
             c.block, c.floor, c.room_number
      FROM seat_allotments sa
      JOIN students s ON sa.student_id = s.id
      JOIN classrooms c ON sa.classroom_id = c.id
      WHERE sa.exam_id = ? AND s.department = ?
      ORDER BY c.block, c.floor, c.room_number, sa.bench_number
    `).all(req.params.examId, dept);

        if (allotments.length === 0) {
            return res.status(404).json({ error: 'No allotments found for this department' });
        }

        const subjects = db.prepare('SELECT * FROM subjects WHERE exam_id = ? AND department = ?')
            .all(req.params.examId, dept);

        generateDepartmentPDF(res, { exam, department: dept, allotments, subjects });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Classroom-wise PDF
router.get('/classroom/:examId/:classroomId', pdfAuth, (req, res) => {
    try {
        const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.examId);
        if (!exam) return res.status(404).json({ error: 'Exam not found' });

        const classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(req.params.classroomId);
        if (!classroom) return res.status(404).json({ error: 'Classroom not found' });

        const allotments = db.prepare(`
      SELECT sa.bench_number, sa.seat_side, s.usn, s.name as student_name, s.department
      FROM seat_allotments sa
      JOIN students s ON sa.student_id = s.id
      WHERE sa.classroom_id = ?
      ORDER BY sa.bench_number, sa.seat_side
    `).all(req.params.classroomId);

        // Get all subjects for departments in this classroom
        const departments = [...new Set(allotments.map(a => a.department))];
        const subjects = [];
        for (const dept of departments) {
            const subs = db.prepare('SELECT * FROM subjects WHERE exam_id = ? AND department = ?')
                .all(req.params.examId, dept);
            subjects.push(...subs);
        }

        generateClassroomPDF(res, { exam, classroom, allotments, subjects });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
