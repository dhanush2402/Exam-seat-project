import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';

export default function AdminLogin() {
    const [username, setUsername] = useState('Admin');
    const [password, setPassword] = useState('Admin@24');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await axios.post('/api/auth/admin-login', { username, password });
            login(res.data.user, res.data.token);
            navigate('/admin');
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
                        <div className="login-logo">🔐</div>
                        <h1 className="login-title">Admin Login</h1>
                        <p className="login-subtitle">Exam Seat Allotment System</p>
                    </div>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form className="login-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Username</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Enter admin username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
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
                            {loading ? <><span className="loading-spinner"></span> Logging in...</> : '🔑 Login as Admin'}
                        </button>
                    </form>

                    <div className="login-footer">
                        <Link to="/">← Back to Home</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
