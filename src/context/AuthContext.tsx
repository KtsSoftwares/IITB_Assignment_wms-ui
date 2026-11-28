import React, { createContext, useContext, useState, useEffect } from 'react';
import type { UserProfile } from '../types';
import { apiRequest } from '../api/client';

interface AuthContextType {
    user: UserProfile | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('wms_access_token');
        if (!token) {
            setLoading(false);
            return;
        }
        apiRequest<UserProfile>('/api/auth/me/')
            .then((profile) => setUser(profile))
            .catch(() => {
                localStorage.removeItem('wms_access_token');
                setUser(null);
            })
            .finally(() => setLoading(false));
    }, []);

    const login = async (username: string, password: string) => {
        const res = await apiRequest<{ access: string; user: UserProfile }>('/api/auth/login/', {
            method: 'POST',
            body: JSON.stringify({ username, password }),
        });
        localStorage.setItem('wms_access_token', res.access);
        setUser(res.user);
    };

    const logout = () => {
        localStorage.removeItem('wms_access_token');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
};