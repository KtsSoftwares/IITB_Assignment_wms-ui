import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2, KeyRound, CircleX } from 'lucide-react';
import type { UserProfile, UserRole } from '../types';
import { apiRequest } from '../api/client';

export const UserAdminPanel: React.FC<{ currentUserId: number }> = ({ currentUserId }) => {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<UserRole>('TECHNICIAN');
    const [feedback, setFeedback] = useState('');
    const [error, setError] = useState('');

    const loadUsers = async () => {
        try {
            const list = await apiRequest<UserProfile[]>('/api/users/');
            setUsers(list);
        } catch (err: any) {
            setError(err.message || 'Failed to load users');
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setFeedback('');
        try {
            await apiRequest('/api/users/', {
                method: 'POST',
                body: JSON.stringify({ username: username.trim(), password, role }),
            });
            setUsername('');
            setPassword('');
            setFeedback('User created successfully.');
            loadUsers();
        } catch (err: any) {
            setError(err.message || 'Failed to create user');
        }
    };

    const handleRoleChange = async (userId: number, newRole: UserRole) => {
        setError('');
        setFeedback('');
        try {
            await apiRequest(`/api/users/${userId}/`, {
                method: 'PATCH',
                body: JSON.stringify({ role: newRole }),
            });
            setFeedback('User role updated.');
            loadUsers();
        } catch (err: any) {
            setError(err.message || 'Failed to update role');
        }
    };

    const handleResetPassword = async (userId: number, targetUsername: string) => {
        const newPassword = window.prompt(`Enter new password for ${targetUsername} (min 8 chars):`);
        if (!newPassword) return;
        setError('');
        setFeedback('');
        try {
            await apiRequest(`/api/users/${userId}/`, {
                method: 'PATCH',
                body: JSON.stringify({ password: newPassword }),
            });
            setFeedback(`Password updated for ${targetUsername}.`);
        } catch (err: any) {
            setError(err.message || 'Failed to reset password');
        }
    };

    const handleDelete = async (userId: number, targetUsername: string) => {
        if (!window.confirm(`Remove user "${targetUsername}"?`)) return;
        setError('');
        setFeedback('');
        try {
            await apiRequest(`/api/users/${userId}/`, { method: 'DELETE' });
            setFeedback(`Removed user ${targetUsername}.`);
            loadUsers();
        } catch (err: any) {
            setError(err.message || 'Failed to remove user');
        }
    };

    return (
        <div className="page-section">
            <h2>User Administration</h2>

            {feedback && <div className="alert alert-success">
                <span>{feedback}</span>
                <button
                    type="button"
                    className="alert-close-btn"
                    onClick={() => setFeedback('')}
                    aria-label="Dismiss alert" >
                    <CircleX size={18} />
                </button></div>}
            {error && <div className="alert alert-error">{error}</div>}

            <div className="card">
                <h3>Create New Account</h3>
                <form onSubmit={handleCreate} className="inline-form">
                    <input
                        required
                        placeholder="Username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                    />
                    <input
                        required
                        type="password"
                        minLength={8}
                        placeholder="Password (min 8 chars)"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                    />
                    <select value={role} onChange={e => setRole(e.target.value as UserRole)}>
                        <option value="TECHNICIAN">Technician</option>
                        <option value="AUDITOR">Auditor</option>
                        <option value="ADMIN">Admin</option>
                    </select>
                    <button type="submit" className="btn btn-primary">
                        <UserPlus size={16} /> Add User
                    </button>
                </form>
            </div>

            <div className="card">
                <h3>Existing Accounts</h3>
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Username</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id}>
                                    <td data-label="Username"><strong>{u.username}</strong></td>
                                    <td data-label="Role">
                                        <select
                                            aria-label={`Role for ${u.username}`}
                                            value={u.role}
                                            onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                                        >
                                            <option value="TECHNICIAN">TECHNICIAN</option>
                                            <option value="AUDITOR">AUDITOR</option>
                                            <option value="ADMIN">ADMIN</option>
                                        </select>
                                    </td>
                                    <td className="action-cell">
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => handleResetPassword(u.id, u.username)} >
                                            <KeyRound size={14} /> Reset Password
                                        </button>
                                        {u.id !== currentUserId && (
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                onClick={() => handleDelete(u.id, u.username)} >
                                                <Trash2 size={14} /> Remove
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};