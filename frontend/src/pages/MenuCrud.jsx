import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import axios from 'axios';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  UtensilsCrossed, 
  FolderPlus, 
  DollarSign, 
  FileText, 
  Image as ImageIcon,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const MenuCrud = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filtering by category
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal open states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedItemToEdit, setSelectedItemToEdit] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'main',
    image_url: '',
    is_available: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load menu items
  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${BACKEND_URL}/api/menu`);
      if (response.data.success) {
        setMenuItems(response.data.menu);
      }
    } catch (err) {
      console.error('[Menu CRUD Page] Fetch error:', err);
      setError('Failed to fetch menu catalog. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Reset form helper
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'main',
      image_url: '',
      is_available: true
    });
  };

  // Handle form change
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Submit new menu item
  const handleCreateItem = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (!formData.name || !formData.price || !formData.category) {
      setError('Please provide a name, price, and category.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await axios.post(`${BACKEND_URL}/api/menu`, {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        category: formData.category,
        image_url: formData.image_url || undefined
      });

      if (response.data.success) {
        showSuccess(`Menu item "${formData.name}" created successfully!`);
        setIsCreateModalOpen(false);
        resetForm();
        fetchMenu();
      }
    } catch (err) {
      console.error('[Menu CRUD Page] Create error:', err);
      setError(err.response?.data?.message || 'Failed to create menu item. Ensure unique names.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Trigger Edit Modal prepopulating form
  const openEditModal = (item) => {
    setSelectedItemToEdit(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category,
      image_url: item.image_url || '',
      is_available: item.is_available ?? true
    });
  };

  // Submit edit changes
  const handleEditItem = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await axios.put(`${BACKEND_URL}/api/menu/${selectedItemToEdit.id}`, {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        category: formData.category,
        image_url: formData.image_url,
        is_available: formData.is_available
      });

      if (response.data.success) {
        showSuccess(`Menu item updated successfully.`);
        setSelectedItemToEdit(null);
        resetForm();
        fetchMenu();
      }
    } catch (err) {
      console.error('[Menu CRUD Page] Edit error:', err);
      setError(err.response?.data?.message || 'Failed to update menu item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Perform soft delete
  const handleDeleteItem = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from the active menu roster?`)) return;
    
    setError('');
    try {
      const response = await axios.delete(`${BACKEND_URL}/api/menu/${id}`);
      if (response.data.success) {
        showSuccess(`"${name}" was successfully removed.`);
        fetchMenu();
      }
    } catch (err) {
      console.error('[Menu CRUD Page] Delete error:', err);
      setError(err.response?.data?.message || 'Failed to remove menu item.');
    }
  };

  // Active filter helper
  const categories = ['all', 'appetizer', 'main', 'dessert', 'beverage'];
  const filteredItems = menuItems.filter(item => {
    if (selectedCategory === 'all') return true;
    return item.category === selectedCategory;
  });

  return (
    <div className="relative min-h-screen">
      {/* Dynamic Background elements */}
      <div className="orb w-[300px] h-[300px] bg-red-500/10 top-1/3 right-1/4 animate-orb" />
      <div className="orb w-[200px] h-[200px] bg-brand-orange/5 bottom-1/3 left-10 animate-orb" />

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

      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Menu Catalog Editor
          </h1>
          <p className="text-sm text-slate-400">Add, edit, or archive items on your dining menu, pricing schedules, and live descriptions.</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsCreateModalOpen(true);
          }}
          className="flex items-center gap-2 bg-gradient-to-r from-brand-orange to-red-500 text-white px-5 py-3 rounded-xl font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition-all shadow-lg shadow-brand-orange/20"
        >
          <Plus size={16} />
          <span>Add Menu Item</span>
        </button>
      </div>

      {/* Category Slider filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-5 py-2.5 rounded-full font-semibold text-xs uppercase tracking-wider transition-all whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-brand-orange text-white shadow-lg shadow-brand-orange/15 border border-brand-orange/30'
                : 'bg-slate-950/20 border border-slate-850/40 text-slate-400 hover:text-slate-250 hover:bg-slate-900/30 light:bg-white light:border-slate-200 light:text-slate-600'
            }`}
          >
            {cat}s ({
              cat === 'all' 
                ? menuItems.length 
                : menuItems.filter(item => item.category === cat).length
            })
          </button>
        ))}
      </div>

      {/* Grid listing */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
        </div>
      ) : (
        <>
          {filteredItems.length === 0 ? (
            <GlassCard className="flex flex-col items-center justify-center text-center py-20 text-slate-500 border-dashed border-slate-800">
              <UtensilsCrossed size={48} className="text-slate-700 mb-4" />
              <p className="font-semibold text-slate-400">No items available in this category</p>
              <p className="text-xs text-slate-600 max-w-xs mt-1">Create your restaurant's recipes and details using the "Add Menu Item" button above.</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredItems.map(item => (
                <GlassCard key={item.id} className="p-0 border-slate-900/60 overflow-hidden flex flex-col justify-between group h-full">
                  <div>
                    {/* Item Image */}
                    <div className="relative h-48 bg-slate-950 overflow-hidden shrink-0">
                      <img 
                        src={item.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'} 
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                      />
                      <span className="absolute top-4 left-4 text-[10px] bg-slate-950/80 border border-slate-850/60 text-brand-orange rounded-full px-3 py-1 font-bold uppercase tracking-wider backdrop-blur-md">
                        {item.category}
                      </span>
                      <div className="absolute top-4 right-4 flex gap-1.5">
                        {!item.is_available && (
                          <span className="text-[10px] bg-rose-500/90 text-white rounded-full px-3 py-1 font-bold uppercase tracking-wider backdrop-blur-md">
                            Archived / Unavailable
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Meta info */}
                    <div className="p-6 space-y-2">
                      <div className="flex justify-between items-start">
                        <h3 className="font-display font-bold text-slate-200 text-base tracking-tight leading-none truncate pr-2" title={item.name}>
                          {item.name}
                        </h3>
                        <span className="font-bold font-display text-brand-orange text-base">${parseFloat(item.price).toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                        {item.description || 'No description provided for this catalog recipe item.'}
                      </p>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="px-6 pb-6 pt-3 flex gap-3 border-t border-slate-850/30 group-hover:border-slate-800/40">
                    <button
                      onClick={() => openEditModal(item)}
                      className="flex-1 bg-slate-950/40 border border-slate-800 hover:bg-slate-850 hover:text-slate-200 text-slate-400 rounded-xl py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Edit3 size={12} /> Edit Dish
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      className="bg-slate-950/40 border border-slate-800 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/20 text-slate-400 rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-center transition-colors"
                      title="Archive from Menu"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </>
      )}

      {/* ========================================================
          MODAL TEMPLATE: CREATE / EDIT MENU ITEM
         ======================================================== */}
      <AnimatePresence>
        {(isCreateModalOpen || selectedItemToEdit) && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-panel w-full max-w-lg p-6 border-brand-orange/30 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <div className="orb w-[150px] h-[150px] bg-red-500 -bottom-10 -left-10" />

              <h3 className="font-display font-bold text-xl text-slate-200 mb-6 flex items-center gap-2">
                <UtensilsCrossed size={20} className="text-brand-orange" />
                {selectedItemToEdit ? 'Modify Menu Recipe' : 'Add New Menu Item'}
              </h3>

              <form onSubmit={selectedItemToEdit ? handleEditItem : handleCreateItem} className="space-y-4">
                {/* 1. Name & Price in row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                      <UtensilsCrossed size={12} /> Dish Name
                    </label>
                    <input 
                      type="text"
                      name="name"
                      placeholder="e.g. Fettuccine Alfredo"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                      <DollarSign size={12} /> Price ($)
                    </label>
                    <input 
                      type="number"
                      name="price"
                      step="0.01"
                      min="0.00"
                      placeholder="18.50"
                      value={formData.price}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                      required
                    />
                  </div>
                </div>

                {/* 2. Category Dropdown */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                    <FolderPlus size={12} /> Menu Category
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                  >
                    <option value="appetizer">Appetizer</option>
                    <option value="main">Main Course</option>
                    <option value="dessert">Dessert</option>
                    <option value="beverage">Beverage</option>
                  </select>
                </div>

                {/* 3. Image URL */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                    <ImageIcon size={12} /> Image Path / URL
                  </label>
                  <input 
                    type="url"
                    name="image_url"
                    placeholder="https://images.unsplash.com/photo-... (optional)"
                    value={formData.image_url}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Left blank, a high-fidelity category stock illustration will serve as the listing photo.</span>
                </div>

                {/* 4. Description */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                    <FileText size={12} /> Dish Description
                  </label>
                  <textarea 
                    name="description"
                    rows="3"
                    placeholder="Describe flavor notes, ingredients, allergy concerns, cooking style..."
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 focus:outline-none focus:border-brand-orange/50 transition-colors placeholder:text-slate-650"
                  />
                </div>

                {/* 5. Switch Availability (Edit only) */}
                {selectedItemToEdit && (
                  <div className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-850 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450 leading-tight">Available / Active</h4>
                      <p className="text-[10px] text-slate-500">Uncheck to mark dish out-of-stock instantly without losing configuration details.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        name="is_available" 
                        checked={formData.is_available} 
                        onChange={handleChange}
                        className="sr-only peer" 
                      />
                      <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-350 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-orange peer-checked:after:bg-white peer-checked:after:border-none"></div>
                    </label>
                  </div>
                )}

                {/* Submit Controls */}
                <div className="flex gap-3 pt-4 border-t border-slate-850/50 mt-6">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-gradient-to-r from-brand-orange to-red-500 text-white font-bold py-3 rounded-xl text-xs hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all shadow-md shadow-brand-orange/10 flex items-center justify-center gap-1.5"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    ) : (
                      <>
                        <CheckCircle size={14} />
                        <span>{selectedItemToEdit ? 'Save Changes' : 'Create Catalog Item'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedItemToEdit(null);
                      setIsCreateModalOpen(false);
                      resetForm();
                    }}
                    className="bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-400 font-bold px-5 py-3 rounded-xl text-xs transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MenuCrud;

