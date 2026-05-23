import { useState, useMemo } from 'react';
import useSalesData from '../hooks/useSalesData';
import ReceiptModal from '../features/billing/ReceiptModal';
import { 
  Search, Calendar, Receipt, DollarSign, Tag, TrendingUp, 
  Printer, ArrowUpRight, X, ChevronLeft, ChevronRight, Eye
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export default function Sales() {
  const { invoices, loading } = useSalesData();
  
  // Filtering & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all'); // all, today, yesterday, week, month
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Selected Invoice for Receipt Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // 1. Normalize invoices to ensure compatibility between Firebase schema and in-memory mock schema
  const normalizedInvoices = useMemo(() => {
    return invoices.map(inv => {
      const createdDate = inv.createdAt instanceof Date ? inv.createdAt : new Date(inv.createdAt);
      return {
        id: inv.id,
        invoiceNo: inv.invoiceNo || inv.invoiceNumber || inv.id,
        medicines: inv.medicines || inv.items?.map(item => ({
          medicineId: item.id || '',
          name: item.name,
          salePrice: item.price,
          quantity: item.quantity,
          total: item.totalPrice || (item.price * item.quantity)
        })) || [],
        subtotal: inv.subtotal || inv.items?.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0) || 0,
        tax: inv.tax || 0,
        discount: inv.discount || 0,
        total: inv.total || 0,
        createdBy: inv.createdBy || 'System',
        createdAt: createdDate
      };
    });
  }, [invoices]);

  // Helper date matching function
  const matchDateRange = (invoiceDate, range) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (range === 'today') {
      return invoiceDate >= startOfToday;
    }
    if (range === 'yesterday') {
      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);
      return invoiceDate >= startOfYesterday && invoiceDate < startOfToday;
    }
    if (range === 'week') {
      const sevenDaysAgo = new Date(startOfToday);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      return invoiceDate >= sevenDaysAgo;
    }
    if (range === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return invoiceDate >= startOfMonth;
    }
    return true; // 'all'
  };

  // 2. Filtered and searched invoices list
  const filteredInvoices = useMemo(() => {
    return normalizedInvoices.filter(inv => {
      // Date filter match
      const matchesDate = matchDateRange(inv.createdAt, dateFilter);

      // Search match
      let matchesSearch = true;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const invoiceNoMatch = inv.invoiceNo.toLowerCase().includes(query);
        const cashierMatch = inv.createdBy.toLowerCase().includes(query);
        const medicineMatch = inv.medicines.some(m => m.name.toLowerCase().includes(query));
        matchesSearch = invoiceNoMatch || cashierMatch || medicineMatch;
      }

      return matchesDate && matchesSearch;
    });
  }, [normalizedInvoices, dateFilter, searchQuery]);

  // 3. Compute KPI Statistics from filtered set
  const stats = useMemo(() => {
    const totalTransactions = filteredInvoices.length;
    const totalRevenue = filteredInvoices.reduce((acc, curr) => acc + curr.total, 0);
    const totalDiscounts = filteredInvoices.reduce((acc, curr) => acc + curr.discount, 0);
    const avgOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
    
    return {
      totalRevenue,
      totalTransactions,
      totalDiscounts,
      avgOrderValue
    };
  }, [filteredInvoices]);

  // 4. Formatting Chart Data for Recharts Sales Volume
  const chartData = useMemo(() => {
    // Sort chronological ascending
    const sorted = [...filteredInvoices].sort((a, b) => a.createdAt - b.createdAt);
    
    const groups = {};
    sorted.forEach(inv => {
      const dateStr = inv.createdAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      groups[dateStr] = (groups[dateStr] || 0) + inv.total;
    });

    const data = Object.keys(groups).map(date => ({
      date,
      Revenue: Number(groups[date].toFixed(2))
    }));

    if (data.length === 0) {
      return [{ date: 'No Transactions', Revenue: 0 }];
    }
    return data;
  }, [filteredInvoices]);

  // 5. Pagination Logic
  const paginatedInvoices = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredInvoices.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredInvoices, currentPage]);

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);

  const handleOpenReceipt = (invoice) => {
    setSelectedInvoice(invoice);
    setIsReceiptOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDateFilter('all');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            Sales Ledger & Analytics
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Analyze business revenue, monitor transactions, audit checkouts, and reprint sales receipts.
          </p>
        </div>
        
        {(searchQuery || dateFilter !== 'all') && (
          <button 
            onClick={handleResetFilters}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-dark-border dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-colors self-start sm:self-auto"
          >
            <X className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Total Sales</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
              ${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Transactions</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
              {stats.totalTransactions}
            </div>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Average Sale</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
              ${stats.avgOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Discounts Given</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
              ${stats.totalDiscounts.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Trend Chart */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            Revenue Trend Chart
          </h2>
          <span className="text-xs text-slate-400 font-medium">Aggregated over selected filter range</span>
        </div>
        
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(val) => `$${val}`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  fontSize: '12px',
                  color: '#1e293b'
                }}
                formatter={(value) => [`$${value}`, 'Revenue']}
              />
              <Area 
                type="monotone" 
                dataKey="Revenue" 
                stroke="#0f766e" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorRevenue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-lg">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by invoice number, cashier, or medicine sold..." 
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="input-field pl-10"
          />
        </div>

        {/* Date Filters Segmented Control */}
        <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-dark-bg p-1 rounded-xl shrink-0 self-start lg:self-auto">
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: 'Last 7 Days' },
            { id: 'month', label: 'This Month' }
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => { setDateFilter(opt.id); setCurrentPage(1); }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                dateFilter === opt.id
                  ? 'bg-white dark:bg-dark-card text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices List Table */}
      {loading ? (
        <div className="p-12 text-center card flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Loading sales records...</p>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="p-16 text-center card flex flex-col items-center justify-center">
          <Receipt className="w-16 h-16 stroke-[1.2] text-slate-300 dark:text-slate-600 mb-4" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">No Transactions Found</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            We couldn't find any sales invoices matching your criteria. Try adjusting your query or date range filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-dark-bg/50 border-b border-slate-200 dark:border-dark-border text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Invoice Number</th>
                  <th className="px-6 py-4">Date & Time</th>
                  <th className="px-6 py-4">Cashier</th>
                  <th className="px-6 py-4">Medicines Sold</th>
                  <th className="px-6 py-4 text-right">Discount</th>
                  <th className="px-6 py-4 text-right">Total Price</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-border text-sm text-slate-600 dark:text-slate-300">
                {paginatedInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/55 dark:hover:bg-dark-bg/25 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-800 dark:text-white text-xs truncate max-w-[120px]">
                      {inv.invoiceNo}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs">
                      {inv.createdAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                      <span className="text-slate-400 dark:text-slate-500 ml-1">
                        {inv.createdAt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs truncate max-w-[140px]">
                      {inv.createdBy}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <div className="flex flex-wrap gap-1 max-w-[320px]">
                        {inv.medicines.slice(0, 2).map((item, idx) => (
                          <span 
                            key={idx} 
                            className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-dark-border text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent"
                          >
                            {item.name} <span className="text-slate-400 ml-1 font-semibold">x{item.quantity}</span>
                          </span>
                        ))}
                        {inv.medicines.length > 2 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-950/20 text-primary-700 dark:text-primary-400 font-semibold border border-primary-100 dark:border-transparent">
                            +{inv.medicines.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap text-xs font-semibold text-rose-500">
                      {inv.discount > 0 ? `-$${inv.discount.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap font-bold text-slate-800 dark:text-white">
                      ${inv.total.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenReceipt(inv)}
                          className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-border transition-colors"
                          title="View Receipt Summary"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenReceipt(inv)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-border transition-colors"
                          title="Reprint Receipt"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-6 py-4 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Showing Page <span className="font-semibold text-slate-800 dark:text-white">{currentPage}</span> of <span className="font-semibold text-slate-800 dark:text-white">{totalPages}</span>
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="p-2 border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors flex items-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-2 border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors flex items-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Invoice Printable Receipt Modal */}
      <ReceiptModal 
        isOpen={isReceiptOpen}
        onClose={() => { setIsReceiptOpen(false); setSelectedInvoice(null); }}
        invoice={selectedInvoice}
      />
    </div>
  );
}
