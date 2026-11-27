import { createContext, useState, useCallback, useMemo } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(false);

    const login = useCallback(async (credentials) => {
        setLoading(true);

        try {
            const data = await authService.login(credentials);

            setSession({
                user: data.user,
                token: data.token,
                expiresAt: data.expires_at,
            });

            return data.user;
        } finally {
            setLoading(false);
        }
    }, []);

    const register = useCallback(async (userData) => {
        setLoading(true);

        try {
            return await authService.register(userData);
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(async () => {
        setLoading(true);

        try {
            if (session?.token) {
                await authService.logout(session.token);
            }
        } finally {
            setSession(null);
            setLoading(false);
        }
    }, [session]);

    const value = useMemo(() => ({
        user: session?.user ?? null,
        token: session?.token ?? null,
        expiresAt: session?.expiresAt ?? null,
        isAuthenticated: Boolean(session?.token),
        role: session?.user?.role ?? null,
        loading,
        login,
        register,
        logout,
    }), [session, loading, login, register, logout]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthContext;
