import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';

export default function StudentLogin() {
    const [usn, setUsn] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await axios.post('/api/auth/student-login', { usn: usn.toUpperCase(), password });
            login(res.data.user, res.data.token);
            navigate('/student');
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container animate-slide">
                <div className="login-card">
                    <div className="login-header">
                        <div className="login-logo">🧑‍🎓</div>
                        <h1 className="login-title">Student Login</h1>
                        <p className="login-subtitle">View your exam seat allotment</p>
                    </div>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form className="login-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">USN (University Seat Number)</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 1XX21CS001"
                                value={usn}
                                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                                required
                                autoFocus
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <input
                                type="password"
                                className="form-control"
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? <><span className="loading-spinner"></span> Logging in...</> : '🔑 Login'}
                        </button>
                    </form>

                    <div className="login-footer">
                        Default password: <strong>student123</strong>
                        <br /><br />
                        <Link to="/">← Back to Home</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
