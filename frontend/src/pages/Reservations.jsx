import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/GlassCard';
import axios from 'axios';
import { 
  CalendarDays, 
  Users, 
  Clock, 
  MessageSquare, 
  CheckCircle2, 
  XCircle, 
  Hourglass, 
  HelpCircle,
  Plus,
  UtensilsCrossed,
  Filter
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const Reservations = () => {
  const { user } = useAuth();
  const socket = useSocket();

  // Core State
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Tab/Filter State (Admin/Waiter only)
  const [activeFilter, setActiveFilter] = useState('all'); // all, pending, approved, completed, rejected

  // Customer Form State
  const [formData, setFormData] = useState({
    reservation_date: '',
    reservation_time: '',
    party_size: 2,
    notes: '',
    table_id: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Administrative Action Modal state
  const [selectedResToApprove, setSelectedResToApprove] = useState(null);
  const [assignedTableId, setAssignedTableId] = useState('');

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  // Listen to Socket real-time events
  useEffect(() => {
    if (!socket) return;

    // Triggered when a new reservation is created
    socket.on('reservation:new', (newRes) => {
      setReservations(prev => [newRes, ...prev]);
      
      // Flash temporary notifications
      if (user.role === 'admin' || user.role === 'waiter') {
        showSuccess(`New booking request from ${newRes.customer_name || 'a customer'}!`);
      }
    });

    // Triggered when a reservation status updates
    socket.on('reservation:update', (updatedRes) => {
      setReservations(prev => prev.map(res => res.id === updatedRes.id ? { ...res, ...updatedRes } : res));
      
      // Alert customer if their reservation was approved or rejected
      if (user.role === 'customer' && updatedRes.customer_id === user.id) {
        if (updatedRes.status === 'approved') {
          showSuccess(`Great news! Your table reservation has been approved!`);
        } else if (updatedRes.status === 'rejected') {
          setError(`Apologies. Your reservation request could not be approved at this time.`);
        }
      }
    });

    return () => {
      socket.off('reservation:new');
      socket.off('reservation:update');
    };
  }, [socket, user]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Reservations
      const resResponse = await axios.get(`${BACKEND_URL}/api/reservations`);
      if (resResponse.data.success) {
        setReservations(resResponse.data.reservations);
      }

      // 2. Fetch Tables (Needed to let staff map bookings, or customer to suggest)
      const tablesResponse = await axios.get(`${BACKEND_URL}/api/tables`);
      if (tablesResponse.data.success) {
        setTables(tablesResponse.data.tables);
      }
    } catch (err) {
      console.error('[Reservations Page] Error fetching data:', err);
      setError('Failed to load reservation data. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  // Handle customer request submission
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);

    if (!formData.reservation_date || !formData.reservation_time || !formData.party_size) {
      setError('Please fill in date, time, and number of guests.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await axios.post(`${BACKEND_URL}/api/reservations`, {
        reservation_date: formData.reservation_date,
        reservation_time: formData.reservation_time + ':00', // format HH:MM:ss
        party_size: parseInt(formData.party_size),
        notes: formData.notes,
        table_id: formData.table_id || null
      });

      if (response.data.success) {
        showSuccess('Reservation requested successfully! Waiting for staff confirmation.');
        // Reset form
        setFormData({
          reservation_date: '',
          reservation_time: '',
          party_size: 2,
          notes: '',
          table_id: ''
        });
        
        // Refresh local reservations (fallback for socket)
        fetchData();
      }
    } catch (err) {
      console.error('[Reservations Page] Submission error:', err);
      setError(err.response?.data?.message || 'Failed to submit reservation request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle staff action: approving or rejecting
  const handleUpdateStatus = async (id, status, tableId = null) => {
    setError('');
    setSuccessMsg('');
    try {
      const response = await axios.put(`${BACKEND_URL}/api/reservations/${id}`, {
        status,
        table_id: tableId ? parseInt(tableId) : undefined
      });

      if (response.data.success) {
        showSuccess(`Reservation updated to "${status}" successfully.`);
        setSelectedResToApprove(null);
        setAssignedTableId('');
        fetchData(); // Refresh list & table statuses
      }
    } catch (err) {
      console.error('[Reservations Page] Status update error:', err);
      setError(err.response?.data?.message || 'Failed to update reservation.');
    }
  };

  // Filter reservations list for admin/waiters
  const filteredReservations = reservations.filter(res => {
    if (activeFilter === 'all') return true;
    return res.status === activeFilter;
  });

  // Get status color helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return (
          <span className="flex items-center gap-1 text-[11px] bg-brand-emerald/10 text-brand-emerald border border-brand-emerald/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
            <CheckCircle2 size={12} /> Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="flex items-center gap-1 text-[11px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
            <XCircle size={12} /> Rejected
          </span>
        );
      case 'completed':
        return (
          <span className="flex items-center gap-1 text-[11px] bg-slate-500/10 text-slate-400 border border-slate-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="flex items-center gap-1 text-[11px] bg-slate-600/10 text-slate-500 border border-slate-600/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[11px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider animate-pulse">
            <Hourglass size={12} /> Pending Approval
          </span>
        );
    }
  };

  return (
    <div className="relative min-h-screen">
      {/* Background Orbs */}
      <div className="orb w-[300px] h-[300px] bg-brand-orange top-1/4 left-1/3 animate-orb" />
      <div className="orb w-[250px] h-[250px] bg-red-500 bottom-1/4 right-1/4 animate-orb" style={{ animationDelay: '2s' }} />

      {/* Floating Status Notification Alerts */}
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 glass-panel border-brand-emerald/40 bg-brand-emerald/10 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 max-w-md"
          >
            <CheckCircle2 className="text-brand-emerald shrink-0" size={24} />
            <p className="text-sm font-medium text-slate-200">{successMsg}</p>
          </motion.div>
        )}

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 glass-panel border-rose-500/40 bg-rose-500/10 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 max-w-md"
          >
            <XCircle className="text-rose-400 shrink-0" size={24} />
            <p className="text-sm font-medium text-slate-200">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            {user.role === 'customer' ? 'Table Bookings' : 'Reservations Desk'}
          </h1>
          <p className="text-sm text-slate-400">
            {user.role === 'customer' 
              ? 'Book dining tables in advance and monitor status live.' 
              : 'Approve online requests, delegate room seating, and manage reservations.'
            }
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* ========================================================
              CUSTOMER VIEW: BOOKING FORM + HISTORY GRID
             ======================================================== */}
          {user.role === 'customer' && (
            <>
              {/* Left Column: Place Reservation Request */}
              <div className="lg:col-span-1">
                <GlassCard hoverEffect={false} className="sticky top-24 border-brand-orange/15">
                  <h2 className="font-display font-semibold text-lg mb-6 flex items-center gap-2 text-brand-orange">
                    <CalendarDays size={18} /> Book a Table
                  </h2>

                  <form onSubmit={handleSubmitBooking} className="space-y-4">
                    {/* Reservation Date */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Date</label>
                      <input 
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={formData.reservation_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, reservation_date: e.target.value }))}
                        className="w-full bg-slate-950/40 border border-slate-800/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                        required
                      />
                    </div>

                    {/* Reservation Time */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Preferred Dining Time</label>
                      <input 
                        type="time"
                        value={formData.reservation_time}
                        onChange={(e) => setFormData(prev => ({ ...prev, reservation_time: e.target.value }))}
                        className="w-full bg-slate-950/40 border border-slate-800/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                        required
                      />
                    </div>

                    {/* Party Size */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex justify-between">
                        <span>Party Size (Guests)</span>
                        <span className="text-brand-orange font-bold">{formData.party_size} guests</span>
                      </label>
                      <input 
                        type="range"
                        min="1"
                        max="12"
                        value={formData.party_size}
                        onChange={(e) => setFormData(prev => ({ ...prev, party_size: e.target.value }))}
                        className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-brand-orange"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500 font-bold px-1 mt-1">
                        <span>1 Guest</span>
                        <span>4 Guests</span>
                        <span>8 Guests</span>
                        <span>12+ Guests</span>
                      </div>
                    </div>

                    {/* Preferred Table Suggestions (Optional) */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Prefer a Specific Table? (Optional)</label>
                      <select
                        value={formData.table_id}
                        onChange={(e) => setFormData(prev => ({ ...prev, table_id: e.target.value }))}
                        className="w-full bg-slate-950/40 border border-slate-800/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                      >
                        <option value="" className="bg-slate-950">No Preference (Auto-Seating)</option>
                        {tables.map(table => (
                          <option key={table.id} value={table.id} className="bg-slate-950">
                            Table {table.table_number} (Capacity: {table.capacity}) - {table.status}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Special Notes */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Special Occasion / Dietary Notes</label>
                      <textarea 
                        rows="3"
                        placeholder="Anniversary, birthday, food allergies, preferred booth seating..."
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        className="w-full bg-slate-950/40 border border-slate-800/80 rounded-xl p-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-brand-orange/50 transition-colors"
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-brand-orange to-red-500 text-white rounded-xl py-3 font-semibold text-sm hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-brand-orange/10"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      ) : (
                        <>
                          <Plus size={16} />
                          <span>Request Reservation</span>
                        </>
                      )}
                    </button>
                  </form>
                </GlassCard>
              </div>

              {/* Right Column: Reservation Logs list */}
              <div className="lg:col-span-2 space-y-4">
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <CalendarDays size={18} className="text-slate-400" /> Active Reservations Logs
                </h2>

                {reservations.length === 0 ? (
                  <GlassCard className="flex flex-col items-center justify-center text-center py-16 text-slate-500 border-dashed border-slate-800">
                    <CalendarDays size={48} className="text-slate-700 mb-4" />
                    <p className="font-medium text-slate-400">You haven't requested any reservations yet.</p>
                    <p className="text-xs text-slate-600 max-w-xs mt-1">Book your table on the left side pane, and we will get back to you instantly!</p>
                  </GlassCard>
                ) : (
                  <div className="space-y-4">
                    {reservations.map(res => (
                      <GlassCard key={res.id} className="hover:border-slate-800 border-slate-900/50">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-slate-200">Res ID: #{res.id}</span>
                              {getStatusBadge(res.status)}
                            </div>
                            
                            <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                              <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-brand-orange" /> {new Date(res.reservation_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                              <span className="flex items-center gap-1.5"><Clock size={14} className="text-brand-orange" /> {res.reservation_time.slice(0, 5)}</span>
                              <span className="flex items-center gap-1.5"><Users size={14} className="text-brand-orange" /> {res.party_size} Guests</span>
                              {res.table_number && (
                                <span className="flex items-center gap-1.5 font-semibold text-brand-emerald">
                                  <UtensilsCrossed size={14} /> Seated at Table {res.table_number}
                                </span>
                              )}
                            </div>
                            
                            {res.notes && (
                              <p className="text-xs italic bg-slate-950/20 border border-slate-850/40 text-slate-400 rounded-lg p-2.5 mt-2 flex gap-1.5 max-w-xl">
                                <MessageSquare size={14} className="shrink-0 text-slate-600 mt-0.5" />
                                <span>"{res.notes}"</span>
                              </p>
                            )}
                          </div>

                          {/* Customer cancellations */}
                          {res.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateStatus(res.id, 'cancelled')}
                              className="text-xs bg-slate-950/40 border border-slate-800 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 text-slate-400 px-3.5 py-2 rounded-lg font-medium transition-colors"
                            >
                              Cancel Request
                            </button>
                          )}
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ========================================================
              ADMIN / WAITER DESK: ALL RESERVATIONS VIEW + APPROVALS
             ======================================================== */}
          {(user.role === 'admin' || user.role === 'waiter') && (
            <div className="lg:col-span-3 space-y-6">
              
              {/* Category Filter bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-2 rounded-xl bg-slate-950/20 border border-slate-850/40 max-w-fit">
                {['all', 'pending', 'approved', 'completed', 'rejected', 'cancelled'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg uppercase tracking-wider transition-all ${
                      activeFilter === filter 
                        ? 'bg-brand-orange text-white shadow-md' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30 light:text-slate-600'
                    }`}
                  >
                    {filter} ({
                      filter === 'all' 
                        ? reservations.length 
                        : reservations.filter(r => r.status === filter).length
                    })
                  </button>
                ))}
              </div>

              {/* Reservations Table Grid */}
              {filteredReservations.length === 0 ? (
                <GlassCard className="flex flex-col items-center justify-center text-center py-20 text-slate-500 border-dashed border-slate-800">
                  <CalendarDays size={54} className="text-slate-700 mb-4" />
                  <p className="font-semibold text-lg text-slate-400">No {activeFilter !== 'all' ? activeFilter : ''} reservations found</p>
                  <p className="text-xs text-slate-600 max-w-xs mt-1">Pending guest bookings submitted via customer mobile portals will populate here instantly in real time.</p>
                </GlassCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredReservations.map(res => (
                    <GlassCard 
                      key={res.id} 
                      className={`border-slate-800/40 ${res.status === 'pending' ? 'ring-1 ring-amber-500/20 border-amber-500/30' : ''}`}
                    >
                      <div className="space-y-4">
                        {/* Header card details */}
                        <div className="flex justify-between items-start border-b border-slate-850/60 pb-3">
                          <div>
                            <h3 className="font-bold text-slate-200 text-sm">{res.customer_name || 'Guest Customer'}</h3>
                            <span className="text-[10px] text-slate-500 tracking-tight font-medium">{res.customer_email || 'No email provided'}</span>
                          </div>
                          {getStatusBadge(res.status)}
                        </div>

                        {/* Booking specifics info */}
                        <div className="space-y-2 text-xs text-slate-400">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-brand-orange" /> Date</span>
                            <span className="font-medium text-slate-200">{new Date(res.reservation_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5"><Clock size={14} className="text-brand-orange" /> Time</span>
                            <span className="font-medium text-slate-200">{res.reservation_time.slice(0, 5)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5"><Users size={14} className="text-brand-orange" /> Party Size</span>
                            <span className="font-bold text-slate-200">{res.party_size} Guests</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5"><UtensilsCrossed size={14} className="text-brand-orange" /> Seated Table</span>
                            <span className={`font-bold ${res.table_number ? 'text-brand-emerald' : 'text-slate-500'}`}>
                              {res.table_number ? `Table ${res.table_number}` : 'Unassigned'}
                            </span>
                          </div>
                        </div>

                        {/* Special Guest Notes */}
                        {res.notes && (
                          <div className="text-xs p-2.5 rounded-lg bg-slate-950/40 border border-slate-850/30 text-slate-400">
                            <p className="font-bold text-[9px] uppercase tracking-wider text-brand-orange mb-1">Guest Requests:</p>
                            <p className="italic">"{res.notes}"</p>
                          </div>
                        )}

                        {/* Action buttons */}
                        {res.status === 'pending' && (
                          <div className="grid grid-cols-2 gap-3 pt-2">
                            <button
                              onClick={() => {
                                setSelectedResToApprove(res);
                                // Preselect first available table with sufficient capacity
                                const matchedTable = tables.find(t => t.status === 'available' && t.capacity >= res.party_size);
                                setAssignedTableId(matchedTable ? matchedTable.id : '');
                              }}
                              className="flex-1 bg-brand-emerald text-white rounded-lg py-2 text-xs font-semibold hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-1 shadow-md shadow-brand-emerald/10"
                            >
                              <CheckCircle2 size={12} /> Assign & Approve
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(res.id, 'rejected')}
                              className="flex-1 bg-slate-950/40 border border-slate-800 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 text-slate-400 rounded-lg py-2 text-xs font-semibold active:scale-[0.98] transition-all flex items-center justify-center gap-1"
                            >
                              <XCircle size={12} /> Reject
                            </button>
                          </div>
                        )}

                        {/* Settle dining once seated */}
                        {res.status === 'approved' && (
                          <div className="flex gap-3 pt-2">
                            <button
                              onClick={() => handleUpdateStatus(res.id, 'completed', res.table_id)}
                              className="flex-1 bg-brand-orange/15 border border-brand-orange/30 text-brand-orange hover:bg-brand-orange text-white rounded-lg py-2.5 text-xs font-semibold hover:brightness-110 transition-colors flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 size={14} /> Mark Seating Completed
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(res.id, 'cancelled', res.table_id)}
                              className="bg-slate-950/40 border border-slate-800 hover:bg-rose-500/10 hover:text-rose-400 text-slate-400 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors"
                            >
                              No-Show / Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* ========================================================
          ADMIN POPUP MODAL: TABLE ASSIGNMENT FOR APPROVALS
         ======================================================== */}
      <AnimatePresence>
        {selectedResToApprove && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-panel w-full max-w-md p-6 border-brand-orange/30 shadow-2xl relative overflow-hidden"
            >
              {/* Orb background */}
              <div className="orb w-[150px] h-[150px] bg-brand-orange -top-12 -right-12" />

              <h3 className="font-display font-bold text-lg text-slate-200 mb-2">Assign Table & Seating</h3>
              <p className="text-xs text-slate-400 mb-6">
                Assign an available dining table to complete the booking for <strong>{selectedResToApprove.customer_name}</strong> ({selectedResToApprove.party_size} guests).
              </p>

              {/* Info panel */}
              <div className="bg-slate-950/40 border border-slate-850/40 rounded-xl p-3.5 mb-6 text-xs text-slate-300 space-y-1.5">
                <p><strong>Booking ID:</strong> #{selectedResToApprove.id}</p>
                <p><strong>Required Seating:</strong> {selectedResToApprove.party_size} Seats Minimum</p>
                <p><strong>Guest Notes:</strong> <span className="italic">"{selectedResToApprove.notes || 'None'}"</span></p>
              </div>

              {/* Table assign dropdown */}
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Choose Available Table</label>
                  <select
                    value={assignedTableId}
                    onChange={(e) => setAssignedTableId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                  >
                    <option value="" className="text-slate-500">Select Seating Table...</option>
                    {tables.map(table => {
                      const isFit = table.capacity >= selectedResToApprove.party_size;
                      const isAvail = table.status === 'available';
                      
                      return (
                        <option 
                          key={table.id} 
                          value={table.id} 
                          disabled={!isAvail}
                          className="bg-slate-950"
                        >
                          Table {table.table_number} (Capacity: {table.capacity}) - {table.status} {!isFit ? '(Too small!)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Modal controls */}
              <div className="flex gap-3">
                <button
                  onClick={() => handleUpdateStatus(selectedResToApprove.id, 'approved', assignedTableId)}
                  disabled={!assignedTableId}
                  className="flex-1 bg-brand-emerald text-white font-bold py-3 rounded-xl text-xs hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all shadow-md shadow-brand-emerald/10"
                >
                  Confirm Seating & Approve
                </button>
                <button
                  onClick={() => {
                    setSelectedResToApprove(null);
                    setAssignedTableId('');
                  }}
                  className="bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-400 font-bold px-4 py-3 rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Reservations;

