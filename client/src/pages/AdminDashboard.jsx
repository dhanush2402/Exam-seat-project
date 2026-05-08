import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../App';
import axios from 'axios';

export default function AdminDashboard() {
    const { user, token, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('exams');
    const [exams, setExams] = useState([]);
    const [selectedExam, setSelectedExam] = useState(null);
    const [examDetail, setExamDetail] = useState(null);
    const [msg, setMsg] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    // Form states
    const [examName, setExamName] = useState('');
    const [examDate, setExamDate] = useState('');
    const [periodDept, setPeriodDept] = useState('');
    const [periodNum, setPeriodNum] = useState(1);
    const [periodSession, setPeriodSession] = useState('Morning');
    const [subDept, setSubDept] = useState('');
    const [subName, setSubName] = useState('');
    const [subCode, setSubCode] = useState('');
    const [subPeriod, setSubPeriod] = useState(1);
    const [uploadDept, setUploadDept] = useState('');
    const [block, setBlock] = useState('');
    const [floor, setFloor] = useState('');
    const [roomNumber, setRoomNumber] = useState('');
    const [benchCount, setBenchCount] = useState('');

    const [allotments, setAllotments] = useState([]);
    const fileInputRef = useRef(null);

    const api = axios.create({ headers: { Authorization: `Bearer ${token}` } });

    useEffect(() => { fetchExams(); }, []);
    useEffect(() => { if (selectedExam) fetchExamDetail(); }, [selectedExam]);

    const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 5000); };

    // === API calls ===
    const fetchExams = async () => {
        try {
            const res = await api.get('/api/exams');
            setExams(res.data);
            if (res.data.length > 0 && !selectedExam) setSelectedExam(res.data[0].id);
        } catch (err) { flash('error', 'Failed to load exams'); }
    };

    const fetchExamDetail = async () => {
        try {
            const res = await api.get(`/api/exams/${selectedExam}`);
            setExamDetail(res.data);
        } catch (err) { flash('error', 'Failed to load exam details'); }
    };

    const createExam = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/exams', { name: examName, date: examDate });
            flash('success', 'Exam created successfully!');
            setExamName(''); setExamDate('');
            fetchExams();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed to create exam'); }
    };

    const deleteExam = async (id) => {
        if (!confirm('Delete this exam and all related data?')) return;
        try {
            await api.delete(`/api/exams/${id}`);
            flash('success', 'Exam deleted');
            if (selectedExam === id) { setSelectedExam(null); setExamDetail(null); }
            fetchExams();
        } catch (err) { flash('error', 'Failed to delete exam'); }
    };

    const addPeriod = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/api/exams/${selectedExam}/periods`, {
                department: periodDept, period_number: periodNum, session: periodSession
            });
            flash('success', 'Period added');
            setPeriodDept(''); setPeriodNum(1);
            fetchExamDetail();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed to add period'); }
    };

    const deletePeriod = async (id) => {
        try {
            await api.delete(`/api/exams/periods/${id}`);
            fetchExamDetail();
        } catch (err) { flash('error', 'Failed to delete period'); }
    };

    const addSubject = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/api/exams/${selectedExam}/subjects`, {
                department: subDept, subject_name: subName, subject_code: subCode, period_number: subPeriod
            });
            flash('success', 'Subject added');
            setSubDept(''); setSubName(''); setSubCode('');
            fetchExamDetail();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed to add subject'); }
    };

    const deleteSubject = async (id) => {
        try {
            await api.delete(`/api/exams/subjects/${id}`);
            fetchExamDetail();
        } catch (err) { flash('error', 'Failed to delete subject'); }
    };

    const uploadStudents = async (e) => {
        e.preventDefault();
        const file = fileInputRef.current?.files[0];
        if (!file || !uploadDept) { flash('error', 'Select a department and file'); return; }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('exam_id', selectedExam);
        formData.append('department', uploadDept);

        setLoading(true);
        try {
            const res = await api.post('/api/upload/students', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            flash('success', res.data.message);
            fileInputRef.current.value = '';
            setUploadDept('');
            fetchExamDetail();
        } catch (err) {
            flash('error', err.response?.data?.error || 'Upload failed');
        } finally { setLoading(false); }
    };

    const deleteStudents = async (dept) => {
        if (!confirm(`Delete all ${dept} students for this exam?`)) return;
        try {
            await api.delete(`/api/upload/students/${selectedExam}/${dept}`);
            flash('success', `${dept} students deleted`);
            fetchExamDetail();
        } catch (err) { flash('error', 'Failed to delete students'); }
    };

    const addClassroom = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/classrooms', {
                exam_id: selectedExam, block, floor: parseInt(floor), room_number: roomNumber, bench_count: parseInt(benchCount)
            });
            flash('success', 'Classroom added');
            setBlock(''); setFloor(''); setRoomNumber(''); setBenchCount('');
            fetchExamDetail();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed to add classroom'); }
    };

    const deleteClassroom = async (id) => {
        try {
            await api.delete(`/api/classrooms/${id}`);
            fetchExamDetail();
        } catch (err) { flash('error', 'Failed to delete classroom'); }
    };

    const generateAllotment = async () => {
        setLoading(true);
        try {
            const res = await api.post('/api/allotment/generate', { exam_id: selectedExam });
            flash('success', res.data.message);
            fetchExamDetail();
            fetchAllotments();
        } catch (err) {
            flash('error', err.response?.data?.error || 'Allotment failed');
        } finally { setLoading(false); }
    };

    const fetchAllotments = async () => {
        try {
            const res = await api.get(`/api/allotment/${selectedExam}`);
            setAllotments(res.data);
        } catch (err) { flash('error', 'Failed to load allotments'); }
    };

    const downloadPDF = (type, param) => {
        const url = type === 'department'
            ? `/api/pdf/department/${selectedExam}/${param}`
            : `/api/pdf/classroom/${selectedExam}/${param}`;
        window.open(`${url}?token=${token}`, '_blank');
    };

    const tabs = [
        { id: 'exams', label: '📝 Exams' },
        { id: 'periods', label: '⏰ Periods' },
        { id: 'students', label: '👥 Students' },
        { id: 'subjects', label: '📚 Subjects' },
        { id: 'classrooms', label: '🏫 Classrooms' },
        { id: 'allotment', label: '🪑 Allotment' },
        { id: 'pdf', label: '📄 PDF' },
    ];

    return (
        <>
            <nav className="navbar">
                <div className="navbar-brand">
                    <div className="icon">🎓</div>
                    <span>Exam Seat Allotment</span>
                </div>
                <div className="navbar-actions">
                    <span className="navbar-user">👤 {user.username}</span>
                    <button className="btn btn-secondary btn-sm" onClick={logout}>Logout</button>
                </div>
            </nav>

            <div className="page-container">
                <div className="page-header">
                    <h1 className="page-title">Admin Dashboard</h1>
                    <p className="page-subtitle">Manage exams, students, classrooms, and seat allotments</p>
                </div>

                {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

                {/* Exam Selector */}
                {exams.length > 0 && activeTab !== 'exams' && (
                    <div style={{ marginBottom: 'var(--space-lg)' }}>
                        <div className="form-group">
                            <label className="form-label">Active Exam</label>
                            <select className="form-control" value={selectedExam || ''} onChange={(e) => setSelectedExam(parseInt(e.target.value))}>
                                {exams.map(ex => (
                                    <option key={ex.id} value={ex.id}>{ex.name} — {ex.date}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className="tabs">
                    {tabs.map(t => (
                        <button key={t.id} className={`tab ${activeTab === t.id ? 'active' : ''}`} onClick={() => { setActiveTab(t.id); if (t.id === 'allotment' && selectedExam) fetchAllotments(); }}>
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* ===== EXAMS TAB ===== */}
                {activeTab === 'exams' && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Create New Exam</h3></div>
                                <form onSubmit={createExam}>
                                    <div className="form-group">
                                        <label className="form-label">Exam Name</label>
                                        <input className="form-control" placeholder="e.g. Mid Term Exam 2026" value={examName} onChange={(e) => setExamName(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Exam Date</label>
                                        <input type="date" className="form-control" value={examDate} onChange={(e) => setExamDate(e.target.value)} required />
                                    </div>
                                    <button type="submit" className="btn btn-primary">➕ Create Exam</button>
                                </form>
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Existing Exams</h3></div>
                                {exams.length === 0 ? (
                                    <div className="empty-state"><div className="icon">📋</div><p>No exams created yet</p></div>
                                ) : (
                                    exams.map(ex => (
                                        <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                                            <div>
                                                <strong>{ex.name}</strong>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{ex.date} · <span className={`badge ${ex.status === 'allotted' ? 'badge-green' : 'badge-orange'}`}>{ex.status}</span></div>
                                            </div>
                                            <div className="flex-row">
                                                <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedExam(ex.id); setActiveTab('periods'); }}>Manage</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => deleteExam(ex.id)}>✕</button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== PERIODS TAB ===== */}
                {activeTab === 'periods' && selectedExam && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Add Period</h3></div>
                                <form onSubmit={addPeriod}>
                                    <div className="form-group">
                                        <label className="form-label">Department</label>
                                        <input className="form-control" placeholder="e.g. CS, IS, EC" value={periodDept} onChange={(e) => setPeriodDept(e.target.value.toUpperCase())} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Period Number</label>
                                        <input type="number" className="form-control" min="1" value={periodNum} onChange={(e) => setPeriodNum(parseInt(e.target.value))} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Session</label>
                                        <select className="form-control" value={periodSession} onChange={(e) => setPeriodSession(e.target.value)}>
                                            <option>Morning</option>
                                            <option>Afternoon</option>
                                        </select>
                                    </div>
                                    <button type="submit" className="btn btn-primary">➕ Add Period</button>
                                </form>
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Configured Periods</h3></div>
                                {(!examDetail?.periods || examDetail.periods.length === 0) ? (
                                    <div className="empty-state"><p>No periods configured</p></div>
                                ) : (
                                    <div className="table-wrapper">
                                        <table>
                                            <thead><tr><th>Dept</th><th>Period</th><th>Session</th><th></th></tr></thead>
                                            <tbody>
                                                {examDetail.periods.map(p => (
                                                    <tr key={p.id}>
                                                        <td><span className="badge badge-purple">{p.department}</span></td>
                                                        <td>{p.period_number}</td>
                                                        <td>{p.session}</td>
                                                        <td><button className="btn btn-danger btn-sm" onClick={() => deletePeriod(p.id)}>✕</button></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== STUDENTS TAB ===== */}
                {activeTab === 'students' && selectedExam && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Upload Students</h3></div>
                                <form onSubmit={uploadStudents}>
                                    <div className="form-group">
                                        <label className="form-label">Department</label>
                                        <input className="form-control" placeholder="e.g. CS" value={uploadDept} onChange={(e) => setUploadDept(e.target.value.toUpperCase())} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Excel File (.xlsx, .xls, .csv)</label>
                                        <input type="file" className="form-control" ref={fileInputRef} accept=".xlsx,.xls,.csv" required />
                                    </div>
                                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                                        File must have columns: USN (or Roll), Name
                                    </p>
                                    <button type="submit" className="btn btn-primary" disabled={loading}>
                                        {loading ? <><span className="loading-spinner"></span> Uploading...</> : '📤 Upload Students'}
                                    </button>
                                </form>
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Uploaded Students</h3></div>
                                {(!examDetail?.studentCount || examDetail.studentCount.length === 0) ? (
                                    <div className="empty-state"><div className="icon">👥</div><p>No students uploaded</p></div>
                                ) : (
                                    <>
                                        {examDetail.studentCount.map(sc => (
                                            <div key={sc.department} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                                                <div>
                                                    <span className="badge badge-purple">{sc.department}</span>
                                                    <span style={{ marginLeft: '0.5rem', fontSize: '0.85rem' }}>{sc.count} students</span>
                                                </div>
                                                <button className="btn btn-danger btn-sm" onClick={() => deleteStudents(sc.department)}>Delete</button>
                                            </div>
                                        ))}
                                        <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                            Total: <strong>{examDetail.studentCount.reduce((s, c) => s + c.count, 0)}</strong> students
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== SUBJECTS TAB ===== */}
                {activeTab === 'subjects' && selectedExam && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Add Subject</h3></div>
                                <form onSubmit={addSubject}>
                                    <div className="form-group">
                                        <label className="form-label">Department</label>
                                        <input className="form-control" placeholder="e.g. CS" value={subDept} onChange={(e) => setSubDept(e.target.value.toUpperCase())} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Subject Name</label>
                                        <input className="form-control" placeholder="e.g. Data Structures" value={subName} onChange={(e) => setSubName(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Subject Code</label>
                                        <input className="form-control" placeholder="e.g. 21CS35" value={subCode} onChange={(e) => setSubCode(e.target.value.toUpperCase())} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Period Number</label>
                                        <input type="number" className="form-control" min="1" value={subPeriod} onChange={(e) => setSubPeriod(parseInt(e.target.value))} />
                                    </div>
                                    <button type="submit" className="btn btn-primary">➕ Add Subject</button>
                                </form>
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Configured Subjects</h3></div>
                                {(!examDetail?.subjects || examDetail.subjects.length === 0) ? (
                                    <div className="empty-state"><p>No subjects added</p></div>
                                ) : (
                                    <div className="table-wrapper">
                                        <table>
                                            <thead><tr><th>Dept</th><th>Subject</th><th>Code</th><th>Period</th><th></th></tr></thead>
                                            <tbody>
                                                {examDetail.subjects.map(s => (
                                                    <tr key={s.id}>
                                                        <td><span className="badge badge-purple">{s.department}</span></td>
                                                        <td>{s.subject_name}</td>
                                                        <td><code>{s.subject_code}</code></td>
                                                        <td>{s.period_number}</td>
                                                        <td><button className="btn btn-danger btn-sm" onClick={() => deleteSubject(s.id)}>✕</button></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== CLASSROOMS TAB ===== */}
                {activeTab === 'classrooms' && selectedExam && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Add Classroom</h3></div>
                                <form onSubmit={addClassroom}>
                                    <div className="form-group">
                                        <label className="form-label">Block</label>
                                        <input className="form-control" placeholder="e.g. A, B, Main" value={block} onChange={(e) => setBlock(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Floor</label>
                                        <input type="number" className="form-control" placeholder="e.g. 4" min="0" value={floor} onChange={(e) => setFloor(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Room Number</label>
                                        <input className="form-control" placeholder="e.g. 401" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Number of Benches</label>
                                        <input type="number" className="form-control" placeholder="e.g. 30" min="1" value={benchCount} onChange={(e) => setBenchCount(e.target.value)} required />
                                    </div>
                                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                                        Each bench has 2 seats (Left & Right)
                                    </p>
                                    <button type="submit" className="btn btn-primary">➕ Add Classroom</button>
                                </form>
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">Configured Classrooms</h3></div>
                                {(!examDetail?.classrooms || examDetail.classrooms.length === 0) ? (
                                    <div className="empty-state"><div className="icon">🏫</div><p>No classrooms added</p></div>
                                ) : (
                                    <>
                                        <div className="table-wrapper">
                                            <table>
                                                <thead><tr><th>Block</th><th>Floor</th><th>Room</th><th>Benches</th><th>Seats</th><th></th></tr></thead>
                                                <tbody>
                                                    {examDetail.classrooms.map(c => (
                                                        <tr key={c.id}>
                                                            <td><span className="badge badge-green">{c.block}</span></td>
                                                            <td>{c.floor}</td>
                                                            <td>{c.room_number}</td>
                                                            <td>{c.bench_count}</td>
                                                            <td>{c.bench_count * 2}</td>
                                                            <td><button className="btn btn-danger btn-sm" onClick={() => deleteClassroom(c.id)}>✕</button></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                        <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                            Total capacity: <strong>{examDetail.classrooms.reduce((s, c) => s + c.bench_count * 2, 0)}</strong> seats
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== ALLOTMENT TAB ===== */}
                {activeTab === 'allotment' && selectedExam && (
                    <div className="animate-fade">
                        {/* Stats */}
                        {examDetail && (
                            <div className="grid-3" style={{ marginBottom: 'var(--space-xl)' }}>
                                <div className="stat-card">
                                    <div className="stat-value">{examDetail.studentCount?.reduce((s, c) => s + c.count, 0) || 0}</div>
                                    <div className="stat-label">Total Students</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-value">{examDetail.classrooms?.reduce((s, c) => s + c.bench_count * 2, 0) || 0}</div>
                                    <div className="stat-label">Available Seats</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-value">{examDetail.allotmentCount || 0}</div>
                                    <div className="stat-label">Seats Assigned</div>
                                </div>
                            </div>
                        )}

                        <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                            <div className="card-header">
                                <h3 className="card-title">Generate Seat Allotment</h3>
                                <button className="btn btn-success btn-lg" onClick={generateAllotment} disabled={loading}>
                                    {loading ? <><span className="loading-spinner"></span> Generating...</> : '🪑 Generate Allotment'}
                                </button>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                This will pair different departments and assign seats bench-by-bench ensuring no two students from the same department sit on the same bench.
                                {examDetail?.allotmentCount > 0 && <strong style={{ color: 'var(--accent-orange)' }}> ⚠️ This will replace the existing allotment.</strong>}
                            </p>
                        </div>

                        {/* Allotment Table */}
                        {allotments.length > 0 && (
                            <div className="card">
                                <div className="card-header">
                                    <h3 className="card-title">Allotment Results ({allotments.length} seats)</h3>
                                </div>
                                <div className="table-wrapper">
                                    <table>
                                        <thead>
                                            <tr><th>USN</th><th>Name</th><th>Dept</th><th>Block</th><th>Floor</th><th>Room</th><th>Bench</th><th>Side</th></tr>
                                        </thead>
                                        <tbody>
                                            {allotments.slice(0, 100).map((a, i) => (
                                                <tr key={i}>
                                                    <td><code>{a.usn}</code></td>
                                                    <td>{a.student_name}</td>
                                                    <td><span className="badge badge-purple">{a.department}</span></td>
                                                    <td>{a.block}</td>
                                                    <td>{a.floor}</td>
                                                    <td>{a.room_number}</td>
                                                    <td>{a.bench_number}</td>
                                                    <td><span className={`badge ${a.seat_side === 'Left' ? 'badge-green' : 'badge-orange'}`}>{a.seat_side}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {allotments.length > 100 && (
                                    <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        Showing 100 of {allotments.length} records. Download PDF for full list.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ===== PDF TAB ===== */}
                {activeTab === 'pdf' && selectedExam && (
                    <div className="animate-fade">
                        <div className="grid-2">
                            <div className="card">
                                <div className="card-header"><h3 className="card-title">📄 Department-wise PDF</h3></div>
                                {(!examDetail?.studentCount || examDetail.studentCount.length === 0) ? (
                                    <div className="empty-state"><p>No students to generate PDF for</p></div>
                                ) : (
                                    <div>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                                            Download seat allotment PDF for each department
                                        </p>
                                        {examDetail.studentCount.map(sc => (
                                            <div key={sc.department} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                                                <span><span className="badge badge-purple">{sc.department}</span> — {sc.count} students</span>
                                                <button className="btn btn-primary btn-sm" onClick={() => downloadPDF('department', sc.department)}>📥 Download</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="card">
                                <div className="card-header"><h3 className="card-title">🏫 Classroom-wise PDF</h3></div>
                                {(!examDetail?.classrooms || examDetail.classrooms.length === 0) ? (
                                    <div className="empty-state"><p>No classrooms to generate PDF for</p></div>
                                ) : (
                                    <div>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                                            Download seat allotment PDF for each classroom
                                        </p>
                                        {examDetail.classrooms.map(c => (
                                            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                                                <span>Block <span className="badge badge-green">{c.block}</span> · Floor {c.floor} · Room {c.room_number}</span>
                                                <button className="btn btn-primary btn-sm" onClick={() => downloadPDF('classroom', c.id)}>📥 Download</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* No exam selected warning */}
                {activeTab !== 'exams' && !selectedExam && (
                    <div className="alert alert-info">Please create or select an exam first from the "Exams" tab.</div>
                )}
            </div>
        </>
    );
}
