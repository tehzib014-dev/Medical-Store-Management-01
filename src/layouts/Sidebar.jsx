import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Box, ShoppingCart, 
  Settings, LogOut, FileText, FileBarChart, 
  Truck, ShoppingBag, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function Sidebar({ isOpen, setIsOpen }) {
  const { logout, hasRole } = useAuth();

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/', roles: ['admin', 'staff'] },
    { name: 'Medicines', icon: Box, path: '/medicines', roles: ['admin', 'staff'] },
    { name: 'Billing', icon: FileText, path: '/billing', roles: ['admin', 'staff'] },
    { name: 'Sales', icon: ShoppingCart, path: '/sales', roles: ['admin', 'staff'] },
    { name: 'Purchases', icon: ShoppingBag, path: '/purchases', roles: ['admin'] },
    { name: 'Suppliers', icon: Truck, path: '/suppliers', roles: ['admin'] },
    { name: 'Reports', icon: FileBarChart, path: '/reports', roles: ['admin'] },
    { name: 'Settings', icon: Settings, path: '/settings', roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => hasRole(item.roles));

  return (
    <aside 
      className={cn(
        "fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-dark-card border-r border-slate-200 dark:border-dark-border h-screen flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}
    >
      <div className="p-6 flex items-center justify-between border-b border-slate-200 dark:border-dark-border h-16 md:h-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">
            +
          </div>
          <span className="text-xl font-bold text-slate-800 dark:text-white">MediStore</span>
        </div>
        <button 
          className="lg:hidden p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white"
          onClick={() => setIsOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2 no-scrollbar">
        {filteredNavItems.map((item) => {
          const isItemActive = window.location.pathname === item.path || 
            (item.path === '/' && (window.location.pathname === '/admin-dashboard' || window.location.pathname === '/staff-dashboard'));
          return (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all group",
                isItemActive 
                  ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400" 
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-border hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-transform group-hover:scale-110",
                isItemActive ? "text-primary-600 dark:text-primary-400" : ""
              )} />
              {item.name}
            </NavLink>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-dark-border shrink-0">
        <button 
          onClick={() => logout()}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all group"
        >
          <LogOut className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          Logout
        </button>
      </div>
    </aside>
  );
}
