import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  Utensils, 
  CalendarDays, 
  ClipboardList, 
  TrendingUp, 
  LogOut, 
  User, 
  Sun, 
  Moon, 
  ChefHat, 
  Compass
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  if (!user) return null;

  // Compile menu items by role
  const getNavLinks = () => {
    switch (user.role) {
      case 'admin':
        return [
          { name: 'Analytics', path: '/admin/dashboard', icon: LayoutDashboard },
          { name: 'POS Billing', path: '/admin/pos', icon: Compass },
          { name: 'Table Layout', path: '/admin/tables', icon: Utensils },
          { name: 'Reservations', path: '/admin/reservations', icon: CalendarDays },
          { name: 'Menu CRUD', path: '/admin/menu', icon: ClipboardList }
        ];
      case 'waiter':
        return [
          { name: 'Tables Layout', path: '/waiter/tables', icon: Utensils },
          { name: 'Order Grid', path: '/waiter/orders', icon: Compass },
          { name: 'Reservations', path: '/waiter/reservations', icon: CalendarDays }
        ];
      case 'kitchen':
        return [
          { name: 'Kitchen KDS', path: '/kitchen/kds', icon: ChefHat }
        ];
      default:
        return [
          { name: 'My Bookings', path: '/customer/reservations', icon: CalendarDays },
          { name: 'My Orders', path: '/customer/orders', icon: Compass }
        ];
    }
  };

  const navLinks = getNavLinks();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="w-64 glass-panel border-y-0 border-l-0 rounded-none h-screen flex flex-col justify-between p-6 z-30 sticky top-0 transition-all duration-300">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8 px-2 select-none">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-orange to-red-500 flex items-center justify-center text-white shadow-lg font-bold text-xl">
            DF
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight leading-none">DineFlow</h1>
            <span className="text-[10px] text-brand-orange font-semibold tracking-widest uppercase">POS Platform</span>
          </div>
        </div>

        {/* Navigation directory */}
        <nav className="space-y-1.5">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) => 
                `flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-brand-orange text-white shadow-lg shadow-brand-orange/20' 
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 light:text-slate-600 light:hover:bg-slate-200/50 light:hover:text-slate-800'
                }`
              }
            >
              <link.icon size={18} />
              <span>{link.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Context & Footer controls */}
      <div className="space-y-4 pt-4 border-t border-slate-800/60 light:border-slate-200/60">
        {/* Theme Toggler */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 light:text-slate-600 light:hover:bg-slate-200/50 light:hover:text-slate-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-400 light:bg-slate-200 light:text-slate-600 px-2 py-0.5 rounded-full uppercase font-bold">
            {theme}
          </span>
        </button>

        {/* User Card */}
        <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-950/20 border border-slate-850/50 light:bg-slate-100/50">
          <div className="w-9 h-9 rounded-full bg-slate-800 light:bg-slate-250 flex items-center justify-center text-slate-300 light:text-slate-600">
            <User size={18} />
          </div>
          <div className="truncate flex-1">
            <h4 className="text-xs font-bold truncate leading-tight">{user.name}</h4>
            <span className="text-[9px] text-brand-orange uppercase font-bold tracking-widest">{user.role}</span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 text-sm font-medium transition-colors"
        >
          <LogOut size={18} />
          <span>Settle & Exit</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
