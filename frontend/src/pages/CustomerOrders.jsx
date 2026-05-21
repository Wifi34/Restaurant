import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { 
  ShoppingBag, 
  UtensilsCrossed, 
  Clock, 
  CheckCircle, 
  ChefHat, 
  Compass, 
  AlertCircle,
  TrendingUp,
  Inbox
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const CustomerOrders = () => {
  const socket = useSocket();

  // Core state
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [alertMsg, setAlertMsg] = useState('');

  // Fetch customer personal order history
  useEffect(() => {
    fetchMyOrders();
  }, []);

  // Listen to Socket real-time events to sync order progression instantly
  useEffect(() => {
    if (!socket) return;

    socket.on('order:update', (updatedOrder) => {
      // Check if this updated order belongs to the customer list
      setOrders(prev => {
        const exists = prev.some(o => o.id === updatedOrder.id);
        if (!exists) return prev;
        
        // Show flash alerts
        if (updatedOrder.status === 'cooking') {
          flashNotification(`Chef Gordon started preparing your order!`);
        } else if (updatedOrder.status === 'ready') {
          flashNotification(`🎉 Your hot meal is ready to be served!`);
        } else if (updatedOrder.status === 'served') {
          flashNotification(`Bon appétit! Order has been served to your table.`);
        }

        return prev.map(o => o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o);
      });
    });

    return () => {
      socket.off('order:update');
    };
  }, [socket]);

  const fetchMyOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${BACKEND_URL}/api/orders`);
      if (response.data.success) {
        setOrders(response.data.orders);
      }
    } catch (err) {
      console.error('[Customer Orders Page] Load error:', err);
      setError('Failed to fetch your orders. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  const flashNotification = (msg) => {
    setAlertMsg(msg);
    setTimeout(() => setAlertMsg(''), 5000);
  };

  // Helper: Get step active index
  const getStepIndex = (status) => {
    switch (status) {
      case 'pending': return 0;
      case 'cooking': return 1;
      case 'ready': return 2;
      case 'served':
      case 'completed': return 3;
      default: return -1;
    }
  };

  const steps = [
    { label: 'Order Placed', desc: 'Sent to KDS', icon: Inbox },
    { label: 'Preparing', desc: 'Flame cooking', icon: ChefHat },
    { label: 'Ready', desc: 'Garnished hot', icon: CheckCircle },
    { label: 'Served', desc: 'At your table', icon: UtensilsCrossed }
  ];

  return (
    <div className="relative min-h-screen">
      {/* Background orbs */}
      <div className="orb w-[300px] h-[300px] bg-brand-orange/5 top-1/4 right-1/4 animate-orb" />
      <div className="orb w-[200px] h-[200px] bg-red-500/5 bottom-1/4 left-1/4 animate-orb" style={{ animationDelay: '2s' }} />

      {/* Floating flash alert */}
      <AnimatePresence>
        {alertMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 glass-panel border-brand-orange/40 bg-brand-orange/10 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 max-w-md"
          >
            <TrendingUp className="text-brand-orange shrink-0 animate-pulse" size={24} />
            <p className="text-xs font-semibold text-slate-200">{alertMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          My Order Progress
        </h1>
        <p className="text-sm text-slate-400">Track your dining selections, check receipts, and monitor table preparation statuses live.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="space-y-8 max-w-4xl">
          {orders.length === 0 ? (
            <GlassCard className="flex flex-col items-center justify-center text-center py-20 text-slate-500 border-dashed border-slate-800">
              <ShoppingBag size={54} className="text-slate-700 mb-4" />
              <p className="font-semibold text-slate-400 text-lg">No orders placed yet</p>
              <p className="text-xs text-slate-650 max-w-xs mt-1">Once our waiters seat you and place dishes to your table check, the status stepper tracker will appear here.</p>
            </GlassCard>
          ) : (
            <div className="space-y-6">
              {orders.map(order => {
                const currentStep = getStepIndex(order.status);
                
                return (
                  <GlassCard 
                    key={order.id} 
                    hoverEffect={false}
                    className={`border-slate-850/50 ${
                      order.status === 'ready' 
                        ? 'ring-1 ring-brand-emerald/20 border-brand-emerald/30 bg-brand-emerald/5' 
                        : ''
                    }`}
                  >
                    <div className="space-y-6">
                      
                      {/* Ticket top details */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-850/50 pb-4 gap-3">
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="font-display font-bold text-slate-200">Order ID: #{order.id}</h3>
                            <span className={`text-[9px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full border ${
                              ['completed', 'served'].includes(order.status)
                                ? 'bg-brand-emerald/10 text-brand-emerald border-brand-emerald/20'
                                : order.status === 'cancelled'
                                  ? 'bg-rose-500/10 text-rose-450 border-rose-500/20'
                                  : 'bg-brand-orange/10 text-brand-orange border-brand-orange/20 animate-pulse'
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 tracking-tight font-medium mt-0.5 block">
                            Placed on {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <div className="flex flex-col items-end shrink-0">
                          <span className="text-xs text-slate-500">Seated Table</span>
                          <span className="font-bold text-sm text-slate-200">Table #{order.table_number || 'Takeaway'}</span>
                        </div>
                      </div>

                      {/* VISUAL STATUS STEPPER TRACKER */}
                      {order.status !== 'cancelled' ? (
                        <div className="py-4">
                          <div className="relative">
                            
                            {/* Stepper background connection line */}
                            <div className="absolute top-5 left-6 right-6 h-1 bg-slate-950 light:bg-slate-200 rounded-full z-0" />
                            
                            {/* Animated connection progress tracker */}
                            <motion.div 
                              initial={{ width: '0%' }}
                              animate={{ width: `${(currentStep / 3) * 100}%` }}
                              transition={{ duration: 1 }}
                              className="absolute top-5 left-6 h-1 shimmer-progress rounded-full z-0"
                            />

                            {/* Stepper bubbles */}
                            <div className="relative flex justify-between z-10">
                              {steps.map((step, idx) => {
                                const Icon = step.icon;
                                const isDone = idx < currentStep;
                                const isActive = idx === currentStep;
                                const isTodo = idx > currentStep;

                                return (
                                  <div key={idx} className="flex flex-col items-center max-w-[120px] text-center">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${
                                      isDone 
                                        ? 'bg-brand-orange border-brand-orange text-white shadow-lg shadow-brand-orange/20'
                                        : isActive
                                          ? 'bg-slate-950 border-brand-orange text-brand-orange shadow-inner ring-2 ring-brand-orange/25 scale-105'
                                          : 'bg-slate-950 border-slate-800 text-slate-650'
                                    }`}>
                                      <Icon size={16} />
                                    </div>
                                    <span className={`text-xs font-bold mt-2 ${
                                      isActive ? 'text-brand-orange' : isDone ? 'text-slate-350' : 'text-slate-600'
                                    }`}>
                                      {step.label}
                                    </span>
                                    <span className="text-[9px] text-slate-600 font-medium leading-none mt-0.5">{step.desc}</span>
                                  </div>
                                );
                              })}
                            </div>

                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs">
                          <AlertCircle size={18} className="shrink-0" />
                          <p><strong>Order Cancelled:</strong> This order ticket has been retracted or canceled by wait staff. Please contact details counter.</p>
                        </div>
                      )}

                      {/* Items check details collapsing list */}
                      <div className="bg-slate-950/40 border border-slate-850/50 rounded-xl p-4 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450">Dishes Roster</h4>
                        
                        <div className="space-y-2.5 divide-y divide-slate-900/60">
                          {order.items && order.items.map((item, idx) => (
                            <div key={idx} className={`flex justify-between items-start text-xs pt-2.5 ${idx === 0 ? 'pt-0' : ''}`}>
                              <div>
                                <span className="font-extrabold text-slate-200">{item.quantity}x</span>
                                <span className="text-slate-300 ml-1.5 font-medium">{item.name}</span>
                                {item.special_instructions && (
                                  <span className="text-[10px] text-amber-500/80 block italic mt-0.5">"{item.special_instructions}"</span>
                                )}
                              </div>
                              <span className="font-bold text-slate-400">${(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Bill footer subtotal */}
                        <div className="border-t border-slate-900 pt-3 flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-medium">Aggregate Sum</span>
                          <span className="font-extrabold text-slate-200 text-sm">${parseFloat(order.total_amount).toFixed(2)}</span>
                        </div>
                      </div>

                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CustomerOrders;

