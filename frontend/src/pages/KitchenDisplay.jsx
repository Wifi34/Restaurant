import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { 
  ChefHat, 
  Clock, 
  UtensilsCrossed, 
  CheckCircle2, 
  Hourglass, 
  AlertTriangle,
  Play,
  Check,
  Flame
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const KitchenDisplay = () => {
  const socket = useSocket();

  // Core State
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  // Local state alerts
  const [alertMsg, setAlertMsg] = useState('');

  // Keep a running ticker to update the elapsed minutes timers dynamically every 15s
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial active kitchen queue
  useEffect(() => {
    fetchActiveOrders();
  }, []);

  // Listen to Socket real-time events for instantaneous queue sync
  useEffect(() => {
    if (!socket) return;

    // Fired on new order ticket placed
    socket.on('order:new', (newOrder) => {
      // Append if not already in queue
      setOrders(prev => {
        if (prev.some(o => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
      playAlertSound();
      flashAlert(`New Order Ticket received for Table ${newOrder.table_number || 'Takeaway'}!`);
    });

    // Fired on overall order status update (e.g. cancelled or marked completed)
    socket.on('order:update', (updatedOrder) => {
      setOrders(prev => {
        // If order completed or cancelled, remove from kitchen active display
        if (['completed', 'cancelled', 'served'].includes(updatedOrder.status)) {
          return prev.filter(o => o.id !== updatedOrder.id);
        }
        
        // Otherwise, update properties
        return prev.map(o => o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o);
      });
    });

    // Fired when individual item status is updated
    socket.on('kitchen:update', (enrichedOrder) => {
      setOrders(prev => {
        if (['completed', 'cancelled', 'served'].includes(enrichedOrder.status)) {
          return prev.filter(o => o.id !== enrichedOrder.id);
        }
        return prev.map(o => o.id === enrichedOrder.id ? { ...o, ...enrichedOrder } : o);
      });
    });

    return () => {
      socket.off('order:new');
      socket.off('order:update');
      socket.off('kitchen:update');
    };
  }, [socket]);

  const fetchActiveOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${BACKEND_URL}/api/orders`);
      if (response.data.success) {
        // Filter only active preparing orders for the KDS
        const activeQueue = response.data.orders.filter(order => 
          ['pending', 'cooking', 'ready'].includes(order.status)
        );
        setOrders(activeQueue);
      }
    } catch (err) {
      console.error('[KDS Page] Load error:', err);
      setError('Failed to fetch cooking queue. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  // Play a soft digital notification sound
  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 note
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      console.warn('AudioContext alert blocked by browser permissions.', e.message);
    }
  };

  const flashAlert = (msg) => {
    setAlertMsg(msg);
    setTimeout(() => setAlertMsg(''), 5000);
  };

  // Advance overall order status
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await axios.put(`${BACKEND_URL}/api/orders/${orderId}`, {
        status: newStatus
      });
      if (response.data.success) {
        // Optimistic state filtering for local responsiveness
        if (['completed', 'cancelled', 'served'].includes(newStatus)) {
          setOrders(prev => prev.filter(o => o.id !== orderId));
        } else {
          setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        }
        playAlertSound();
      }
    } catch (err) {
      console.error('[KDS Page] Overall status error:', err);
      setError('Failed to update ticket status.');
    }
  };

  // Advance individual item status (e.g. pending -> cooking -> ready)
  const handleUpdateItemStatus = async (itemId, newStatus) => {
    try {
      const response = await axios.put(`${BACKEND_URL}/api/orders/items/${itemId}`, {
        status: newStatus
      });
      if (response.data.success) {
        // Refresh full state as it cascades into overall order status changes
        const refreshedResponse = await axios.get(`${BACKEND_URL}/api/orders`);
        if (refreshedResponse.data.success) {
          const activeQueue = refreshedResponse.data.orders.filter(order => 
            ['pending', 'cooking', 'ready'].includes(order.status)
          );
          setOrders(activeQueue);
        }
      }
    } catch (err) {
      console.error('[KDS Page] Item status error:', err);
      setError('Failed to update dish preparation state.');
    }
  };

  // Helper: Get elapsed time in minutes
  const getElapsedTime = (createdTimeStr) => {
    const created = new Date(createdTimeStr);
    const diffMs = currentTime - created;
    const diffMins = Math.floor(diffMs / 60000);
    return diffMins > 0 ? diffMins : 0;
  };

  // Helper: Timer styling alert (flash red if older than 15 minutes!)
  const getTimerStyles = (mins) => {
    if (mins >= 15) {
      return 'bg-rose-500/15 border-rose-500/30 text-rose-400 animate-pulse font-extrabold';
    } else if (mins >= 8) {
      return 'bg-amber-500/15 border-amber-500/30 text-amber-400 font-bold';
    }
    return 'bg-slate-950 border-slate-850 text-slate-400';
  };

  return (
    <div className="relative min-h-screen">
      {/* Background visual effects */}
      <div className="orb w-[300px] h-[300px] bg-red-500/10 top-1/4 left-1/3 animate-orb" />

      {/* Floating flash alert */}
      <AnimatePresence>
        {alertMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 glass-panel border-brand-orange/40 bg-brand-orange/10 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 max-w-md"
          >
            <ChefHat className="text-brand-orange shrink-0 animate-bounce" size={24} />
            <div>
              <h4 className="text-xs font-bold text-brand-orange uppercase tracking-wider">Ticket Alert</h4>
              <p className="text-xs font-semibold text-slate-200 mt-0.5">{alertMsg}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent flex items-center gap-2">
            <ChefHat size={32} className="text-brand-orange" />
            <span>Kitchen Display System (KDS)</span>
          </h1>
          <p className="text-sm text-slate-400">Live active preparation order queue. Update dish cooking levels real-time.</p>
        </div>
        
        {/* Connection status indicator */}
        <div className="flex items-center gap-2 bg-slate-950/40 border border-slate-850/60 rounded-xl px-4 py-2 text-xs font-semibold text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald animate-ping" />
          <span>Real-Time WebSocket Sync Active</span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
        </div>
      ) : (
        <>
          {orders.length === 0 ? (
            <GlassCard className="flex flex-col items-center justify-center text-center py-24 text-slate-500 border-dashed border-slate-800">
              <ChefHat size={64} className="text-slate-700 mb-4" />
              <p className="font-semibold text-slate-400 text-lg">Kitchen queue is empty!</p>
              <p className="text-xs text-slate-650 max-w-xs mt-1">Hooray! No pending food tickets. Take a quick breath, chef.</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
              {orders.map(order => {
                const elapsed = getElapsedTime(order.created_at);
                
                return (
                  <GlassCard 
                    key={order.id} 
                    hoverEffect={false}
                    className={`p-0 border-slate-900 overflow-hidden flex flex-col justify-between h-[520px] transition-all duration-300 ${
                      order.status === 'ready' 
                        ? 'ring-1 ring-brand-emerald/25 border-brand-emerald/30 bg-brand-emerald/5' 
                        : elapsed >= 15 
                          ? 'ring-1 ring-rose-500/25 border-rose-500/35 bg-rose-500/5 shadow-rose-500/5' 
                          : ''
                    }`}
                  >
                    {/* Card Title Details */}
                    <div>
                      <div className="p-4 bg-slate-950/60 border-b border-slate-850/60 flex justify-between items-center">
                        <div>
                          <h3 className="font-display font-extrabold text-slate-200 text-lg leading-tight">
                            Table #{order.table_number || 'Takeaway'}
                          </h3>
                          <span className="text-[10px] text-slate-500 tracking-tight font-medium">
                            Waiter: {order.waiter_name || 'Self-Order'} • Ticket ID: #{order.id}
                          </span>
                        </div>

                        {/* Elapsed Timer badge */}
                        <div className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border font-mono ${getTimerStyles(elapsed)}`}>
                          <Clock size={12} />
                          <span>{elapsed}m</span>
                        </div>
                      </div>

                      {/* Item Roster checklist */}
                      <div className="p-4 space-y-3 overflow-y-auto max-h-[300px] custom-slim-scrollbar">
                        {order.items && order.items.map((item) => (
                          <div 
                            key={item.id} 
                            className={`p-3 rounded-xl border transition-all duration-200 ${
                              item.status === 'ready' || item.status === 'served'
                                ? 'bg-slate-950/20 border-slate-850/40 opacity-55 hover:opacity-100'
                                : item.status === 'cooking'
                                  ? 'bg-amber-500/5 border-amber-500/20 shadow-inner'
                                  : 'bg-slate-950/50 border-slate-850/60'
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className={`text-xs font-extrabold ${
                                  item.status === 'ready' || item.status === 'served' 
                                    ? 'line-through text-slate-500' 
                                    : 'text-slate-200'
                                }`}>
                                  {item.quantity}x {item.name}
                                </h4>
                                <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 mt-0.5 block">{item.category}</span>
                              </div>

                              {/* Click cycle button for individual item */}
                              <div className="flex gap-1 shrink-0 ml-2">
                                {item.status === 'pending' && (
                                  <button
                                    onClick={() => handleUpdateItemStatus(item.id, 'cooking')}
                                    className="bg-slate-950 border border-slate-850 hover:bg-amber-500/10 hover:text-amber-400 hover:border-amber-500/20 text-slate-400 p-1.5 rounded-lg text-[9px] font-bold uppercase transition-all flex items-center gap-0.5"
                                    title="Start Cooking"
                                  >
                                    <Flame size={10} /> Cook
                                  </button>
                                )}
                                {item.status === 'cooking' && (
                                  <button
                                    onClick={() => handleUpdateItemStatus(item.id, 'ready')}
                                    className="bg-amber-500 text-white rounded-lg p-1.5 text-[9px] font-bold uppercase hover:brightness-110 transition-all flex items-center gap-0.5"
                                    title="Complete Dish"
                                  >
                                    <Check size={10} /> Ready
                                  </button>
                                )}
                                {(item.status === 'ready' || item.status === 'served') && (
                                  <span className="text-brand-emerald bg-brand-emerald/10 border border-brand-emerald/20 p-1 rounded-lg">
                                    <CheckCircle2 size={12} />
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Chef prep notes */}
                            {item.special_instructions && (
                              <div className="mt-2 text-[10px] bg-slate-950 border border-slate-850/60 text-amber-500 rounded-lg p-2.5 flex gap-1.5 leading-snug">
                                <AlertTriangle size={12} className="shrink-0 text-amber-500 mt-0.5" />
                                <span className="italic">"{item.special_instructions}"</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* overall Card Footer status cycle */}
                    <div className="p-4 bg-slate-950/40 border-t border-slate-850/60">
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order.id, 'cooking')}
                          className="w-full flex items-center justify-center gap-1.5 bg-brand-orange text-white rounded-xl py-3 text-xs font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all shadow-md shadow-brand-orange/10"
                        >
                          <Play size={12} />
                          <span>Start Preparing Ticket</span>
                        </button>
                      )}
                      
                      {order.status === 'cooking' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                          className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-brand-emerald to-teal-500 text-white rounded-xl py-3 text-xs font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all shadow-md shadow-brand-emerald/10"
                        >
                          <CheckCircle2 size={12} />
                          <span>Complete All Dishes</span>
                        </button>
                      )}

                      {order.status === 'ready' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order.id, 'served')}
                          className="w-full flex items-center justify-center gap-1.5 bg-slate-950 border border-brand-emerald/30 text-brand-emerald rounded-xl py-3 text-xs font-bold uppercase tracking-wider hover:bg-brand-emerald hover:text-white transition-all"
                        >
                          <CheckCircle2 size={12} />
                          <span>Mark Ticket Served</span>
                        </button>
                      )}
                    </div>

                  </GlassCard>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default KitchenDisplay;

