import { createContext, useContext, useState, useEffect } from 'react';
import { loginApi, registerApi, getMeApi, logoutApi } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem('dt_token') || null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Restore authenticated session on page load
  useEffect(() => {
    async function initAuth() {
      try {
        if (token) {
          const res = await getMeApi(token);
          if (res?.data?.user) {
            setUser(res.data.user);
          }
        }
      } catch (err) {
        // Token expired or invalid
        sessionStorage.removeItem('dt_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, [token]);

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const res = await loginApi(email, password);
      const authToken = res.data.token;
      const authUser = res.data.user;

      sessionStorage.setItem('dt_token', authToken);
      setToken(authToken);
      setUser(authUser);
      return { success: true };
    } catch (err) {
      setAuthError(err.message);
      return { success: false, error: err.message };
    }
  };

  const register = async (name, email, password, confirmPassword) => {
    setAuthError(null);
    try {
      const res = await registerApi(name, email, password, confirmPassword);
      const authToken = res.data.token;
      const authUser = res.data.user;

      sessionStorage.setItem('dt_token', authToken);
      setToken(authToken);
      setUser(authUser);
      return { success: true };
    } catch (err) {
      setAuthError(err.message);
      return { success: false, error: err.message };
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await logoutApi(token);
      }
    } catch (err) {
      console.warn('Logout API notice:', err.message);
    } finally {
      sessionStorage.removeItem('dt_token');
      setToken(null);
      setUser(null);
      setAuthError(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, authError, setAuthError, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

