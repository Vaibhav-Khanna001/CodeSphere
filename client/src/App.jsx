import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import api, { onSlowRequest } from './api';
import { ToastProvider } from './toast';
import { Spinner } from './ui';
import { UserContext } from './user';
import AuthPage from './components/AuthPage';
import AdminDashboard from './components/AdminDashboard';
import ProblemListPage from './components/ProblemListPage';
import ProblemPage from './components/ProblemPage';
import EditProblemPage from './components/EditProblemPage';

// Free hosting spins both services down after a quiet period, so the first
// request of a visit can hang for up to a minute. Without this the page just
// shows a spinner and reads as broken, on every page rather than only the one
// that submits code.
const WakingBanner = () => {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => onSlowRequest(setIsSlow), []);
  if (!isSlow) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] flex animate-fade-in items-center justify-center gap-2.5 bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-md"
    >
      <Spinner />
      <span>Waking the server up. Free hosting sleeps when idle, so this first request can take up to a minute.</span>
    </div>
  );
};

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

  // Start both services waking the moment the app loads, not when the user
  // reaches a problem: by then they are about to submit and cannot wait.
  useEffect(() => {
    api.get('/warmup').catch(() => {});
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    window.location.assign('/');
  }, []);

  const isAdmin = Boolean(token) && userRole === 'admin';
  const user = useMemo(() => ({ userRole, isAdmin, signOut }), [userRole, isAdmin, signOut]);

  return (
    <ToastProvider>
      <UserContext.Provider value={user}>
        <WakingBanner />
        {loading ? (
          <div className="flex min-h-screen items-center justify-center gap-3 text-zinc-500 dark:text-zinc-400">
            <Spinner className="h-5 w-5" />
            <span className="text-sm font-medium">Loading…</span>
          </div>
        ) : (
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
        )}
      </UserContext.Provider>
    </ToastProvider>
  );
};

export default App;
