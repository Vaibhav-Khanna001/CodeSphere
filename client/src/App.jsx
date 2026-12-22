import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import api from './api';
import { ToastProvider } from './toast';
import { Spinner } from './ui';
import { UserContext } from './user';
import AuthPage from './components/AuthPage';
import AdminDashboard from './components/AdminDashboard';
import ProblemListPage from './components/ProblemListPage';
import ProblemPage from './components/ProblemPage';
import EditProblemPage from './components/EditProblemPage';

// Sends a signed-in user to the right home page for their role.
const HomeRedirect = ({ userRole }) => {
    if (userRole === 'admin') {
        return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/problems" replace />;
};

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    const checkUserRole = async () => {
      try {
        const res = await api.get('/users/me');
        setUserRole(res.data.role);
      } catch (err) {
        console.error('Could not fetch user role', err);
        // The stored token is invalid or expired: treat the user as signed out.
        localStorage.removeItem('token');
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    checkUserRole();
  }, [token]);

  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    window.location.assign('/');
  }, []);

  const isAdmin = Boolean(token) && userRole === 'admin';
  const user = useMemo(() => ({ userRole, isAdmin, signOut }), [userRole, isAdmin, signOut]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
        <Spinner className="h-5 w-5" />
        <span className="text-sm font-medium">Loading…</span>
      </div>
    );
  }

  return (
    <ToastProvider>
      <UserContext.Provider value={user}>
        <Router>
          <Routes>
            <Route path="/" element={!token ? <AuthPage /> : <HomeRedirect userRole={userRole} />} />
            <Route path="/admin" element={isAdmin ? <AdminDashboard /> : <Navigate to="/" replace />} />
            <Route path="/problems" element={token ? <ProblemListPage /> : <Navigate to="/" replace />} />
            <Route path="/problem/:id" element={token ? <ProblemPage /> : <Navigate to="/" replace />} />
            <Route path="/problems/:id/edit" element={isAdmin ? <EditProblemPage /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </UserContext.Provider>
    </ToastProvider>
  );
};

export default App;
