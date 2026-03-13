import React, { createContext, useState, useEffect, useContext } from 'react';
import client from '../api/client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            // Validate token or just set user info if available (simplified)
            // Ideally call /users/me
            // For now, decode simple JWT or just re-save to localstorage
            localStorage.setItem('token', token);
            // We could parse the token to get role, but for now let's hope it works or we fetch profile
            // client.get('/users/me').then(...)
            setLoading(false);
        } else {
            localStorage.removeItem('token');
            setLoading(false);
        }
    }, [token]);

    const login = async (username, password) => {
        try {
            const formData = new FormData();
            formData.append('username', username);
            formData.append('password', password);

            const response = await client.post('/auth/token', formData);
            const { access_token } = response.data;

            // Save token to localStorage immediately
            localStorage.setItem('token', access_token);
            setToken(access_token);

            return true;
        } catch (error) {
            console.error("Login failed", error);
            return false;
        }
    };

    const register = async (name, username, email, password) => {
        try {
            await client.post('/auth/register', { name, username, email, password, role: 'admin' });
            return true;
        } catch (error) {
            console.error("Registration failed", error);
            return false;
        }
    };

    const logout = () => {
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, register, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
