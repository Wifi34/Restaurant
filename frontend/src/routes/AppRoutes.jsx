import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Protected Route Guard
import ProtectedRoute from './ProtectedRoute';

// Layout Frames
import Sidebar from '../components/Sidebar';

// Pages import (to be created next)
import LandingPage from '../pages/LandingPage';
import Login from '../pages/Login';
import Register from '../pages/Register';
import AdminDashboard from '../pages/AdminDashboard';
import PosBilling from '../pages/PosBilling';
import TableManagement from '../pages/TableManagement';
import Reservations from '../pages/Reservations';
import MenuCrud from '../pages/MenuCrud';
import WaiterOrders from '../pages/WaiterOrders';
import KitchenDisplay from '../pages/KitchenDisplay';
import CustomerOrders from '../pages/CustomerOrders';

const AdminFrame = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-slate-900 text-slate-100 dark:bg-slate-900 dark:text-slate-100 light:bg-slate-50 light:text-slate-900 transition-colors">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto max-h-screen">
        {children}
      </main>
    </div>
  );
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Public Paths */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* 2. Admin Protected Routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminFrame><AdminDashboard /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/admin/pos" element={
        <ProtectedRoute allowedRoles={['admin', 'waiter']}>
          <AdminFrame><PosBilling /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/admin/tables" element={
        <ProtectedRoute allowedRoles={['admin', 'waiter']}>
          <AdminFrame><TableManagement /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/admin/reservations" element={
        <ProtectedRoute allowedRoles={['admin', 'waiter']}>
          <AdminFrame><Reservations /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/admin/menu" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminFrame><MenuCrud /></AdminFrame>
        </ProtectedRoute>
      } />

      {/* 3. Waiter Protected Routes */}
      <Route path="/waiter/tables" element={
        <ProtectedRoute allowedRoles={['waiter']}>
          <AdminFrame><TableManagement /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/waiter/orders" element={
        <ProtectedRoute allowedRoles={['waiter']}>
          <AdminFrame><WaiterOrders /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/waiter/reservations" element={
        <ProtectedRoute allowedRoles={['waiter']}>
          <AdminFrame><Reservations /></AdminFrame>
        </ProtectedRoute>
      } />

      {/* 4. Kitchen Protected Routes */}
      <Route path="/kitchen/kds" element={
        <ProtectedRoute allowedRoles={['kitchen']}>
          <AdminFrame><KitchenDisplay /></AdminFrame>
        </ProtectedRoute>
      } />

      {/* 5. Customer Protected Routes */}
      <Route path="/customer/reservations" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <AdminFrame><Reservations /></AdminFrame>
        </ProtectedRoute>
      } />
      <Route path="/customer/orders" element={
        <ProtectedRoute allowedRoles={['customer']}>
          <AdminFrame><CustomerOrders /></AdminFrame>
        </ProtectedRoute>
      } />

      {/* Wildcard Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
