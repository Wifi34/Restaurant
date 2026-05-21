import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Sparkles, 
  Utensils, 
  Plus, 
  Move,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const TableManagement = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTableNum, setNewTableNum] = useState('');
  const [newCapacity, setNewCapacity] = useState('4');
  const [selectedTable, setSelectedTable] = useState(null);
  const [isRepositionMode, setIsRepositionMode] = useState(false);
  const { user } = useAuth();
  const socket = useSocket();

  const fetchTables = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/api/tables`);
      if (res.data.success) {
        setTables(res.data.tables);
      }
    } catch (err) {
      console.error('[Table Layout] Error loading tables:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  // Socket updates for synchronized floor plans
  useEffect(() => {
    if (socket) {
      socket.on('table:update', (updatedTable) => {
        setTables(prev => prev.map(t => t.id === updatedTable.id ? updatedTable : t));
      });
      return () => socket.off('table:update');
    }
  }, [socket]);

  // Create table handler
  const handleCreateTable = async (e) => {
    e.preventDefault();
    if (!newTableNum || !newCapacity) return;

    try {
      const res = await axios.post(`${BACKEND_URL}/api/tables`, {
        table_number: newTableNum,
        capacity: newCapacity,
        coordinate_x: Math.round(Math.random() * 60 + 10),
        coordinate_y: Math.round(Math.random() * 60 + 10)
      });

      if (res.data.success) {
        setNewTableNum('');
        fetchTables();
      }
    } catch (err) {
      console.error('[Table Create] Error:', err.message);
    }
  };

  // Toggle table state (occupied <-> available)
  const toggleTableStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'available' ? 'occupied' : 'available';
    try {
      await axios.put(`${BACKEND_URL}/api/tables/${id}`, { status: nextStatus });
    } catch (err) {
      console.error('[Table Status Toggle] Error:', err.message);
    }
  };

  //Reposition coordinate saves
  const handleRepositionSave = async (id, x, y) => {
    try {
      await axios.put(`${BACKEND_URL}/api/tables/${id}`, {
        coordinate_x: Math.round(x),
        coordinate_y: Math.round(y)
      });
    } catch (err) {
      console.error('[Table Reposition] Save failed:', err.message);
    }
  };

  // Table drag handler for relative layout coordination
  const handleTableDrag = (e, table) => {
    if (!isRepositionMode || user.role !== 'admin') return;

    const floorBoundary = e.currentTarget.getBoundingClientRect();
    
    const handleMove = (moveEvent) => {
      const relativeX = ((moveEvent.clientX - floorBoundary.left) / floorBoundary.width) * 100;
      const relativeY = ((moveEvent.clientY - floorBoundary.top) / floorBoundary.height) * 100;

      // Keep inside bounds [0, 90]
      const clampedX = Math.max(0, Math.min(90, relativeX));
      const clampedY = Math.max(0, Math.min(90, relativeY));

      // Local state updates
      setTables(prev => prev.map(t => t.id === table.id 
        ? { ...t, coordinate_x: clampedX, coordinate_y: clampedY } 
        : t
      ));
    };

    const handleRelease = (releaseEvent) => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleRelease);
      
      const finalTable = tables.find(t => t.id === table.id);
      if (finalTable) {
        handleRepositionSave(table.id, finalTable.coordinate_x, finalTable.coordinate_y);
      }
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleRelease);
  };

  return (
    <div className="space-y-6 pb-12 h-[90vh] flex flex-col">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-orange text-[10px] uppercase font-bold tracking-widest">
            <Sparkles size={12} />
            <span>Floor Plan Mappings</span>
          </div>
          <h2 className="text-3xl font-display font-extrabold tracking-tight">Interactive Layout</h2>
        </div>

        {/* Configuration switches */}
        {user.role === 'admin' && (
          <div className="flex gap-3">
            <button
              onClick={() => setIsRepositionMode(!isRepositionMode)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all ${
                isRepositionMode
                  ? 'bg-brand-orange text-white border-brand-orange shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:text-slate-100 border-slate-700'
              }`}
            >
              <Move size={14} />
              <span>{isRepositionMode ? 'Lock Grid Positions' : 'Reposition tables'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Floor Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 overflow-hidden min-h-0">
        
        {/* Left Side: Layout Map Area */}
        <div className="lg:col-span-3 glass-panel p-6 border border-slate-850 relative overflow-hidden flex flex-col justify-between h-full bg-slate-950/20">
          <div className="absolute top-4 left-4 z-10 space-y-1 select-none">
            <h3 className="text-xs font-bold font-display uppercase tracking-widest text-slate-400">Dining Floor Room</h3>
            <span className="text-[9px] text-slate-500 font-medium">Click a table to inspect or modify operational states</span>
          </div>

          {/* Graphical Floor grid */}
          <div 
            className="flex-1 w-full relative border border-slate-850/60 rounded-xl mt-6 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/40 via-transparent to-transparent bg-grid overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.015) 1px, transparent 0)',
              backgroundSize: '20px 20px'
            }}
          >
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-brand-orange animate-spin"></div>
              </div>
            ) : (
              tables.map(table => {
                // Determine styling status classes
                const statusColors = {
                  available: 'border-emerald-500/40 hover:border-emerald-500 bg-emerald-500/10 shadow-emerald-500/5 text-emerald-400',
                  reserved: 'border-blue-500/40 hover:border-blue-500 bg-blue-500/10 shadow-blue-500/5 text-blue-400',
                  occupied: 'border-red-500/40 hover:border-red-500 bg-red-500/10 shadow-red-500/5 text-red-400'
                };

                return (
                  <div
                    key={table.id}
                    onMouseDown={(e) => handleTableDrag(e, table)}
                    onClick={() => setSelectedTable(table)}
                    className={`absolute w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer select-none transition-all shadow-md ${
                      statusColors[table.status]
                    } ${isRepositionMode ? 'cursor-move ring-2 ring-brand-orange animate-pulse' : ''}`}
                    style={{
                      left: `${table.coordinate_x}%`,
                      top: `${table.coordinate_y}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <Utensils size={14} />
                    <span className="text-xs font-black">T - {table.table_number}</span>
                    <span className="text-[8px] font-bold uppercase tracking-widest">{table.capacity} Pax</span>
                  </div>
                );
              })
            )}
          </div>

          {/* Color status legends */}
          <div className="flex gap-6 justify-center pt-4 border-t border-slate-800/30 text-[10px] uppercase font-bold tracking-widest text-slate-500 select-none">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow shadow-emerald-500/20" />
              <span>Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow shadow-blue-500/20" />
              <span>Reserved</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow shadow-red-500/20" />
              <span>Occupied</span>
            </div>
          </div>
        </div>

        {/* Right Side: Administrative / Modification Panels */}
        <div className="space-y-6 overflow-y-auto h-full pr-1">
          {/* Selected Table details */}
          {selectedTable ? (
            <GlassCard className="p-6 border border-slate-850 space-y-5">
              <div className="pb-3 border-b border-slate-800/60 light:border-slate-200/60 flex items-center justify-between">
                <h3 className="font-display font-bold text-sm">Table #{selectedTable.table_number} Inspector</h3>
                <button onClick={() => setSelectedTable(null)} className="text-xs text-slate-500 hover:text-slate-300">Close</button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Seating Capacity:</span>
                  <span className="font-bold">{selectedTable.capacity} guests</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Layout Coordinates:</span>
                  <span className="font-bold">X: {Math.round(selectedTable.coordinate_x)} | Y: {Math.round(selectedTable.coordinate_y)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Current status:</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider text-[8px] ${
                    selectedTable.status === 'available' ? 'bg-emerald-500/10 text-emerald-400' :
                    selectedTable.status === 'reserved' ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {selectedTable.status}
                  </span>
                </div>
              </div>

              {/* Status Action modifiers */}
              {user.role !== 'customer' && (
                <div className="space-y-2 pt-2 border-t border-slate-800/30">
                  <button
                    onClick={() => {
                      toggleTableStatus(selectedTable.id, selectedTable.status);
                      setSelectedTable(null);
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                      selectedTable.status === 'available'
                        ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    <CheckCircle size={14} />
                    <span>{selectedTable.status === 'available' ? 'Mark Occupied' : 'Mark Available'}</span>
                  </button>
                </div>
              )}
            </GlassCard>
          ) : (
            <GlassCard className="p-6 border border-slate-850 text-center py-12 text-xs text-slate-500 font-light space-y-2 flex flex-col items-center justify-center h-44">
              <HelpCircle size={24} />
              <span>Select a table on the floor plan to inspect its state details.</span>
            </GlassCard>
          )}

          {/* Administrative Form to construct new tables layout */}
          {user.role === 'admin' && (
            <GlassCard className="p-6 border border-slate-850 space-y-5">
              <div className="pb-3 border-b border-slate-800/60 light:border-slate-200/60 flex items-center justify-between">
                <h3 className="font-display font-bold text-sm">Add Table Asset</h3>
                <Plus size={16} className="text-brand-orange" />
              </div>

              <form onSubmit={handleCreateTable} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Table Number (Unique)</label>
                  <input
                    type="number"
                    required
                    value={newTableNum}
                    onChange={(e) => setNewTableNum(e.target.value)}
                    placeholder="e.g. 7"
                    className="w-full p-2.5 rounded-xl bg-slate-950/40 border border-slate-850 outline-none text-slate-200 light:bg-slate-100/50 light:border-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Seating Capacity</label>
                  <select
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950/40 border border-slate-850 outline-none text-slate-350 light:bg-slate-100/50 light:border-slate-200"
                  >
                    <option value="2">2 Seater Coupe</option>
                    <option value="4">4 Seater Standard</option>
                    <option value="6">6 Seater Banquet</option>
                    <option value="8">8 Seater Family banquet</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange/90 transition-colors shadow-md"
                >
                  Create Table Layout
                </button>
              </form>
            </GlassCard>
          )}
        </div>

      </div>
    </div>
  );
};

export default TableManagement;

