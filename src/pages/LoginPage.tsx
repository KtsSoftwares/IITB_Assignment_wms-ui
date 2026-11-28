import React, { useState } from 'react';
import { Warehouse, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
    const { login } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await login(username.trim(), password);
        } catch (err: any) {
            setError(err.message || 'Invalid credentials');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="login-container">
            <div className="card login-card">
                <div className="login-header">
                    <Warehouse size={36} color="#2563eb" />
                    <h1>Shuttle WMS</h1>
                    <p>Sign in to access warehouse operations</p>
                </div>

                {error && (
                    <div className="alert alert-error" role="alert">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="form-stack">
                    <label className="form-field">
                        <span>Username</span>
                        <input
                            name="username"
                            type="text"
                            required
                            autoComplete="username"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="Enter username"
                        />
                    </label>

                    <label className="form-field">
                        <span>Password</span>
                        <input
                            name="password"
                            type="password"
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Enter password"
                        />
                    </label>

                    <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                        {submitting ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>
            </div>
        </div>
    );
};