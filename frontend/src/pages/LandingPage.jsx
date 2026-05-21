import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowRight, 
  Utensils, 
  ChefHat, 
  TrendingUp, 
  CreditCard, 
  Zap, 
  ShieldCheck 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
  const { user } = useAuth();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { staggerChildren: 0.15, delayChildren: 0.1 } 
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 70 } }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-between">
      {/* Dynamic Background Glowing Orbs */}
      <div className="orb w-[500px] h-[500px] -top-40 -left-40 bg-brand-orange animate-orb" />
      <div className="orb w-[400px] h-[400px] top-1/2 right-[-10%] bg-emerald-500 animate-orb" />

      {/* Floating Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3 select-none">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-orange to-red-500 flex items-center justify-center text-white shadow-lg font-bold text-xl">
            DF
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight leading-none">DineFlow AI</h1>
            <span className="text-[9px] text-brand-orange font-semibold tracking-widest uppercase">POS Platform</span>
          </div>
        </div>

        <div>
          {user ? (
            <Link 
              to={user.role === 'admin' ? '/admin/dashboard' : user.role === 'waiter' ? '/waiter/tables' : user.role === 'kitchen' ? '/kitchen/kds' : '/customer/reservations'}
              className="px-5 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange/90 transition-all flex items-center gap-2 hover:shadow-lg hover:shadow-brand-orange/20"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={16} />
            </Link>
          ) : (
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-slate-400 hover:text-slate-100 text-sm font-medium transition-colors">
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="px-5 py-2.5 rounded-xl bg-slate-800 border border-slate-700/80 hover:bg-slate-700/80 text-slate-100 text-sm font-semibold transition-all hover:shadow-md"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="w-full max-w-7xl mx-auto px-6 py-12 md:py-20 z-10 flex flex-col md:flex-row items-center gap-16">
        <motion.div 
          className="flex-1 space-y-8 text-center md:text-left"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Animated Pill Badge */}
          <motion.div 
            variants={itemVariants}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-orange/10 border border-brand-orange/20 text-brand-orange text-xs font-semibold tracking-wide"
          >
            <Zap size={12} />
            <span>Real-Time Restaurant Orchestrator</span>
          </motion.div>

          {/* Hero Main Catchphrase */}
          <motion.h2 
            variants={itemVariants}
            className="text-4xl md:text-6xl font-display font-extrabold tracking-tight leading-tight"
          >
            The Premium <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-red-500">
              Restaurant POS & Table Hub
            </span>
          </motion.h2>

          <motion.p 
            variants={itemVariants}
            className="text-slate-400 text-base md:text-lg max-w-lg mx-auto md:mx-0 leading-relaxed font-light"
          >
            Empower your staff, engage your customers, and accelerate kitchen service. Fully loaded with real-time Socket.io state synchronization, interactive visual floor layouts, and billing analytics.
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
            <Link 
              to="/login"
              className="w-full sm:w-auto px-7 py-4 rounded-xl bg-brand-orange text-white text-base font-semibold hover:bg-brand-orange/90 transition-all flex items-center justify-center gap-2 hover:shadow-xl hover:shadow-brand-orange/30 shadow-lg shadow-brand-orange/10"
            >
              <span>Login</span>
              <ArrowRight size={18} />
            </Link>
            <Link 
              to="/register"
              className="w-full sm:w-auto px-7 py-4 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-100 text-base font-semibold transition-all flex items-center justify-center gap-2 hover:shadow-md"
            >
              <span>Register Account</span>
            </Link>
          </motion.div>

          <motion.div variants={itemVariants} className="pt-6 grid grid-cols-3 gap-6 max-w-md mx-auto md:mx-0 border-t border-slate-800/60 light:border-slate-200/60">
            <div>
              <h4 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-red-500">&lt; 100ms</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sync Latency</p>
            </div>
            <div>
              <h4 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-red-500">18% GST</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Auto Invoicing</p>
            </div>
            <div>
              <h4 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-red-500">100%</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Demo Ready</p>
            </div>
          </motion.div>
        </motion.div>

        {/* Feature Grid Visual (Right side) */}
        <motion.div 
          className="flex-1 grid grid-cols-2 gap-4 w-full"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 0.6 } }}
        >
          {/* Card 1: POS Billing */}
          <div className="glass-panel p-6 space-y-4 hover:border-brand-orange/30 transition-all hover:scale-[1.02]">
            <div className="w-10 h-10 rounded-xl bg-brand-orange/15 flex items-center justify-center text-brand-orange">
              <CreditCard size={20} />
            </div>
            <h3 className="font-display font-bold text-sm">POS Billing</h3>
            <p className="text-[11px] text-slate-400 leading-normal font-light">
              Create and settle bills instantly. Automatic calculations for tax, and print beautiful PDF invoices with a single click.
            </p>
          </div>

          {/* Card 2: Kitchen Display (KDS) */}
          <div className="glass-panel p-6 space-y-4 hover:border-emerald-500/30 transition-all hover:scale-[1.02] mt-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <ChefHat size={20} />
            </div>
            <h3 className="font-display font-bold text-sm">Live KDS Queue</h3>
            <p className="text-[11px] text-slate-400 leading-normal font-light">
              Real-time ticket queue dividing orders by time. Chef coordinates cooking states which automatically update waiters.
            </p>
          </div>

          {/* Card 3: Interactive Floor Layout */}
          <div className="glass-panel p-6 space-y-4 hover:border-brand-orange/30 transition-all hover:scale-[1.02]">
            <div className="w-10 h-10 rounded-xl bg-brand-orange/15 flex items-center justify-center text-brand-orange">
              <Utensils size={20} />
            </div>
            <h3 className="font-display font-bold text-sm">Table layout</h3>
            <p className="text-[11px] text-slate-400 leading-normal font-light">
              Visual seat mappings showing occupied, available, and reserved states. Support coordinates placement adjustment.
            </p>
          </div>

          {/* Card 4: Reports Analytics */}
          <div className="glass-panel p-6 space-y-4 hover:border-emerald-500/30 transition-all hover:scale-[1.02] mt-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <TrendingUp size={20} />
            </div>
            <h3 className="font-display font-bold text-sm">Revenue Metrics</h3>
            <p className="text-[11px] text-slate-400 leading-normal font-light">
              Widescreen admin dashboards mapping total sales, tables occupancy, average check values, and sales chart indicators.
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer copyright */}
      <footer className="w-full text-center py-6 text-[10px] text-slate-500 font-semibold tracking-wider uppercase border-t border-slate-800/30">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; 2026 DineFlow AI Inc. All rights reserved.</span>
          <div className="flex items-center gap-1.5 text-brand-orange">
            <ShieldCheck size={12} />
            <span>Secure Enterprise Architecture Certified</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
