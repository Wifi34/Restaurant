import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Route protection wrapper to guard layouts based on Auth states and Role privileges
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="w-screen h-screen flex flex-col gap-4 items-center justify-center bg-slate-900 text-slate-100">
        <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-brand-orange animate-spin"></div>
        <p className="font-display font-medium text-sm text-slate-400">Loading DineFlow Secure Session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If authenticated but unauthorized role, direct to correct default index
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      case 'waiter':
        return <Navigate to="/waiter/tables" replace />;
      case 'kitchen':
        return <Navigate to="/kitchen/kds" replace />;
      default:
        return <Navigate to="/customer/reservations" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
