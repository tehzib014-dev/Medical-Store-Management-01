import { useState, useEffect, useMemo } from 'react';
import useAlerts from '../hooks/useAlerts';
import useSalesData from '../hooks/useSalesData';
import useMedicines from '../hooks/useMedicines';
import { 
  DollarSign, TrendingUp, Package, AlertTriangle, 
  XOctagon, Sparkles, Clock, ShieldAlert, Search, Plus, 
  Trash2, UserCheck, UserX, Mail, Lock, User
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useToast } from '../context/ToastContext';
import { 
  createStaffAccount, getStaffUsers, 
  toggleStaffStatus, deleteStaffAccount 
} from '../services/auth';

export default function AdminDashboard() {
  const toast = useToast();
  const { 
    lowStockList, expiringSoonList, expiredList, 
    lowStockCount, warningCount, criticalCount, 
    loading: alertsLoading 
  } = useAlerts();
  
  const { invoices, loading: salesLoading } = useSalesData();
  const { medicines, loading: medsLoading } = useMedicines();

  // Staff management state
  const [staffUsers, setStaffUsers] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [activeAlertTab, setActiveAlertTab] = useState('low-stock');
  const [activeAdminTab, setActiveAdminTab] = useState('analytics'); // 'analytics' or 'staff'

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Load staff profiles
  const loadStaffProfiles = async () => {
    try {
      setStaffLoading(true);
      const data = await getStaffUsers();
      setStaffUsers(data);
    } catch {
      toast.error("Failed to load staff profiles.");
    } finally {
      setStaffLoading(false);
    }
  };

  useEffect(() => {
    loadStaffProfiles();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1. Create Staff User Account
  const onRegisterStaff = async (data) => {
    try {
      setCreatingStaff(true);
      await createStaffAccount(data.email, data.password, data.name);
      toast.success(`Staff account for ${data.name} created successfully!`);
      reset();
      loadStaffProfiles(); // Refresh the list
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to create staff account.");
    } finally {
      setCreatingStaff(false);
    }
  };

  // 2. Toggle Active Status of Staff Member
  const handleToggleStatus = async (uid, currentStatus, name) => {
    try {
      const nextStatus = await toggleStaffStatus(uid, currentStatus);
      toast.success(`${name}'s account is now ${nextStatus ? 'Active' : 'Disabled'}.`);
      loadStaffProfiles(); // Refresh the list
    } catch {
      toast.error("Failed to toggle account status.");
    }
  };

  // 3. Remove/Delete Staff Member
  const handleDeleteStaff = async (uid, name) => {
    if (!window.confirm(`Are you absolutely sure you want to remove ${name}'s account? They will lose access immediately.`)) {
      return;
    }
    try {
      await deleteStaffAccount(uid);
      toast.success(`${name}'s account has been successfully removed.`);
      loadStaffProfiles(); // Refresh the list
    } catch {
      toast.error("Failed to remove staff account.");
    }
  };

  // Calculate general revenue & total counts
  const totals = useMemo(() => {
    const totalTransactions = invoices.length;
    const totalRevenue = invoices.reduce((acc, curr) => acc + curr.total, 0);
    const averageOrder = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
    return { totalTransactions, totalRevenue, averageOrder };
  }, [invoices]);

  // Generate Chart Data (Last 7 Days)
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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            Administrator Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Real-time billing statistics, sales charts, inventory warning feeds, and Staff CRM.
          </p>
        </div>
        
        {/* Toggle between Analytics and User Management */}
        <div className="flex bg-slate-100 dark:bg-dark-bg p-1 rounded-xl shrink-0 border border-slate-200 dark:border-dark-border/40">
          <button 
            onClick={() => setActiveAdminTab('analytics')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeAdminTab === 'analytics' 
                ? 'bg-white dark:bg-dark-card text-primary-600 dark:text-primary-400 shadow-md shadow-slate-900/5' 
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Store Analytics
          </button>
          <button 
            onClick={() => setActiveAdminTab('staff')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeAdminTab === 'staff' 
                ? 'bg-white dark:bg-dark-card text-primary-600 dark:text-primary-400 shadow-md shadow-slate-900/5' 
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Staff CRM ({staffUsers.length})
          </button>
        </div>
      </div>

      {isPageLoading ? (
        <div className="p-16 text-center card flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Loading metric channels...</p>
        </div>
      ) : (
        <>
          {/* Critical Warnings Banner */}
          {criticalCount > 0 && (
            <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-4 rounded-xl flex items-center gap-3.5">
              <div className="p-2 bg-red-100 dark:bg-red-500/20 text-red-650 dark:text-red-400 rounded-lg">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-red-800 dark:text-red-400 uppercase tracking-wider">Critical Expiry Warning</h4>
                <p className="text-xs text-red-600 dark:text-red-300 mt-0.5 font-medium">
                  There are <strong className="font-extrabold">{criticalCount} expired medicine batches</strong> active in your inventory.
                </p>
              </div>
              <Link 
                to="/medicines" 
                className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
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

          {activeAdminTab === 'analytics' ? (
            /* ANALYTICS TAB CONTENT */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Sales Analytics Chart (Recharts) */}
              <div className="card p-6 lg:col-span-2 min-h-[400px] flex flex-col justify-between">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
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

              {/* Warnings & Alerts Feed panel */}
              <div className="card p-6 min-h-[400px] flex flex-col">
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

                <div className="flex-1 overflow-y-auto mt-4 space-y-3 no-scrollbar max-h-[300px]">
                  {activeAlertTab === 'low-stock' && (
                    lowStockList.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                        <Clock className="w-10 h-10 stroke-[1.2] text-emerald-500 mb-2" />
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">Stock levels are healthy</p>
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
                            <p className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5">Batch: {med.batchNo || 'N/A'}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                              {med.quantity} left
                            </span>
                          </div>
                        </div>
                      ))
                    )
                  )}

                  {activeAlertTab === 'expiry' && (
                    (expiredList.length === 0 && expiringSoonList.length === 0) ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                        <Clock className="w-10 h-10 stroke-[1.2] text-emerald-500 mb-2" />
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-350">No Expiry Warnings</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {expiredList.map(med => (
                          <div 
                            key={med.id} 
                            className="flex items-center gap-3 p-2.5 bg-red-50/40 dark:bg-red-950/10 border border-red-200 dark:border-red-900/30 rounded-xl animate-fade-in"
                          >
                            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                              <XOctagon className="w-4 h-4 text-red-650" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                              <p className="text-[9px] text-red-650 font-bold mt-0.5 uppercase">EXPIRED</p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-[10px] text-slate-450 dark:text-slate-400 font-mono font-medium">{med.expiryDate}</span>
                            </div>
                          </div>
                        ))}

                        {expiringSoonList.map(med => (
                          <div 
                            key={med.id} 
                            className="flex items-center gap-3 p-2.5 bg-amber-50/40 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/30 rounded-xl animate-fade-in"
                          >
                            <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                              <Clock className="w-4 h-4 text-amber-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{med.name}</h4>
                              <p className="text-[9px] text-amber-600 font-bold mt-0.5 uppercase">EXPIRING SOON</p>
                            </div>
                            <div className="text-right shrink-0">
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
          ) : (
            /* STAFF CRM TAB CONTENT */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              {/* Left Column: Create Staff Form */}
              <div className="card p-6 h-fit">
                <h3 className="text-base font-bold text-slate-850 dark:text-white flex items-center gap-2 mb-4">
                  <Plus className="w-5 h-5 text-primary-500" />
                  Create Staff Account
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Add secure credentials to register a new Staff associate in the pharmacy store terminal.
                </p>

                <form className="space-y-4" onSubmit={handleSubmit(onRegisterStaff)}>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text"
                        {...register("name", { required: "Full name is required" })}
                        placeholder="e.g. Alice Smith"
                        className="input-field pl-10 text-xs py-2.5"
                      />
                    </div>
                    {errors.name && <p className="mt-1 text-[10px] text-red-500 font-bold">{errors.name.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="email"
                        {...register("email", { 
                          required: "Email is required",
                          pattern: {
                            value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                            message: "Invalid email layout"
                          }
                        })}
                        placeholder="staff@medistore.com"
                        className="input-field pl-10 text-xs py-2.5"
                      />
                    </div>
                    {errors.email && <p className="mt-1 text-[10px] text-red-500 font-bold">{errors.email.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="password"
                        {...register("password", { 
                          required: "Password is required",
                          minLength: { value: 6, message: "Min 6 characters required" }
                        })}
                        placeholder="••••••••"
                        className="input-field pl-10 text-xs py-2.5"
                      />
                    </div>
                    {errors.password && <p className="mt-1 text-[10px] text-red-500 font-bold">{errors.password.message}</p>}
                  </div>

                  <button 
                    type="submit"
                    disabled={creatingStaff}
                    className="w-full btn-primary text-xs font-bold py-3 flex items-center justify-center gap-1.5 transition-all shadow-md shadow-primary-500/10"
                  >
                    {creatingStaff ? (
                      <>
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div>
                        <span>Provisioning Account...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Register Staff Associate</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Right Column: Staff User CRM Table */}
              <div className="card p-6 lg:col-span-2">
                <h3 className="text-base font-bold text-slate-850 dark:text-white flex items-center gap-2 mb-4">
                  <Package className="w-5 h-5 text-indigo-500" />
                  Staff Members Directory
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                  Active register of all Staff users who possess POS and medicines access. Disable accounts instantly to lock down terminal access.
                </p>

                {staffLoading ? (
                  <div className="py-12 text-center flex flex-col items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-2.5"></div>
                    <p className="text-xs text-slate-450 dark:text-slate-400">Syncing profiles directory...</p>
                  </div>
                ) : staffUsers.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-100 dark:border-dark-border rounded-2xl">
                    <Clock className="w-10 h-10 mx-auto mb-2 text-slate-350 stroke-[1.2]" />
                    <p className="text-xs font-bold text-slate-650 dark:text-slate-350">No staff members found</p>
                    <p className="text-[10px] mt-0.5">Use the registry form to enlist your first Staff profile.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-dark-border/40">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-dark-bg/20 text-slate-550 dark:text-slate-400 border-b border-slate-150 dark:border-dark-border/40 font-bold uppercase tracking-wider text-[10px]">
                          <th className="p-4">Name</th>
                          <th className="p-4">Email</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-dark-border/40 font-medium">
                        {staffUsers.map((staff) => (
                          <tr key={staff.uid || staff.id} className="hover:bg-slate-50/30 dark:hover:bg-dark-border/10 transition-colors">
                            <td className="p-4">
                              <span className="font-bold text-slate-800 dark:text-slate-200">{staff.name}</span>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-400">{staff.email}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                staff.isActive !== false 
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-450' 
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-450'
                              }`}>
                                {staff.isActive !== false ? 'Active' : 'Inactive / Disabled'}
                              </span>
                            </td>
                            <td className="p-4 text-right flex justify-end gap-2.5">
                              <button
                                onClick={() => handleToggleStatus(staff.uid || staff.id, staff.isActive !== false, staff.name)}
                                className={`p-1.5 rounded-lg border transition-all ${
                                  staff.isActive !== false
                                    ? 'border-amber-200 text-amber-600 hover:bg-amber-50 dark:border-amber-900/30 dark:text-amber-500'
                                    : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/30 dark:text-emerald-500'
                                }`}
                                title={staff.isActive !== false ? "Disable staff member" : "Enable staff member"}
                              >
                                {staff.isActive !== false ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                              </button>
                              
                              <button
                                onClick={() => handleDeleteStaff(staff.uid || staff.id, staff.name)}
                                className="p-1.5 rounded-lg border border-rose-250 text-rose-600 hover:bg-rose-50 dark:border-rose-900/30 dark:text-rose-450 transition-all"
                                title="Remove staff account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
