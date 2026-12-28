const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

function parseYear(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  const str = String(value ?? '').trim();
  if (!str) return null;

  const directNum = Number(str);
  if (Number.isFinite(directNum)) {
    return Math.trunc(directNum);
  }

  const match = str.match(/\d+/);
  return match ? Number(match[0]) : null;
}

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'Student Management API is running' });
});

// Health & DB connection check
app.get('/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS solution');
    res.json({
      status: 'OK',
      database: 'Connected to TiDB',
      testResult: rows[0].solution
    });
  } catch (err) {
    console.error('DB connection error:', err.message);
    res.status(500).json({ status: 'ERROR', error: err.message });
  }
});

// Retrieve all students
app.get('/api/students', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    console.error('GET /api/students error:', err.message);
    res.status(500).json({ message: 'Failed to fetch students', error: err.message });
  }
});

// Register (create) a student
app.post('/api/students', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim();
  const department = String(req.body?.department ?? '').trim();
  const parsedYear = parseYear(req.body?.year);

  if (!name || !email || !department || parsedYear === null) {
    return res.status(400).json({
      message: 'name, email, department, and a valid year are required'
    });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO students (name, email, department, year) VALUES (?, ?, ?, ?)',
      [name, email, department, parsedYear]
    );
    res.status(201).json({
      id: result.insertId,
      name,
      email,
      department,
      year: parsedYear
    });
  } catch (err) {
    console.error('POST /api/students error:', err.message);
    res.status(500).json({ message: 'Failed to create student', error: err.message });
  }
});

// Update a student
app.put('/api/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid student ID' });
  }

  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim();
  const department = String(req.body?.department ?? '').trim();
  const parsedYear = parseYear(req.body?.year);

  if (!name || !email || !department || parsedYear === null) {
    return res.status(400).json({
      message: 'name, email, department, and a valid year are required'
    });
  }

  try {
    const [result] = await pool.query(
      'UPDATE students SET name = ?, email = ?, department = ?, year = ? WHERE id = ?',
      [name, email, department, parsedYear, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ id, name, email, department, year: parsedYear });
  } catch (err) {
    console.error('PUT /api/students/:id error:', err.message);
    res.status(500).json({ message: 'Failed to update student', error: err.message });
  }
});

// Delete a student
app.delete('/api/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid student ID' });
  }

  try {
    const [result] = await pool.query('DELETE FROM students WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    console.error('DELETE /api/students/:id error:', err.message);
    res.status(500).json({ message: 'Failed to delete student', error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
