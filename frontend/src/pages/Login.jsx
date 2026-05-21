import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, Key, Mail, Sparkles, UserCheck } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const res = await login(email, password);
    if (res.success) {
      navigate('/login'); // Handled by ProtectedRoute context redirect automatically
    } else {
      setError(res.message);
    }
  };

  // Instant Demo Seeder credentials helper
  const seedDemoAccount = (role) => {
    setPassword('password123');
    switch (role) {
      case 'admin':
        setEmail('admin@dineflow.com');
        break;
      case 'waiter':
        setEmail('waiter@dineflow.com');
        break;
      case 'kitchen':
        setEmail('kitchen@dineflow.com');
        break;
      case 'customer':
        setEmail('customer@dineflow.com');
        break;
      default:
        break;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="orb w-[400px] h-[400px] -top-20 -right-20 bg-brand-orange" />
      <div className="orb w-[300px] h-[300px] -bottom-20 -left-20 bg-emerald-500" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg glass-panel p-8 relative z-10 border border-slate-800/80 light:border-slate-200/80 shadow-2xl"
      >
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-orange to-red-500 flex items-center justify-center text-white shadow-lg font-bold text-2xl mx-auto mb-4">
            DF
          </div>
          <h2 className="font-display font-extrabold text-2xl tracking-tight">Access DineFlow Hub</h2>
          <p className="text-xs text-slate-400 mt-2 font-light">Settle table bookings, manage menu rosters, and run POS orders</p>
        </div>

        {/* Error Alert Display */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 mb-6 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Form */}
        <form onSubmit={handleFormSubmit} className="space-y-5">
          {/* Email input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">Email Address</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <Mail size={16} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/40 border border-slate-800/80 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 outline-none text-sm light:bg-slate-100/50 light:border-slate-200/80 light:focus:border-brand-orange/60 transition-colors"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">Security Password</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <Key size={16} />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/40 border border-slate-800/80 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 outline-none text-sm light:bg-slate-100/50 light:border-slate-200/80 light:focus:border-brand-orange/60 transition-colors"
              />
            </div>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange/90 transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-brand-orange/20 shadow-md shadow-brand-orange/5 disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
            ) : (
              <>
                <LogIn size={16} />
                <span>Enter POS Terminal</span>
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Login Accounts Grid */}
        <div className="mt-8 pt-6 border-t border-slate-800/60 light:border-slate-200/60 space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-brand-orange text-[10px] uppercase font-bold tracking-widest">
            <Sparkles size={12} />
            <span>Fast Investor Demo Accounts</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => seedDemoAccount('admin')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/40 border border-slate-850 hover:border-brand-orange/40 text-[10px] font-bold text-slate-300 light:bg-slate-100/30 flex items-center gap-1.5 justify-center transition-all hover:bg-slate-800/20"
            >
              <UserCheck size={12} className="text-brand-orange" />
              <span>Admin (Owner)</span>
            </button>
            <button
              onClick={() => seedDemoAccount('waiter')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/40 border border-slate-850 hover:border-brand-orange/40 text-[10px] font-bold text-slate-300 light:bg-slate-100/30 flex items-center gap-1.5 justify-center transition-all hover:bg-slate-800/20"
            >
              <UserCheck size={12} className="text-brand-orange" />
              <span>Sarah Waiter</span>
            </button>
            <button
              onClick={() => seedDemoAccount('kitchen')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/40 border border-slate-850 hover:border-emerald-500/40 text-[10px] font-bold text-slate-300 light:bg-slate-100/30 flex items-center gap-1.5 justify-center transition-all hover:bg-slate-800/20"
            >
              <UserCheck size={12} className="text-emerald-500" />
              <span>Chef Gordon</span>
            </button>
            <button
              onClick={() => seedDemoAccount('customer')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/40 border border-slate-850 hover:border-emerald-500/40 text-[10px] font-bold text-slate-300 light:bg-slate-100/30 flex items-center gap-1.5 justify-center transition-all hover:bg-slate-800/20"
            >
              <UserCheck size={12} className="text-emerald-500" />
              <span>Jane Customer</span>
            </button>
          </div>
        </div>

        {/* Route register */}
        <div className="text-center mt-6">
          <p className="text-xs text-slate-400 font-light">
            New client registration?{' '}
            <Link to="/register" className="text-brand-orange font-semibold hover:underline">
              Create Customer Account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
