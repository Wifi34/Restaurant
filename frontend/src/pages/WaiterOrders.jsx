import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { 
  UtensilsCrossed, 
  ShoppingBag, 
  Trash2, 
  MessageSquare, 
  Plus, 
  Minus, 
  CheckCircle, 
  XCircle, 
  Utensils, 
  Compass, 
  Search,
  DollarSign
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const WaiterOrders = () => {
  const socket = useSocket();

  // Core State
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Selection states
  const [selectedTable, setSelectedTable] = useState(null); // The table currently placing order for
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Cart state: items = [{ menuItem, quantity, special_instructions }]
  const [cart, setCart] = useState([]);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Modal/Drawer for customizing special instructions
  const [customizingItem, setCustomizingItem] = useState(null); // { index, instructions }
  const [tempInstructions, setTempInstructions] = useState('');

  // Fetch tables and menu
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Socket updates for table statuses
  useEffect(() => {
    if (!socket) return;

    socket.on('table:update', (updatedTable) => {
      setTables(prev => prev.map(t => t.id === updatedTable.id ? updatedTable : t));
      
      // Update selected table reference in real time if its status changed
      if (selectedTable && selectedTable.id === updatedTable.id) {
        setSelectedTable(updatedTable);
      }
    });

    return () => {
      socket.off('table:update');
    };
  }, [socket, selectedTable]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const tablesResponse = await axios.get(`${BACKEND_URL}/api/tables`);
      if (tablesResponse.data.success) {
        setTables(tablesResponse.data.tables);
      }

      const menuResponse = await axios.get(`${BACKEND_URL}/api/menu`);
      if (menuResponse.data.success) {
        setMenuItems(menuResponse.data.menu);
      }
    } catch (err) {
      console.error('[Waiter Orders Page] Load error:', err);
      setError('Failed to fetch restaurant assets. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Add to cart helper
  const handleAddToCart = (item) => {
    setCart(prev => {
      const existsIndex = prev.findIndex(cartItem => cartItem.menuItem.id === item.id);
      if (existsIndex !== -1) {
        // Increment quantity
        const updated = [...prev];
        updated[existsIndex].quantity += 1;
        return updated;
      } else {
        // Add new
        return [...prev, { menuItem: item, quantity: 1, special_instructions: '' }];
      }
    });
    showSuccess(`Added "${item.name}" to cart.`);
  };

  // Modify cart item quantity
  const handleUpdateQty = (index, delta) => {
    setCart(prev => {
      const updated = [...prev];
      updated[index].quantity += delta;
      if (updated[index].quantity <= 0) {
        return updated.filter((_, i) => i !== index);
      }
      return updated;
    });
  };

  // Trigger special instructions modal
  const openCustomizer = (index) => {
    setCustomizingItem({ index, cartItem: cart[index] });
    setTempInstructions(cart[index].special_instructions);
  };

  // Save special instructions
  const saveInstructions = () => {
    setCart(prev => {
      const updated = [...prev];
      updated[customizingItem.index].special_instructions = tempInstructions;
      return updated;
    });
    setCustomizingItem(null);
    setTempInstructions('');
  };

  // Settle & Place Order
  const handleSendToKitchen = async () => {
    if (!selectedTable) {
      setError('Please select a dining table first.');
      return;
    }
    if (cart.length === 0) {
      setError('Please add at least one menu item to the order.');
      return;
    }

    setIsSubmittingOrder(true);
    setError('');

    try {
      const orderPayload = {
        table_id: selectedTable.id,
        items: cart.map(item => ({
          menu_item_id: item.menuItem.id,
          quantity: item.quantity,
          special_instructions: item.special_instructions
        }))
      };

      const response = await axios.post(`${BACKEND_URL}/api/orders`, orderPayload);

      if (response.data.success) {
        showSuccess(`Order placed successfully and sent to Kitchen Display!`);
        setCart([]); // Clear cart
        setSelectedTable(null); // Deselect table
        fetchInitialData(); // Refresh tables layout statuses
      }
    } catch (err) {
      console.error('[Waiter Orders Page] Placement error:', err);
      setError(err.response?.data?.message || 'Failed to submit order to KDS.');
    } finally {
      setIsSubmittingOrder(true); // Wait, this should be false!
      setIsSubmittingOrder(false);
    }
  };

  // Filter menu catalog
  const filteredMenu = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const cartTotal = cart.reduce((sum, item) => sum + (parseFloat(item.menuItem.price) * item.quantity), 0);

  return (
    <div className="relative min-h-screen">
      {/* Background orbs */}
      <div className="orb w-[300px] h-[300px] bg-brand-orange/5 top-1/4 left-1/4 animate-orb" />
      <div className="orb w-[200px] h-[200px] bg-brand-emerald/5 bottom-1/4 right-1/4 animate-orb" style={{ animationDelay: '3s' }} />

      {/* Floating Status Notification Alerts */}
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 glass-panel border-brand-emerald/40 bg-brand-emerald/10 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 max-w-md"
          >
            <CheckCircle className="text-brand-emerald shrink-0" size={24} />
            <p className="text-sm font-semibold text-slate-200">{successMsg}</p>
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
            <p className="text-sm font-semibold text-slate-200">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Title */}
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Waiter Order Console
        </h1>
        <p className="text-sm text-slate-400">Select a dining room table to customize, seed, and dispatch food tickets directly to the kitchen queue.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          
          {/* ========================================================
              LEFT BLOCK: TABLES SELECTION (xl:col-span-4)
             ======================================================== */}
          <div className="xl:col-span-4 space-y-6">
            <h2 className="font-display font-semibold text-lg flex items-center gap-2">
              <Utensils size={18} className="text-brand-orange" />
              <span>Select Dining Table</span>
            </h2>

            <div className="grid grid-cols-2 gap-4">
              {tables.map(table => {
                const isSelected = selectedTable && selectedTable.id === table.id;
                
                let statusColor = 'border-slate-800 hover:border-brand-orange/40 bg-slate-950/20';
                let statusBadge = 'Available';
                
                if (table.status === 'occupied') {
                  statusColor = 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/45';
                  statusBadge = 'Dining (Occupied)';
                } else if (table.status === 'reserved') {
                  statusColor = 'border-amber-500/25 bg-amber-500/5 hover:border-amber-500/45';
                  statusBadge = 'Reserved';
                }

                if (isSelected) {
                  statusColor = 'ring-2 ring-brand-orange border-brand-orange bg-brand-orange/10';
                }

                return (
                  <GlassCard 
                    key={table.id}
                    hoverEffect={!isSelected}
                    onClick={() => {
                      setSelectedTable(table);
                      // Don't overwrite cart if selecting same table, but let's notify
                    }}
                    className={`cursor-pointer transition-all duration-300 p-4 ${statusColor}`}
                  >
                    <div className="flex flex-col justify-between h-24">
                      <div className="flex justify-between items-start">
                        <span className="font-display font-bold text-2xl text-slate-100">#{table.table_number}</span>
                        <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                          table.status === 'available' 
                            ? 'bg-brand-emerald/10 text-brand-emerald border-brand-emerald/20' 
                            : table.status === 'occupied' 
                              ? 'bg-rose-500/10 text-rose-450 border-rose-500/20' 
                              : 'bg-amber-500/10 text-amber-450 border-amber-500/20'
                        }`}>
                          {statusBadge}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-450">
                        <ShoppingBag size={14} className="text-slate-650" />
                        <span>Capacity: <strong>{table.capacity} guests</strong></span>
                      </div>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </div>

          {/* ========================================================
              CENTER BLOCK: CATOLOG SELECTION (xl:col-span-5)
             ======================================================== */}
          <div className="xl:col-span-5 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <h2 className="font-display font-semibold text-lg flex items-center gap-2">
                <Compass size={18} className="text-brand-orange" />
                <span>Browse Menu Recipes</span>
              </h2>

              {/* Search input */}
              <div className="relative max-w-xs w-full">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-650" />
                <input 
                  type="text"
                  placeholder="Search recipes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950/40 border border-slate-800 rounded-full pl-9 pr-4 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors placeholder:text-slate-650"
                />
              </div>
            </div>

            {/* Menu categories filters scroll */}
            <div className="flex gap-1.5 overflow-x-auto pb-2">
              {['all', 'appetizer', 'main', 'dessert', 'beverage'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-widest whitespace-nowrap transition-all ${
                    selectedCategory === cat 
                      ? 'bg-slate-100 text-slate-950 shadow-md font-bold'
                      : 'bg-slate-950/40 border border-slate-800/80 text-slate-400 hover:text-slate-250 light:bg-white light:border-slate-200 light:text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Grid display */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-1">
              {filteredMenu.map(item => (
                <GlassCard key={item.id} className="p-3 border-slate-900/60 overflow-hidden flex flex-col justify-between group h-full hover:border-brand-orange/30">
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-xl bg-slate-950 overflow-hidden shrink-0">
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                    <div className="truncate flex-1">
                      <h4 className="font-bold text-xs text-slate-200 truncate pr-1">{item.name}</h4>
                      <p className="text-[10px] text-slate-450 line-clamp-2 mt-1 leading-tight">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mt-3 border-t border-slate-850/40 pt-2 shrink-0">
                    <span className="font-bold text-brand-orange text-xs">${parseFloat(item.price).toFixed(2)}</span>
                    <button
                      onClick={() => handleAddToCart(item)}
                      disabled={!selectedTable}
                      className="bg-brand-orange text-white hover:brightness-110 disabled:opacity-30 disabled:pointer-events-none rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 active:scale-[0.97] transition-all"
                    >
                      <Plus size={10} /> Add
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
            {!selectedTable && (
              <p className="text-xs text-center text-amber-500 font-semibold bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-lg">
                ⚠️ Click on a dining table on the left column to unlock the catalog order buttons.
              </p>
            )}
          </div>

          {/* ========================================================
              RIGHT BLOCK: ACTIVE CART & ORDER DISPATCH (xl:col-span-3)
             ======================================================== */}
          <div className="xl:col-span-3">
            <GlassCard hoverEffect={false} className="sticky top-24 border-brand-orange/15 flex flex-col justify-between h-[75vh]">
              
              {/* Header */}
              <div>
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag size={18} className="text-brand-orange" />
                    <span>Active Cart</span>
                  </div>
                  {selectedTable && (
                    <span className="text-xs bg-slate-900 border border-slate-800 text-slate-300 font-bold px-2.5 py-1 rounded-full">
                      Table #{selectedTable.table_number}
                    </span>
                  )}
                </h2>

                {/* Cart list */}
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center text-slate-500 py-16">
                    <ShoppingBag size={36} className="text-slate-800 mb-2" />
                    <p className="text-xs font-semibold text-slate-400">Cart is empty.</p>
                    <p className="text-[10px] text-slate-600 max-w-[150px] mt-0.5">Click "Add" on any menu dish cards to fill this receipt check.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-1">
                    {cart.map((item, index) => (
                      <div key={`${item.menuItem.id}-${index}`} className="bg-slate-950/40 border border-slate-850/40 rounded-xl p-3 space-y-2">
                        <div className="flex justify-between items-start">
                          <div className="truncate pr-1">
                            <h4 className="text-xs font-bold text-slate-200 truncate">{item.menuItem.name}</h4>
                            <span className="text-[10px] text-brand-orange font-semibold">${parseFloat(item.menuItem.price).toFixed(2)} ea</span>
                          </div>
                          
                          <button
                            onClick={() => handleUpdateQty(index, -item.quantity)}
                            className="text-slate-600 hover:text-rose-400 p-0.5 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        {/* Adjust quantities */}
                        <div className="flex justify-between items-center pt-1 border-t border-slate-850/20">
                          <button
                            onClick={() => openCustomizer(index)}
                            className="flex items-center gap-1 text-[9px] font-bold text-slate-500 hover:text-slate-350 uppercase"
                          >
                            <MessageSquare size={10} />
                            <span>{item.special_instructions ? 'Instructions (1)' : 'Add Notes'}</span>
                          </button>

                          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-lg">
                            <button onClick={() => handleUpdateQty(index, -1)} className="text-slate-450 hover:text-slate-200 p-0.5"><Minus size={10} /></button>
                            <span className="text-xs font-bold text-slate-200 w-4 text-center">{item.quantity}</span>
                            <button onClick={() => handleUpdateQty(index, 1)} className="text-slate-450 hover:text-slate-200 p-0.5"><Plus size={10} /></button>
                          </div>
                        </div>

                        {/* Notes label */}
                        {item.special_instructions && (
                          <div className="bg-slate-950 border border-slate-850 p-2 rounded-lg text-[9px] italic text-slate-400 max-w-full truncate">
                            "{item.special_instructions}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Total & Checkout */}
              <div className="border-t border-slate-850 pt-4 space-y-4 shrink-0">
                <div className="flex justify-between text-sm font-bold text-slate-300">
                  <span>Cart Subtotal</span>
                  <span className="text-brand-orange text-base">${cartTotal.toFixed(2)}</span>
                </div>

                <button
                  onClick={handleSendToKitchen}
                  disabled={isSubmittingOrder || cart.length === 0 || !selectedTable}
                  className="w-full bg-gradient-to-r from-brand-orange to-red-500 text-white font-bold py-3 rounded-xl text-xs hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-brand-orange/10"
                >
                  {isSubmittingOrder ? (
                    <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <>
                      <CheckCircle size={14} />
                      <span>Send Order to Kitchen</span>
                    </>
                  )}
                </button>
              </div>

            </GlassCard>
          </div>

        </div>
      )}

      {/* ========================================================
          MODAL DRAWER: ADD SPECIAL COOKING NOTES
         ======================================================== */}
      <AnimatePresence>
        {customizingItem && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-panel w-full max-w-sm p-6 border-brand-orange/30 shadow-2xl relative"
            >
              <h3 className="font-display font-semibold text-sm text-slate-200 mb-2">Cooking / Customization Notes</h3>
              <p className="text-[11px] text-slate-400 mb-4">
                Add special instructions for <strong>{customizingItem.cartItem.menuItem.name}</strong> to print on the kitchen ticket.
              </p>

              <textarea
                rows="3"
                placeholder="e.g. Medium rare, gluten-free bun, sauce on the side, no mushrooms..."
                value={tempInstructions}
                onChange={(e) => setTempInstructions(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-700 focus:outline-none focus:border-brand-orange/50 transition-colors mb-4"
              />

              <div className="flex gap-2">
                <button
                  onClick={saveInstructions}
                  className="flex-1 bg-brand-orange text-white font-bold py-2.5 rounded-lg text-[10px] uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  Save Notes
                </button>
                <button
                  onClick={() => {
                    setCustomizingItem(null);
                    setTempInstructions('');
                  }}
                  className="bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-450 font-bold px-4 py-2.5 rounded-lg text-[10px] uppercase tracking-wider transition-colors"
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

export default WaiterOrders;

