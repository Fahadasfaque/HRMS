import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext();

// Create a custom axios instance
export const api = axios.create({
  baseURL: '',
  withCredentials: true, // Send HTTP-Only refresh cookies
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState(null);

  // Setup request interceptor to attach Bearer token
  useEffect(() => {
    const requestInterceptor = api.interceptors.request.use(
      (config) => {
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      api.interceptors.request.eject(requestInterceptor);
    };
  }, [accessToken]);

  // Setup response interceptor for automatic token refresh on 401
  useEffect(() => {
    const responseInterceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (
          error.response &&
          error.response.status === 401 &&
          error.response.data.code === 'TOKEN_EXPIRED' &&
          !originalRequest._retry
        ) {
          originalRequest._retry = true;
          try {
            // Call refresh endpoint directly using global axios to avoid interceptor loop
            const res = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
            const { accessToken: newAccessToken, user: userData } = res.data;
            
            setAccessToken(newAccessToken);
            setUser(userData);
            
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return api(originalRequest); // Retry original request with new token
          } catch (refreshError) {
            // Refresh token expired or invalid, force logout
            setAccessToken(null);
            setUser(null);
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  // Check login status / restore session silently on load
  const checkAuth = async () => {
    try {
      // Call refresh to see if HTTP-Only cookie has valid refresh token
      const res = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    } catch (err) {
      // No active session
      setUser(null);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const loginWithPassword = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data;
  };

  const requestOtp = async (email) => {
    const res = await api.post('/api/auth/request-otp', { email });
    return res.data;
  };

  const verifyOtp = async (email, otp) => {
    const res = await api.post('/api/auth/verify-otp', { email, otp });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout error:', err.message);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        accessToken,
        isAuthenticated: !!user,
        loginWithPassword,
        requestOtp,
        verifyOtp,
        logout,
        setUser, // Exposed to allow instant updates of names/photos in layout headers
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
