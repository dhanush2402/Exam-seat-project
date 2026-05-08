const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Admin login
router.post('/admin-login', (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
        if (!admin) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const valid = bcrypt.compareSync(password, admin.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: admin.id, username: admin.username, role: 'admin' },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({ token, user: { id: admin.id, username: admin.username, role: 'admin' } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Student login
router.post('/student-login', (req, res) => {
    try {
        const { usn, password } = req.body;
        if (!usn || !password) {
            return res.status(400).json({ error: 'USN and password are required' });
        }

        const student = db.prepare('SELECT * FROM students WHERE usn = ? AND password_hash IS NOT NULL').get(usn.toUpperCase());
        if (!student) {
            return res.status(401).json({ error: 'Invalid credentials or student not registered' });
        }

        const valid = bcrypt.compareSync(password, student.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: student.id, usn: student.usn, department: student.department, role: 'student', exam_id: student.exam_id },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            token,
            user: { id: student.id, usn: student.usn, name: student.name, department: student.department, role: 'student', exam_id: student.exam_id }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
