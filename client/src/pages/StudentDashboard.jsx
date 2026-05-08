import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import axios from 'axios';

export default function StudentDashboard() {
    const { user, token, logout } = useAuth();
    const [allotment, setAllotment] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const api = axios.create({ headers: { Authorization: `Bearer ${token}` } });

    useEffect(() => {
        fetchAllotment();
    }, []);

    const fetchAllotment = async () => {
        try {
            const res = await api.get(`/api/allotment/student/${user.usn}`);
            setAllotment(res.data);
        } catch (err) {
            if (err.response?.status === 404) {
                setError('No seat allotment found yet. Please check back later.');
            } else {
                setError(err.response?.data?.error || 'Failed to load allotment');
            }
        } finally {
            setLoading(false);
        }
    };

    const seat = allotment[0];

    return (
        <>
            <nav className="navbar">
                <div className="navbar-brand">
                    <div className="icon">🎓</div>
                    <span>Exam Seat Allotment</span>
                </div>
                <div className="navbar-actions">
                    <span className="navbar-user">🧑‍🎓 {user.name} ({user.usn})</span>
                    <button className="btn btn-secondary btn-sm" onClick={logout}>Logout</button>
                </div>
            </nav>

            <div className="page-container animate-slide">
                <div className="seat-view">
                    <div className="page-header" style={{ textAlign: 'center' }}>
                        <h1 className="page-title">Your Seat Allotment</h1>
                        <p className="page-subtitle">Department: {user.department}</p>
                    </div>

                    {loading && (
                        <div className="loading-page">
                            <div className="loading-spinner" style={{ width: 40, height: 40 }}></div>
                            <p>Loading your seat information...</p>
                        </div>
                    )}

                    {error && !loading && (
                        <div className="alert alert-info">{error}</div>
                    )}

                    {seat && !loading && (
                        <div className="seat-card">
                            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                                📋 Seat Details
                            </h2>
                            {seat.subject_name && (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                    Subject: <strong style={{ color: 'var(--accent-green)' }}>{seat.subject_name} ({seat.subject_code})</strong>
                                </p>
                            )}
                            {seat.session && (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                    Session: <strong>{seat.session}</strong> | Period: <strong>{seat.period_number}</strong>
                                </p>
                            )}

                            <div className="seat-info">
                                <div className="seat-info-item">
                                    <div className="seat-info-label">Block</div>
                                    <div className="seat-info-value">{seat.block}</div>
                                </div>
                                <div className="seat-info-item">
                                    <div className="seat-info-label">Floor</div>
                                    <div className="seat-info-value">{seat.floor}</div>
                                </div>
                                <div className="seat-info-item">
                                    <div className="seat-info-label">Classroom</div>
                                    <div className="seat-info-value">{seat.room_number}</div>
                                </div>
                                <div className="seat-info-item">
                                    <div className="seat-info-label">Bench</div>
                                    <div className="seat-info-value">{seat.bench_number}</div>
                                </div>
                                <div className="seat-info-item" style={{ gridColumn: '1 / -1' }}>
                                    <div className="seat-info-label">Seat Side</div>
                                    <div className="seat-info-value" style={{ fontSize: '1.5rem' }}>
                                        {seat.seat_side === 'Left' ? '⬅️' : '➡️'} {seat.seat_side}
                                    </div>
                                </div>
                            </div>

                            <div className="instruction-banner">
                                ⚠️ Please report early to the allotted block and carry your ID card.
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
