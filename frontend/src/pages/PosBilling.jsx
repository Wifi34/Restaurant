import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import { 
  ShoppingBag, 
  Trash2, 
  Sparkles, 
  CreditCard, 
  Receipt, 
  FileText, 
  Plus, 
  Minus,
  CheckCircle,
  HelpCircle,
  DollarSign
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/GlassCard';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const PosBilling = () => {
  const [menu, setMenu] = useState([]);
  const [tables, setTables] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedTable, setSelectedTable] = useState('');
  const [cart, setCart] = useState([]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const socket = useSocket();

  const fetchData = async () => {
    try {
      const menuRes = await axios.get(`${BACKEND_URL}/api/menu`);
      const tablesRes = await axios.get(`${BACKEND_URL}/api/tables`);
      if (menuRes.data.success) setMenu(menuRes.data.menu);
      if (tablesRes.data.success) setTables(tablesRes.data.tables);
    } catch (err) {
      console.error('[POS Billing] Error fetching catalog:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update table layouts real-time on connection triggers
  useEffect(() => {
    if (socket) {
      socket.on('table:update', () => fetchData());
      return () => socket.off('table:update');
    }
  }, [socket]);

  // Cart operations
  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(i => {
      if (i.id === id) {
        const newQty = i.quantity + delta;
        return newQty > 0 ? { ...i, quantity: newQty } : i;
      }
      return i;
    }));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedTable('');
    setDiscountPercent(0);
  };

  // Billing calculations
  const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.price) * item.quantity), 0);
  const tax = parseFloat((subtotal * 0.18).toFixed(2)); // 18% standard GST
  const discount = parseFloat(((subtotal * discountPercent) / 100).toFixed(2));
  const total = parseFloat((subtotal + tax - discount).toFixed(2));

  // Settle POS invoice transactions and generate instant PDF invoices
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setLoading(true);
    setSuccessMsg('');

    try {
      // 1. Create order
      const orderItems = cart.map(i => ({
        menu_item_id: i.id,
        quantity: i.quantity,
        special_instructions: ''
      }));

      const orderPayload = {
        table_id: selectedTable || null,
        items: orderItems
      };

      const orderRes = await axios.post(`${BACKEND_URL}/api/orders`, orderPayload);
      if (!orderRes.data.success) throw new Error('Order creation failed.');

      const orderId = orderRes.data.order.id;

      // 2. Generate invoice sheet
      const invPayload = {
        order_id: orderId,
        discount_amount: discount
      };
      const invRes = await axios.post(`${BACKEND_URL}/api/billing/invoices`, invPayload);
      if (!invRes.data.success) throw new Error('Invoice generation failed.');

      const invoiceId = invRes.data.invoice.id;

      // 3. Complete payment settlement
      const payRes = await axios.put(`${BACKEND_URL}/api/billing/invoices/${invoiceId}/pay`, {
        payment_method: paymentMethod
      });

      if (payRes.data.success) {
        setSuccessMsg(`Check settled successfully! Order ID: #${orderId}`);
        
        // Print PDF bill invoice sheet
        generatePdfInvoice(payRes.data.invoice, orderRes.data.order);
        
        clearCart();
        fetchData();
      }
    } catch (err) {
      console.error('[POS Checkout] Settlement failed:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // High-fidelity jsPDF invoice compiler
  const generatePdfInvoice = (invoice, order) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 150] // Receipt roll standard sizing
    });

    // Formatting HSL Receipt fonts
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.text("DINEFLOW AI", 40, 12, { align: "center" });

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Premium Gastro POS Systems", 40, 16, { align: "center" });
    doc.text("Settle Sheet Receipt", 40, 20, { align: "center" });
    
    doc.setLineWidth(0.2);
    doc.line(5, 24, 75, 24);

    // Metadata details
    doc.setFontSize(7);
    doc.text(`Receipt ID: #${invoice.id}`, 6, 29);
    doc.text(`Table: ${order.table_number ? 'Table ' + order.table_number : 'Takeout'}`, 6, 33);
    doc.text(`Payment: ${invoice.payment_method.toUpperCase()}`, 6, 37);
    doc.text(`Date: ${new Date(invoice.created_at || Date.now()).toLocaleString()}`, 6, 41);

    doc.line(5, 45, 75, 45);

    // Table header titles
    doc.setFont("Helvetica", "bold");
    doc.text("Item Name", 6, 49);
    doc.text("Qty", 48, 49, { align: "right" });
    doc.text("Price", 58, 49, { align: "right" });
    doc.text("Total", 74, 49, { align: "right" });
    doc.setFont("Helvetica", "normal");

    doc.line(5, 51, 75, 51);

    let yOffset = 55;
    
    // List individual items details
    cart.forEach(item => {
      doc.text(item.name.substring(0, 18), 6, yOffset);
      doc.text(item.quantity.toString(), 48, yOffset, { align: "right" });
      doc.text(`$${parseFloat(item.price).toFixed(2)}`, 58, yOffset, { align: "right" });
      doc.text(`$${(parseFloat(item.price) * item.quantity).toFixed(2)}`, 74, yOffset, { align: "right" });
      yOffset += 4.5;
    });

    doc.line(5, yOffset + 1, 75, yOffset + 1);
    yOffset += 5;

    // Numerical totals
    doc.text("Subtotal:", 48, yOffset, { align: "right" });
    doc.text(`$${invoice.subtotal.toFixed(2)}`, 74, yOffset, { align: "right" });
    
    yOffset += 4;
    doc.text("GST Tax (18%):", 48, yOffset, { align: "right" });
    doc.text(`$${invoice.tax_amount.toFixed(2)}`, 74, yOffset, { align: "right" });
    
    if (invoice.discount_amount > 0) {
      yOffset += 4;
      doc.setFont("Helvetica", "bold");
      doc.text("Discounts:", 48, yOffset, { align: "right" });
      doc.text(`-$${invoice.discount_amount.toFixed(2)}`, 74, yOffset, { align: "right" });
      doc.setFont("Helvetica", "normal");
    }

    yOffset += 5;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.text("TOTAL DUE:", 48, yOffset, { align: "right" });
    doc.text(`$${invoice.total_amount.toFixed(2)}`, 74, yOffset, { align: "right" });

    yOffset += 8;
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(7);
    doc.text("Thank you for dining with us!", 40, yOffset, { align: "center" });

    // Trigger PDF download download in browser
    doc.save(`dineflow_invoice_${invoice.id}.pdf`);
  };

  const categories = ['all', 'appetizer', 'main', 'dessert', 'beverage'];

  const filteredMenu = activeCategory === 'all' 
    ? menu 
    : menu.filter(m => m.category === activeCategory);

  return (
    <div className="space-y-6 pb-12 h-[90vh] flex flex-col">
      {/* Header section */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 text-brand-orange text-[10px] uppercase font-bold tracking-widest">
            <Sparkles size={12} />
            <span>POS Checkout</span>
          </div>
          <h2 className="text-3xl font-display font-extrabold tracking-tight">Billing Terminal</h2>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-bounce">
          <CheckCircle size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Grid: Left Catalog / Right Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 overflow-hidden min-h-0">
        
        {/* Left Side Catalog Selector */}
        <div className="lg:col-span-2 flex flex-col space-y-4 overflow-hidden h-full">
          {/* Category Tabs */}
          <div className="flex gap-2 pb-2 overflow-x-auto select-none">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                  activeCategory === cat
                    ? 'bg-brand-orange text-white shadow-md'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700/60 light:bg-slate-100 light:text-slate-600'
                }`}
              >
                {cat === 'all' ? 'All Dishes' : `${cat}s`}
              </button>
            ))}
          </div>

          {/* Dishes Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto flex-1 pr-2">
            {filteredMenu.map(item => (
              <GlassCard
                key={item.id}
                hoverEffect={true}
                onClick={() => addToCart(item)}
                className="p-4 flex flex-col justify-between border-slate-850 hover:border-brand-orange/40 h-44 select-none bg-slate-900/40"
              >
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-bold text-brand-orange tracking-widest">{item.category}</span>
                  <h4 className="text-xs font-bold leading-snug line-clamp-1">{item.name}</h4>
                  <p className="text-[10px] text-slate-400 font-light leading-normal line-clamp-2">{item.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/40">
                  <span className="text-xs font-extrabold text-brand-orange">${parseFloat(item.price).toFixed(2)}</span>
                  <span className="text-[9px] bg-slate-850 text-slate-400 px-2 py-0.5 rounded-md font-bold uppercase">Add +</span>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* Right Side Cart Drawer */}
        <div className="glass-panel p-6 flex flex-col justify-between h-full border border-slate-850">
          <div className="space-y-5 flex-1 flex flex-col overflow-hidden">
            {/* Header info */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 light:border-slate-200/60">
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} className="text-brand-orange" />
                <h3 className="font-display font-bold text-sm">Active Bill</h3>
              </div>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold uppercase">
                {cart.length} items
              </span>
            </div>

            {/* Table layout selector */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Assign Table</label>
                <select
                  value={selectedTable}
                  onChange={(e) => setSelectedTable(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-950/40 border border-slate-850 text-xs text-slate-300 light:bg-slate-100 light:border-slate-200 outline-none"
                >
                  <option value="">Takeout Booking</option>
                  {tables.map(t => (
                    <option key={t.id} value={t.id} disabled={t.status === 'occupied'}>
                      Table {t.table_number} ({t.capacity} pax) - {t.status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Discounts</label>
                <select
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseInt(e.target.value))}
                  className="w-full p-2.5 rounded-lg bg-slate-950/40 border border-slate-850 text-xs text-slate-300 light:bg-slate-100 light:border-slate-200 outline-none"
                >
                  <option value="0">0% Discount</option>
                  <option value="5">5% off Roster</option>
                  <option value="10">10% Off Roster</option>
                  <option value="15">15% Off VIP</option>
                  <option value="20">20% Festive Off</option>
                </select>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 select-none">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs font-light gap-2 py-12">
                  <Receipt size={24} />
                  <span>Your active billing cart is empty. Click dishes to add.</span>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="flex justify-between items-center gap-3">
                    <div className="truncate flex-1">
                      <h4 className="text-xs font-bold leading-tight truncate">{item.name}</h4>
                      <span className="text-[10px] text-brand-orange font-bold">${parseFloat(item.price).toFixed(2)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 light:bg-slate-200 transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 light:bg-slate-200 transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                      
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="w-6 h-6 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center text-red-400 transition-colors ml-1"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Settle Operations Card */}
          <div className="border-t border-slate-800/60 light:border-slate-200/60 pt-4 space-y-4">
            {/* Calculation summary */}
            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Subtotal Roster:</span>
                <span className="font-semibold text-slate-300">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST Tax (18%):</span>
                <span className="font-semibold text-slate-300">${tax.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand-orange">
                  <span className="font-bold">Discounts:</span>
                  <span className="font-bold">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm pt-2 border-t border-slate-800/30">
                <span className="font-bold text-slate-200">TOTAL DUE:</span>
                <span className="font-extrabold text-brand-orange text-base">${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Settle switches */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => setPaymentMethod('card')}
                className={`py-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 transition-colors ${
                  paymentMethod === 'card'
                    ? 'bg-brand-orange/15 text-brand-orange border border-brand-orange/30'
                    : 'bg-slate-900 border border-slate-800 text-slate-500'
                }`}
              >
                <CreditCard size={10} />
                <span>Card</span>
              </button>
              <button
                onClick={() => setPaymentMethod('cash')}
                className={`py-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-900 border border-slate-800 text-slate-500'
                }`}
              >
                <DollarSign size={10} />
                <span>Cash</span>
              </button>
              <button
                onClick={() => setPaymentMethod('upi')}
                className={`py-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 transition-colors ${
                  paymentMethod === 'upi'
                    ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                    : 'bg-slate-900 border border-slate-800 text-slate-500'
                }`}
              >
                <Sparkles size={10} />
                <span>UPI</span>
              </button>
            </div>

            {/* Checkout CTA */}
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || loading}
              className="w-full py-3.5 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange/90 transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-brand-orange/20 shadow-md disabled:opacity-50"
            >
              <FileText size={16} />
              <span>Settle & Print Receipt</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PosBilling;

