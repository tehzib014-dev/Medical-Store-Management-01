import { useState, useMemo } from 'react';
import useSalesData from '../hooks/useSalesData';
import useMedicines from '../hooks/useMedicines';
import { exportToCSV } from '../utils/csvExport';
import ReceiptModal from '../features/billing/ReceiptModal';
import { 
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { 
  useReactTable, getCoreRowModel, getPaginationRowModel, 
  getSortedRowModel, getFilteredRowModel, flexRender 
} from '@tanstack/react-table';
import { Calendar, Download, TrendingUp, DollarSign, ShoppingBag, Users, ChevronLeft, ChevronRight, Eye, Search } from 'lucide-react';

export default function Reports() {
  const { invoices, loading: salesLoading } = useSalesData();
  const { medicines, loading: medsLoading } = useMedicines();
  
  // Selected Invoice for Receipt Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Date Range State
  const [rangePreset, setRangePreset] = useState('7days'); // today, 7days, 30days, custom
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Sorting/Filtering state for TanStack Table
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState('');

  // 1. Resolve Active Date Range
  const dateRange = useMemo(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    
    let start = new Date();
    start.setHours(0, 0, 0, 0);

    if (rangePreset === 'today') {
      // Start is today at 00:00:00
    } else if (rangePreset === '7days') {
      start.setDate(start.getDate() - 7);
    } else if (rangePreset === '30days') {
      start.setDate(start.getDate() - 30);
    } else if (rangePreset === 'custom' && customStart) {
      start = new Date(customStart);
      start.setHours(0, 0, 0, 0);
      if (customEnd) {
        end.setTime(new Date(customEnd).getTime());
        end.setHours(23, 59, 59, 999);
      }
    }

    return { start, end };
  }, [rangePreset, customStart, customEnd]);

  // 2. Filter Invoices by Active Date Range
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const date = new Date(inv.createdAt);
      return date >= dateRange.start && date <= dateRange.end;
    });
  }, [invoices, dateRange]);

  // 3. Analytics Aggregations (Revenue, Transactions, Averages)
  const analytics = useMemo(() => {
    const totalRevenue = filteredInvoices.reduce((acc, curr) => acc + curr.total, 0);
    const totalTransactions = filteredInvoices.length;
    const averageOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
    
    // Estimate Profit Margin (Total Sale Value - Est Purchase Value)
    // Map item cost using medicines collection
    let totalEstimatedCost = 0;
    filteredInvoices.forEach(inv => {
      inv.medicines.forEach(item => {
        const med = medicines.find(m => m.id === item.medicineId);
        const costPrice = med ? med.purchasePrice || (med.salePrice * 0.7) : (item.salePrice * 0.7); // fallback 30% margin
        totalEstimatedCost += costPrice * item.quantity;
      });
    });
    
    const profit = Math.max(0, totalRevenue - totalEstimatedCost);
    const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalTransactions,
      averageOrderValue,
      profitMargin
    };
  }, [filteredInvoices, medicines]);

  // 4. Daily Sales Chart Data
  const dailyChartData = useMemo(() => {
    const dailyMap = {};
    
    // Seed all dates in the range to display clean 0s if no transactions occurred
    const curr = new Date(dateRange.start);
    while (curr <= dateRange.end) {
      const dateKey = curr.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
      dailyMap[dateKey] = { date: dateKey, Revenue: 0, Transactions: 0 };
      curr.setDate(curr.getDate() + 1);
    }

    // Populate actual invoice data
    filteredInvoices.forEach(inv => {
      const dateKey = new Date(inv.createdAt).toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].Revenue += inv.total;
        dailyMap[dateKey].Transactions += 1;
      }
    });

    return Object.values(dailyMap).sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [filteredInvoices, dateRange]);

  // 5. Category Breakdown Pie Chart Data
  const categoryChartData = useMemo(() => {
    const catMap = {};
    filteredInvoices.forEach(inv => {
      inv.medicines.forEach(item => {
        const med = medicines.find(m => m.id === item.medicineId);
        const category = med?.category || 'Uncategorized';
        
        if (!catMap[category]) {
          catMap[category] = 0;
        }
        catMap[category] += item.total;
      });
    });

    const COLORS = ['#0ea5e9', '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];
    return Object.entries(catMap).map(([name, value], index) => ({
      name,
      value,
      color: COLORS[index % COLORS.length]
    })).sort((a, b) => b.value - a.value);
  }, [filteredInvoices, medicines]);

  // 6. Inventory Report Calculations
  const inventoryReport = useMemo(() => {
    let totalStockItems = 0;
    let totalValueRetail = 0;
    let totalValueCost = 0;
    let lowStockCount = 0;

    medicines.forEach(med => {
      totalStockItems += med.quantity;
      totalValueRetail += (med.salePrice || 0) * med.quantity;
      totalValueCost += (med.purchasePrice || 0) * med.quantity;
      if (med.quantity <= 10) {
        lowStockCount++;
      }
    });

    const totalEstimatedProfit = Math.max(0, totalValueRetail - totalValueCost);

    return {
      totalStockItems,
      totalValueRetail,
      totalValueCost,
      totalEstimatedProfit,
      lowStockCount
    };
  }, [medicines]);

  // 7. TanStack Table Definition for Sales Logs
  const columns = useMemo(() => [
    {
      accessorKey: 'invoiceNo',
      header: 'Invoice No.',
      cell: info => <span className="font-mono text-xs font-semibold">{info.getValue()}</span>
    },
    {
      accessorKey: 'createdAt',
      header: 'Date & Time',
      cell: info => <span>{new Date(info.getValue()).toLocaleString()}</span>
    },
    {
      accessorKey: 'createdBy',
      header: 'Cashier',
      cell: info => <span className="truncate max-w-[120px] block">{info.getValue()}</span>
    },
    {
      accessorKey: 'medicines',
      header: 'Items Count',
      cell: info => <span>{info.getValue().reduce((acc, curr) => acc + curr.quantity, 0)} items</span>
    },
    {
      accessorKey: 'total',
      header: 'Grand Total',
      cell: info => <span className="font-bold">${Number(info.getValue()).toFixed(2)}</span>
    },
    {
      id: 'actions',
      header: 'Receipt',
      cell: ({ row }) => (
        <button 
          onClick={() => {
            setSelectedInvoice(row.original);
            setIsReceiptOpen(true);
          }}
          className="p-1.5 text-primary-600 hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-500/10 rounded-md transition-colors inline-flex items-center gap-1 text-xs font-semibold"
        >
          <Eye className="w-3.5 h-3.5" /> View
        </button>
      )
    }
  ], []);

  const table = useReactTable({
    data: filteredInvoices,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: {
      pagination: { pageSize: 6 }
    }
  });

  // 8. CSV Exporters
  const handleExportSales = () => {
    const headers = ['Invoice No.', 'Date', 'Cashier', 'Subtotal', 'Tax', 'Discount', 'Grand Total'];
    const keys = ['invoiceNo', 'createdAt', 'createdBy', 'subtotal', 'tax', 'discount', 'total'];
    
    // Pre-format dates for clean spreadsheet viewing
    const exportData = filteredInvoices.map(inv => ({
      ...inv,
      createdAt: new Date(inv.createdAt).toLocaleString()
    }));
    
    exportToCSV(exportData, headers, keys, `sales_report_${rangePreset}.csv`);
  };

  const handleExportInventory = () => {
    const headers = ['Medicine ID', 'Name', 'Generic Name', 'Category', 'Company', 'Barcode', 'Purchase Price', 'Sale Price', 'Stock Qty', 'Expiry Date'];
    const keys = ['id', 'name', 'genericName', 'category', 'company', 'barcode', 'purchasePrice', 'salePrice', 'quantity', 'expiryDate'];
    exportToCSV(medicines, headers, keys, `inventory_valuation_report.csv`);
  };

  const isMedsOrSalesLoading = salesLoading || medsLoading;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Page Title & Date Presets */}
      <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
            Sales & Analytics Reports
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Real-time revenue monitoring, detailed sale transaction audits, and complete inventory assets valuation.
          </p>
        </div>

        {/* Date Filters Controls */}
        <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border p-2 rounded-xl">
          <Calendar className="w-4 h-4 text-slate-400 ml-2" />
          <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-dark-border">
            {[
              { label: 'Today', value: 'today' },
              { label: '7 Days', value: '7days' },
              { label: '30 Days', value: '30days' },
              { label: 'Custom', value: 'custom' }
            ].map(btn => (
              <button
                key={btn.value}
                onClick={() => setRangePreset(btn.value)}
                className={`px-3 py-1.5 text-xs font-semibold border-r last:border-r-0 border-slate-200 dark:border-dark-border transition-colors ${
                  rangePreset === btn.value
                    ? 'bg-primary-500 text-white border-primary-500'
                    : 'bg-slate-50 dark:bg-dark-bg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-border'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {rangePreset === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input 
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="input-field py-1 px-2 text-xs bg-slate-50 border-slate-200"
              />
              <span className="text-slate-400">to</span>
              <input 
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="input-field py-1 px-2 text-xs bg-slate-50 border-slate-200"
              />
            </div>
          )}
        </div>
      </div>

      {isMedsOrSalesLoading ? (
        <div className="p-16 text-center card flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Synthesizing sales ledger & current inventory metrics...</p>
        </div>
      ) : (
        <>
          {/* Analytics Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-5 flex items-center gap-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Total Revenue</p>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                  ${Number(analytics.totalRevenue).toFixed(2)}
                </h3>
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Transactions</p>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                  {analytics.totalTransactions}
                </h3>
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4">
              <div className="p-3 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Avg Order Value</p>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                  ${Number(analytics.averageOrderValue).toFixed(2)}
                </h3>
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Est. Profit Margin</p>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                  {Number(analytics.profitMargin).toFixed(1)}%
                </h3>
              </div>
            </div>
          </div>

          {/* Revenue and Category Charts region */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Revenue Trend Area Chart */}
            <div className="card p-6 lg:col-span-8 flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-800 dark:text-white">Daily Revenue Trend</h3>
              </div>
              <div className="flex-1 w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyChartData}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-dark-border" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} style={{ fontSize: '10px' }} />
                    <YAxis tickLine={false} axisLine={false} style={{ fontSize: '10px' }} />
                    <Tooltip 
                      contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                      labelStyle={{ fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="Revenue" stroke="#0ea5e9" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Breakdown Pie Chart */}
            <div className="card p-6 lg:col-span-4 flex flex-col">
              <h3 className="font-bold text-slate-800 dark:text-white mb-6">Category Breakdown</h3>
              <div className="flex-1 w-full h-[200px] relative">
                {categoryChartData.length === 0 ? (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">No category data.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              
              {/* Custom Legend */}
              <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] max-h-[80px] overflow-y-auto no-scrollbar border-t border-slate-100 dark:border-dark-border pt-4">
                {categoryChartData.map(entry => (
                  <div key={entry.name} className="flex items-center gap-1.5 truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                    <span className="text-slate-600 dark:text-slate-300 truncate">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sales History Log & Inventory Valuations grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            
            {/* Sales Table with TanStack */}
            <div className="card p-6 xl:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h3 className="font-bold text-slate-800 dark:text-white">Sales Transactions Logs</h3>
                
                <div className="flex items-center gap-2 self-stretch sm:self-auto">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Search Invoice..." 
                      value={globalFilter}
                      onChange={(e) => setGlobalFilter(e.target.value)}
                      className="input-field pl-8 py-1.5 text-xs bg-slate-50"
                    />
                  </div>
                  <button 
                    onClick={handleExportSales}
                    className="p-2 border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors text-xs font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Export</span>
                  </button>
                </div>
              </div>

              {/* TanStack Table rendering */}
              <div className="overflow-x-auto border border-slate-200 dark:border-dark-border rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    {table.getHeaderGroups().map(headerGroup => (
                      <tr key={headerGroup.id} className="bg-slate-50 dark:bg-dark-bg border-b border-slate-200 dark:border-dark-border">
                        {headerGroup.headers.map(header => (
                          <th 
                            key={header.id} 
                            onClick={header.column.getToggleSortingHandler()}
                            className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-slate-100 dark:hover:bg-dark-border select-none"
                          >
                            <div className="flex items-center gap-1">
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {{
                                asc: ' 🔼',
                                desc: ' 🔽',
                              }[header.column.getIsSorted()] ?? null}
                            </div>
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-border">
                    {table.getRowModel().rows.length === 0 ? (
                      <tr>
                        <td colSpan={columns.length} className="text-center py-6 text-slate-400 dark:text-slate-500 font-medium">
                          No transactions completed in this date range.
                        </td>
                      </tr>
                    ) : (
                      table.getRowModel().rows.map(row => (
                        <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-dark-bg/30 transition-colors">
                          {row.getVisibleCells().map(cell => (
                            <td key={cell.id} className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {table.getPageCount() > 1 && (
                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-400 text-[10px]">
                    Showing page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={!table.getCanPreviousPage()}
                      onClick={() => table.previousPage()}
                      className="p-1 border border-slate-200 dark:border-dark-border rounded hover:bg-slate-50 dark:hover:bg-dark-bg disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                    </button>
                    <button
                      disabled={!table.getCanNextPage()}
                      onClick={() => table.nextPage()}
                      className="p-1 border border-slate-200 dark:border-dark-border rounded hover:bg-slate-50 dark:hover:bg-dark-bg disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Inventory Valuation & Margins summary panel */}
            <div className="card p-6 xl:col-span-4 flex flex-col space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-800 dark:text-white">Inventory Valuation</h3>
                <button 
                  onClick={handleExportInventory}
                  className="p-1.5 border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>

              <div className="flex-1 space-y-4 pt-2">
                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-dark-bg/40 rounded-xl border border-slate-100 dark:border-dark-border">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Total Quantity Stocked</div>
                  <div className="text-base font-bold text-slate-800 dark:text-white">{inventoryReport.totalStockItems} items</div>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-dark-bg/40 rounded-xl border border-slate-100 dark:border-dark-border">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Asset Value (Retail)</div>
                  <div className="text-base font-bold text-slate-800 dark:text-white">${Number(inventoryReport.totalValueRetail).toFixed(2)}</div>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-dark-bg/40 rounded-xl border border-slate-100 dark:border-dark-border">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Asset Value (Cost)</div>
                  <div className="text-base font-bold text-slate-800 dark:text-white">${Number(inventoryReport.totalValueCost).toFixed(2)}</div>
                </div>

                <div className="flex justify-between items-center p-3 bg-primary-500/5 rounded-xl border border-primary-500/10">
                  <div className="text-[10px] text-primary-600 dark:text-primary-400 font-bold uppercase">Potential Gross Margin</div>
                  <div className="text-base font-bold text-primary-600 dark:text-primary-400">${Number(inventoryReport.totalEstimatedProfit).toFixed(2)}</div>
                </div>
              </div>
              
              <div className="text-[10px] leading-relaxed text-slate-400 dark:text-slate-500 text-center pt-2">
                Inventory valuation is computed dynamically matching current individual purchase prices relative to stock count parameters.
              </div>
            </div>
            
          </div>
        </>
      )}

      {/* Slide-over/receipt overlay */}
      <ReceiptModal 
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        invoice={selectedInvoice}
      />
    </div>
  );
}
