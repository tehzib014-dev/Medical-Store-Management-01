import { useState, useMemo } from 'react';
import useAlerts from '../hooks/useAlerts';
import useSalesData from '../hooks/useSalesData';
import useMedicines from '../hooks/useMedicines';
import { 
  DollarSign, TrendingUp, Package, AlertTriangle, 
  XOctagon, ArrowUpRight, ShieldAlert, Sparkles, Clock 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { 
    lowStockList, expiringSoonList, expiredList, 
    lowStockCount, warningCount, criticalCount, 
    loading: alertsLoading 
  } = useAlerts();
  
  const { invoices, loading: salesLoading } = useSalesData();
  const { medicines, loading: medsLoading } = useMedicines();

  // Active Alerts Feed tab: 'low-stock' or 'expiry'
  const [activeAlertTab, setActiveAlertTab] = useState('low-stock');

  // 1. Calculate general revenue & total counts
  const totals = useMemo(() => {
    const totalTransactions = invoices.length;
    const totalRevenue = invoices.reduce((acc, curr) => acc + curr.total, 0);
    
    // Average transaction total
    const averageOrder = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
    
    return {
      totalTransactions,
      totalRevenue,
      averageOrder
    };
  }, [invoices]);

  // 2. Generate Chart Data (Last 7 Days)
  const chartData = useMemo(() => {
    const dailyMap = {};
    const today = new Date();
    
    // Seed last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const label = d.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
      dailyMap[label] = { date: label, Revenue: 0 };
    }

    // Accumulate invoice totals
    invoices.forEach(inv => {
      const label = new Date(inv.createdAt).toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
      if (dailyMap[label] !== undefined) {
        dailyMap[label].Revenue += inv.total;
      }
    });

    return Object.values(dailyMap);
  }, [invoices]);

  const statCards = [
    {
      title: 'Total Transactions',
      value: totals.totalTransactions,
      subtitle: 'Completed sales',
      icon: TrendingUp,
      color: 'blue'
    },
    {
      title: 'Cumulative Revenue',
      value: `$${Number(totals.totalRevenue).toFixed(2)}`,
      subtitle: 'Gross cash flow',
      icon: DollarSign,
      color: 'green'
    },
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
      subtitle: 'Qty below threshold',
      icon: AlertTriangle,
      color: 'amber',
      isWarning: lowStockCount > 0
    },
    {
      title: 'Expired Products',
      value: criticalCount,
      subtitle: 'Action required!',
      icon: XOctagon,
      color: 'red',
      isCritical: criticalCount > 0
    }
  ];

  const getColorClasses = (color, isCritical, isWarning) => {
    if (isCritical) {
      return 'bg-red-500 text-white animate-pulse';
    }
    if (isWarning) {
      return 'bg-amber-500 text-white';
    }
    const classes = {
      blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
      green: 'bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-400',
      indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
      amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
      red: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400',
    };
    return classes[color] || classes.blue;
  };

  const isPageLoading = alertsLoading || salesLoading || medsLoading;

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            Dashboard Overview
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Welcome back! Here is a real-time summary of your pharmacy metrics and alert conditions.
          </p>
        </div>
        
        {/* Quick action gates */}
        <div className="flex gap-2.5">
          <Link 
            to="/billing" 
            className="btn-primary shadow-primary-500/15 py-2 px-4 text-sm font-semibold flex items-center gap-1.5"
          >
            <span>Open POS Cashier</span>
          </Link>
        </div>
      </div>

      {isPageLoading ? (
        <div className="p-16 text-center card flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Loading live metric feeds...</p>
        </div>
      ) : (
        <>
          {/* Critical Warnings Banner if Expired items exist */}
          {criticalCount > 0 && (
            <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-4 rounded-xl flex items-center gap-3.5 animate-bounce-short">
              <div className="p-2 bg-red-150 dark:bg-red-500/20 text-red-600 dark:text-red-450 rounded-lg">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-red-800 dark:text-red-400 uppercase tracking-wider">Critical Expiry Warning</h4>
                <p className="text-xs text-red-600 dark:text-red-300 mt-0.5 font-medium">
                  There are <strong className="font-extrabold">{criticalCount} expired medicine batches</strong> currently active in your inventory database. Please dispose of these products to ensure absolute health compliance.
                </p>
              </div>
              <Link 
                to="/medicines" 
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
              >
                Clear Inventory
              </Link>
            </div>
          )}

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6">
            {statCards.map((stat, i) => (
              <div 
                key={i} 
                className="card p-5 group hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-default"
              >
                <div className="flex justify-between items-start">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                      {stat.title}
                    </p>
                    <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1.5">
                      {stat.value}
                    </h3>
                  </div>
                  <div className={`p-2.5 rounded-xl shrink-0 ${getColorClasses(stat.color, stat.isCritical, stat.isWarning)}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-450 dark:text-slate-400 font-medium">
                  <span>{stat.subtitle}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Main Content Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Sales Analytics Chart (Recharts) */}
            <div className="card p-6 lg:col-span-2 min-h-[400px] flex flex-col justify-between">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary-500" />
                  Weekly Revenue Trend
                </h2>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase">Real-Time Data</span>
              </div>
              
              <div className="flex-1 w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-dark-border" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} style={{ fontSize: '10px' }} />
                    <YAxis tickLine={false} axisLine={false} style={{ fontSize: '10px' }} />
                    <Tooltip 
                      contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                      labelStyle={{ fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="Revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Dynamic Alerts & Warning Panel */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              {/* Tab Selector */}
              <div className="flex border-b border-slate-100 dark:border-dark-border pb-3 shrink-0 justify-between items-center">
                <div className="flex gap-4">
                  <button 
                    onClick={() => setActiveAlertTab('low-stock')}
                    className={`text-sm font-bold pb-1 transition-all ${
                      activeAlertTab === 'low-stock' 
                        ? 'text-primary-500 border-b-2 border-primary-500' 
                        : 'text-slate-400 hover:text-slate-650'
                    }`}
                  >
                    Low Stock ({lowStockCount})
                  </button>
                  <button 
                    onClick={() => setActiveAlertTab('expiry')}
                    className={`text-sm font-bold pb-1 transition-all ${
                      activeAlertTab === 'expiry' 
                        ? 'text-primary-500 border-b-2 border-primary-500' 
                        : 'text-slate-400 hover:text-slate-650'
                    }`}
                  >
                    Expiry ({warningCount + criticalCount})
                  </button>
                </div>
              </div>

              {/* Feed items list */}
              <div className="flex-1 overflow-y-auto mt-4 space-y-3 no-scrollbar max-h-[300px]">
                
                {/* Low Stock Alerts list */}
                {activeAlertTab === 'low-stock' && (
                  lowStockList.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                      <Clock className="w-10 h-10 stroke-[1.2] text-emerald-500 mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">Stock Levels are Healthy!</p>
                      <p className="text-[10px] mt-0.5">No products currently below low stock threshold.</p>
                    </div>
                  ) : (
                    lowStockList.map(med => (
                      <div 
                        key={med.id} 
                        className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-dark-bg/20 border border-slate-100 dark:border-dark-border/40 rounded-xl hover:border-amber-300 transition-colors"
                      >
                        <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                          <p className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5 truncate">Batch: {med.batchNo || 'N/A'}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 shrink-0">
                            {med.quantity} left
                          </span>
                        </div>
                      </div>
                    ))
                  )
                )}

                {/* Expiry alerts list (Expired & Expiring within 30 days) */}
                {activeAlertTab === 'expiry' && (
                  (expiredList.length === 0 && expiringSoonList.length === 0) ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                      <Clock className="w-10 h-10 stroke-[1.2] text-emerald-500 mb-2" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">No Expiry Warnings!</p>
                      <p className="text-[10px] mt-0.5">All inventory items have safe expiry metrics.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Critical Expired list */}
                      {expiredList.map(med => (
                        <div 
                          key={med.id} 
                          className="flex items-center gap-3 p-2.5 bg-red-50/40 dark:bg-red-950/10 border border-red-200 dark:border-red-900/30 rounded-xl"
                        >
                          <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                            <XOctagon className="w-4 h-4 text-red-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                            <p className="text-[9px] text-red-600 font-bold mt-0.5 uppercase">CRITICAL: EXPIRED</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono font-medium">
                              {med.expiryDate}
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Warning 30-day list */}
                      {expiringSoonList.map(med => (
                        <div 
                          key={med.id} 
                          className="flex items-center gap-3 p-2.5 bg-amber-50/40 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/30 rounded-xl"
                        >
                          <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-amber-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                            <p className="text-[9px] text-amber-600 font-bold mt-0.5 uppercase">Warning: Expiring soon</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono font-medium">
                              {med.expiryDate}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

              </div>
              
              {/* restock audit link */}
              {lowStockCount > 0 && activeAlertTab === 'low-stock' && (
                <Link 
                  to="/purchases"
                  className="w-full text-center py-2 border border-slate-200 dark:border-dark-border rounded-lg text-xs font-bold text-primary-500 hover:bg-slate-50 mt-4 block"
                >
                  Restock Procurement
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
