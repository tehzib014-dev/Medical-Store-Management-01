import { useState, useMemo } from 'react';
import useMedicines from '../hooks/useMedicines';
import MedicineTable from '../features/inventory/MedicineTable';
import MedicineModal from '../features/inventory/MedicineModal';
import MedicineForm from '../features/inventory/MedicineForm';
import { useSystemSettings } from '../context/SettingsContext';
import { Plus, Search, Filter, AlertTriangle, ShieldCheck, Clock, Archive } from 'lucide-react';

export default function Medicines() {
  const { medicines, loading, error, addMedicine, editMedicine, removeMedicine } = useMedicines();
  const { settings } = useSystemSettings();
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  // Filters & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all, low, expired, expiring-soon

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Helper functions for stock/expiry detection
  const isExpired = (dateString) => {
    if (!dateString) return false;
    return new Date(dateString) < new Date();
  };

  const isExpiringSoon = (dateString) => {
    if (!dateString) return false;
    const expiry = new Date(dateString);
    const warningDate = new Date();
    warningDate.setMonth(warningDate.getMonth() + (settings?.expiryWarningMonths || 3));
    return expiry > new Date() && expiry <= warningDate;
  };

  // Filtered and searched medicines list
  const filteredMedicines = useMemo(() => {
    return medicines.filter((med) => {
      // 1. Search Query Match
      const matchesSearch = 
        med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        med.genericName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        med.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        med.barcode?.includes(searchQuery);

      // 2. Category Match
      const matchesCategory = categoryFilter === '' || med.category === categoryFilter;

      // 3. Stock Status Match
      let matchesStock = true;
      if (stockFilter === 'low') {
        matchesStock = med.quantity <= (settings?.lowStockThreshold || 10);
      } else if (stockFilter === 'expired') {
        matchesStock = isExpired(med.expiryDate);
      } else if (stockFilter === 'expiring-soon') {
        matchesStock = isExpiringSoon(med.expiryDate);
      }

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [medicines, searchQuery, categoryFilter, stockFilter, settings?.lowStockThreshold, settings?.expiryWarningMonths]);

  // Pagination logic
  const paginatedMedicines = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredMedicines.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredMedicines, currentPage]);

  const totalPages = Math.ceil(filteredMedicines.length / itemsPerPage);

  // Statistics derived from active inventory
  const stats = useMemo(() => {
    let totalItems = medicines.length;
    let lowStock = 0;
    let expired = 0;
    let expiringSoon = 0;

    medicines.forEach(med => {
      if (med.quantity <= (settings?.lowStockThreshold || 10)) lowStock++;
      if (isExpired(med.expiryDate)) expired++;
      else if (isExpiringSoon(med.expiryDate)) expiringSoon++;
    });

    return { totalItems, lowStock, expired, expiringSoon };
  }, [medicines, settings?.lowStockThreshold]);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingMedicine(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (medicine) => {
    setEditingMedicine(medicine);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMedicine(null);
  };

  const handleFormSubmit = async (data) => {
    setFormLoading(true);
    try {
      if (editingMedicine) {
        await editMedicine(editingMedicine.id, data);
      } else {
        await addMedicine(data);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Error saving medicine:", err);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteMedicine = async (id) => {
    if (window.confirm("Are you sure you want to delete this medicine from the inventory?")) {
      try {
        await removeMedicine(id);
      } catch (err) {
        console.error("Error deleting medicine:", err);
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
            Medicine Inventory
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your medical products, track stock thresholds, and monitor expiry status.
          </p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="btn-primary flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>Add Medicine</span>
        </button>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">Total Products</div>
            <div className="text-xl font-bold text-slate-800 dark:text-white">{stats.totalItems}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">Low Stock Items</div>
            <div className="text-xl font-bold text-slate-800 dark:text-white">{stats.lowStock}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">Expired Items</div>
            <div className="text-xl font-bold text-slate-800 dark:text-white">{stats.expired}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">Expiring Soon</div>
            <div className="text-xl font-bold text-slate-800 dark:text-white">{stats.expiringSoon}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card p-4 flex flex-col md:flex-row md:items-center gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by medicine or generic name..." 
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="input-field pl-10"
          />
        </div>

        {/* Filter Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
              className="input-field py-2 text-sm max-w-[150px]"
            >
              <option value="">All Categories</option>
              <option value="Tablet">Tablet</option>
              <option value="Capsule">Capsule</option>
              <option value="Syrup">Syrup</option>
              <option value="Injection">Injection</option>
              <option value="Cream/Ointment">Cream/Ointment</option>
              <option value="Drops">Drops</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Stock Filter */}
          <select
            value={stockFilter}
            onChange={(e) => { setStockFilter(e.target.value); setCurrentPage(1); }}
            className="input-field py-2 text-sm max-w-[150px]"
          >
            <option value="all">All Statuses</option>
            <option value="low">Low Stock (≤10)</option>
            <option value="expired">Expired</option>
            <option value="expiring-soon">Expiring Soon (3 mo)</option>
          </select>
        </div>
      </div>

      {/* Main Table Content */}
      {loading ? (
        <div className="p-12 text-center card flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Synchronizing real-time inventory...</p>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl">
          <p>Failed to sync inventory: {error}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <MedicineTable 
            medicines={paginatedMedicines} 
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteMedicine}
          />
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-2 py-4 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl">
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 border border-slate-200 dark:border-dark-border rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="px-3 py-1.5 border border-slate-200 dark:border-dark-border rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal for Add / Edit */}
      <MedicineModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingMedicine ? "Edit Medicine Details" : "Add New Medicine to Inventory"}
      >
        <MedicineForm 
          defaultValues={editingMedicine}
          onSubmit={handleFormSubmit}
          isLoading={formLoading}
          onCancel={handleCloseModal}
        />
      </MedicineModal>
    </div>
  );
}
