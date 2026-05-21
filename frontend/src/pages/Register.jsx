import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, User, Key, Mail, Sparkles } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const res = await register(name, email, password, 'customer');
    if (res.success) {
      navigate('/customer/reservations'); // Redirect to customer path
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Orbs */}
      <div className="orb w-[400px] h-[400px] -top-20 -right-20 bg-brand-orange" />
      <div className="orb w-[300px] h-[300px] -bottom-20 -left-20 bg-emerald-500" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg glass-panel p-8 relative z-10 border border-slate-800/80 light:border-slate-200/80 shadow-2xl"
      >
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-orange to-red-500 flex items-center justify-center text-white shadow-lg font-bold text-2xl mx-auto mb-4">
            DF
          </div>
          <h2 className="font-display font-extrabold text-2xl tracking-tight">Create Customer Profile</h2>
          <p className="text-xs text-slate-400 mt-2 font-light">Book fine dining reservations and monitor active table orders</p>
        </div>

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

        <form onSubmit={handleFormSubmit} className="space-y-5">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block">Full Name</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <User size={16} />
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/40 border border-slate-800/80 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 outline-none text-sm light:bg-slate-100/50 light:border-slate-200/80 light:focus:border-brand-orange/60 transition-colors"
              />
            </div>
          </div>

          {/* Email Address */}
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
                placeholder="john@example.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/40 border border-slate-800/80 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 outline-none text-sm light:bg-slate-100/50 light:border-slate-200/80 light:focus:border-brand-orange/60 transition-colors"
              />
            </div>
          </div>

          {/* Password */}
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

          {/* Register Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange/90 transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-brand-orange/20 shadow-md shadow-brand-orange/5 disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
            ) : (
              <>
                <UserPlus size={16} />
                <span>Create Customer Account</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-6">
          <p className="text-xs text-slate-400 font-light">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-orange font-semibold hover:underline">
              Sign In Here
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
