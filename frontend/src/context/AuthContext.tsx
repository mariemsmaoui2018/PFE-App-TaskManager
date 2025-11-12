import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import axios from 'axios';

interface AuthContextType {
  token: string | null;
  role: 'user' | 'admin' | null;
  login: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [role, setRole] = useState<'user' | 'admin' | null>(null);

  const login = async (newToken: string) => {
    setToken(newToken);
    localStorage.setItem('token', newToken);
    await fetchRole(newToken); // Fetch role
  };

  const fetchRole = async (currentToken: string) => {
    try {
      const response = await axios.get('http://localhost:3000/users/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      setRole(response.data.role);
    } catch (err) {
      console.error('Erreur fetch role:', err);
      setRole('user'); // Default
    }
  };

  const logout = () => {
    setToken(null);
    setRole(null);
    localStorage.removeItem('token');
  };

  const isAuthenticated = useMemo(() => !!token, [token]);

  // Fix : Re-fetch role au mount si token existe (pour reload)
  useEffect(() => {
    if (token) {
      fetchRole(token);
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ token, role, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};