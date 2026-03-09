import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import OfficerDashboard from './pages/OfficerDashboard';
import SakhiDashboard from './pages/SakhiDashboard';

const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/" />;
  if (role && user.role !== role) return <Navigate to={`/${user.role}`} />; // redirect to proper dashboard
  return children;
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route 
            path="/admin" 
            element={<PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>} 
          />
          <Route 
            path="/officer" 
            element={<PrivateRoute role="officer"><OfficerDashboard /></PrivateRoute>} 
          />
          <Route 
            path="/sakhi" 
            element={<PrivateRoute role="sakhi"><SakhiDashboard /></PrivateRoute>} 
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
