import { Bell, Search, Sun, Moon, Menu } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ toggleSidebar }) {
  const { isDarkMode, toggleTheme } = useTheme();
  const { currentUser, userProfile } = useAuth();

  return (
    <header className="h-16 md:h-20 px-4 md:px-8 bg-white/80 dark:bg-dark-card/80 backdrop-blur-md border-b border-slate-200 dark:border-dark-border flex items-center justify-between sticky top-0 z-10 transition-colors duration-200">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={toggleSidebar}
          className="lg:hidden p-2 -ml-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-dark-border transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
        
        <div className="flex-1 max-w-xl hidden sm:block">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Search inventory, patients, or orders..." 
              className="w-full bg-slate-100 dark:bg-dark-bg border-transparent focus:bg-white dark:focus:bg-dark-card pl-12 pr-4 py-2.5 rounded-full text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-6 ml-4">
        <button className="sm:hidden p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white rounded-full">
          <Search className="w-5 h-5" />
        </button>

        <button 
          onClick={toggleTheme}
          className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white bg-slate-100 dark:bg-dark-bg hover:bg-slate-200 dark:hover:bg-dark-border rounded-full transition-all"
        >
          {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        
        <button className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white relative bg-slate-100 dark:bg-dark-bg hover:bg-slate-200 dark:hover:bg-dark-border rounded-full transition-all">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-dark-bg"></span>
        </button>

        <div className="flex items-center gap-3 pl-3 md:pl-6 border-l border-slate-200 dark:border-dark-border">
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 font-bold uppercase">
            {userProfile?.name ? userProfile.name[0] : (currentUser?.email ? currentUser.email[0] : 'U')}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[120px]">
              {userProfile?.name || currentUser?.email?.split('@')[0] || 'User'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
              {userProfile?.role || 'Staff'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
