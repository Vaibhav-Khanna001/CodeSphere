import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import api from './api';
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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const isAdmin = Boolean(token) && userRole === 'admin';

  return (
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
  );
};

export default App;
