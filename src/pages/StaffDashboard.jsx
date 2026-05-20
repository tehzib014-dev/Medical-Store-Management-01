import { useState } from 'react';
import useAlerts from '../hooks/useAlerts';
import useMedicines from '../hooks/useMedicines';
import { 
  Package, AlertTriangle, XOctagon, Clock, 
  Sparkles, FileText, ArrowRight, ShieldAlert 
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function StaffDashboard() {
  const { 
    lowStockList, expiringSoonList, expiredList, 
    lowStockCount, warningCount, criticalCount, 
    loading: alertsLoading 
  } = useAlerts();
  
  const { medicines, loading: medsLoading } = useMedicines();
  const [activeAlertTab, setActiveAlertTab] = useState('low-stock');

  const isPageLoading = alertsLoading || medsLoading;

  const statCards = [
    {
      title: 'Active Inventory',
      value: medicines.length,
      subtitle: 'Registered medicines',
      icon: Package,
      color: 'indigo'
    },
    {
      title: 'Low Stock Alerts',
      value: lowStockCount,
      subtitle: 'Below threshold qty',
      icon: AlertTriangle,
      color: 'amber',
      isWarning: lowStockCount > 0
    },
    {
      title: 'Expired Products',
      value: criticalCount,
      subtitle: 'Immediate action!',
      icon: XOctagon,
      color: 'red',
      isCritical: criticalCount > 0
    }
  ];

  const getColorClasses = (color, isCritical, isWarning) => {
    if (isCritical) return 'bg-red-500 text-white animate-pulse';
    if (isWarning) return 'bg-amber-500 text-white';
    
    const classes = {
      indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
      amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
      red: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400',
    };
    return classes[color] || 'bg-blue-50 text-blue-600';
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            Staff Console
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Real-time pharmacy inventory monitor and POS terminal access.
          </p>
        </div>
        
        <div className="flex gap-2.5">
          <Link 
            to="/billing" 
            className="btn-primary shadow-primary-500/15 py-2.5 px-5 text-sm font-semibold flex items-center gap-2 transition-transform hover:-translate-y-0.5"
          >
            <FileText className="w-4 h-4" />
            <span>Open POS Cashier</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {isPageLoading ? (
        <div className="p-16 text-center card flex flex-col items-center justify-center min-h-[350px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Loading terminal monitor...</p>
        </div>
      ) : (
        <>
          {/* Expiry Banner warning */}
          {criticalCount > 0 && (
            <div className="bg-red-50 dark:bg-red-950/25 border border-red-200 dark:border-red-900/35 p-4 rounded-xl flex items-center gap-3.5">
              <div className="p-2 bg-red-100 dark:bg-red-500/20 text-red-650 dark:text-red-400 rounded-lg">
                <ShieldAlert className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-red-800 dark:text-red-400 uppercase tracking-wider">Critical Expiry Warning</h4>
                <p className="text-xs text-red-600 dark:text-red-350 mt-0.5 font-medium">
                  There are <strong className="font-extrabold">{criticalCount} expired medicine batches</strong> active in stock. Please immediately flag and dispose of these batches.
                </p>
              </div>
              <Link 
                to="/medicines" 
                className="px-3.5 py-2 bg-red-650 hover:bg-red-750 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
              >
                Inspect Catalog
              </Link>
            </div>
          )}

          {/* Stat Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {statCards.map((stat, i) => (
              <div 
                key={i} 
                className="card p-6 group hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-default"
              >
                <div className="flex justify-between items-start">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                      {stat.title}
                    </p>
                    <h3 className="text-3xl font-black text-slate-800 dark:text-white mt-2">
                      {stat.value}
                    </h3>
                  </div>
                  <div className={`p-3 rounded-xl shrink-0 ${getColorClasses(stat.color, stat.isCritical, stat.isWarning)}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </div>
                <div className="mt-4 text-xs text-slate-450 dark:text-slate-400 font-medium">
                  <span>{stat.subtitle}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Action Panels & Feeds */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions Shortcuts */}
            <div className="card p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  Terminal Shortcuts
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Quickly navigate to active operations consoles to process orders or manage medicines.
                </p>
              </div>

              <div className="space-y-3">
                <Link 
                  to="/billing" 
                  className="w-full flex items-center justify-between p-3.5 bg-slate-50 dark:bg-dark-bg/25 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 border border-slate-100 dark:border-dark-border/40 hover:border-indigo-200 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 hover:text-indigo-650 dark:hover:text-indigo-400 transition-all group"
                >
                  <span>New Customer Order Invoice</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link 
                  to="/medicines" 
                  className="w-full flex items-center justify-between p-3.5 bg-slate-50 dark:bg-dark-bg/25 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 border border-slate-100 dark:border-dark-border/40 hover:border-indigo-200 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 hover:text-indigo-650 dark:hover:text-indigo-400 transition-all group"
                >
                  <span>Search Medicines Catalog</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Inventory Alerts Feeds (Low Stock / Expiry Warnings) */}
            <div className="card p-6 lg:col-span-2 flex flex-col">
              <div className="flex border-b border-slate-100 dark:border-dark-border pb-3 shrink-0 justify-between items-center">
                <div className="flex gap-6">
                  <button 
                    onClick={() => setActiveAlertTab('low-stock')}
                    className={`text-sm font-bold pb-1 transition-all ${
                      activeAlertTab === 'low-stock' 
                        ? 'text-primary-500 border-b-2 border-primary-500' 
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    Low Stock Batches ({lowStockCount})
                  </button>
                  <button 
                    onClick={() => setActiveAlertTab('expiry')}
                    className={`text-sm font-bold pb-1 transition-all ${
                      activeAlertTab === 'expiry' 
                        ? 'text-primary-500 border-b-2 border-primary-500' 
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    Expiry Warnings ({warningCount + criticalCount})
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto mt-4 space-y-3 max-h-[250px] no-scrollbar">
                {activeAlertTab === 'low-stock' && (
                  lowStockList.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                      <Clock className="w-8 h-8 stroke-[1.2] text-emerald-500 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">Stock levels are healthy</p>
                    </div>
                  ) : (
                    lowStockList.map(med => (
                      <div 
                        key={med.id} 
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-dark-bg/20 border border-slate-100 dark:border-dark-border/40 rounded-xl hover:border-amber-300 dark:hover:border-amber-500/50 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                          <p className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5">Batch: {med.batchNo || 'N/A'}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                            {med.quantity} remaining
                          </span>
                        </div>
                      </div>
                    ))
                  )
                )}

                {activeAlertTab === 'expiry' && (
                  (expiredList.length === 0 && expiringSoonList.length === 0) ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                      <Clock className="w-8 h-8 stroke-[1.2] text-emerald-500 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">No expiry warnings</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {expiredList.map(med => (
                        <div 
                          key={med.id} 
                          className="flex items-center gap-3 p-3 bg-red-50/30 dark:bg-red-950/10 border border-red-200/50 dark:border-red-900/30 rounded-xl"
                        >
                          <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-500/10 flex items-center justify-center shrink-0">
                            <XOctagon className="w-4 h-4 text-red-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                            <p className="text-[9px] text-red-650 font-bold mt-0.5 uppercase tracking-wide">EXPIRED</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono font-medium">{med.expiryDate}</span>
                          </div>
                        </div>
                      ))}

                      {expiringSoonList.map(med => (
                        <div 
                          key={med.id} 
                          className="flex items-center gap-3 p-3 bg-amber-50/30 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 rounded-xl"
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-amber-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                            <p className="text-[9px] text-amber-600 font-bold mt-0.5 uppercase tracking-wide">EXPIRING SOON</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono font-medium">{med.expiryDate}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
