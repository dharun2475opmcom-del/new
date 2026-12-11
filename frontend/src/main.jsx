import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, useLocation, useNavigate } from 'react-router-dom';
import App from './App';
import AuthPage from './AuthPage';
import { api } from './api';
import './styles.css';

function Root() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/auth/me')
      .then(response => {
        if (active) setUser(response.data.data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, []);

  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser);
    navigate('/', { replace: true });
  };

  const handleLogout = async () => {
    await api.post('/auth/logout');
    setUser(null);
    navigate('/login', { replace: true });
  };

  const isAuthRoute = location.pathname === '/login' || location.pathname === '/signup';
  if (checkingSession) {
    return <main className="auth-loading" aria-live="polite">Checking your session...</main>;
  }
  if (user && isAuthRoute) return <Navigate to="/" replace />;
  if (!user && !isAuthRoute) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (isAuthRoute) return <AuthPage onAuthenticated={handleAuthenticated} />;
  return <App user={user} onLogout={handleLogout} />;
}

ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><Root /></BrowserRouter></React.StrictMode>);
