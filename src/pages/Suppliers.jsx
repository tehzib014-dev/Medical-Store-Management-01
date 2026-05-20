import { useState, useMemo } from 'react';
import useSuppliers from '../hooks/useSuppliers';
import MedicineModal from '../features/inventory/MedicineModal';
import { useForm } from 'react-hook-form';
import { Plus, Search, Mail, Phone, MapPin, User, Edit3, Trash2 } from 'lucide-react';

export default function Suppliers() {
  const { suppliers, loading, addSupplier, editSupplier, removeSupplier } = useSuppliers();
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // react-hook-form setups
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();

  // Filtered Suppliers list
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(sup => 
      sup.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [suppliers, searchQuery]);

  const handleOpenAddModal = () => {
    setEditingSupplier(null);
    reset({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (supplier) => {
    setEditingSupplier(supplier);
    reset({
      name: supplier.name,
      contactPerson: supplier.contactPerson || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || ''
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data) => {
    setSubmitLoading(true);
    try {
      if (editingSupplier) {
        await editSupplier(editingSupplier.id, data);
      } else {
        await addSupplier(data);
      }
      setIsModalOpen(false);
      reset();
    } catch (err) {
      console.error("Error saving supplier profile:", err);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteSupplier = async (id) => {
    if (window.confirm("Are you sure you want to remove this supplier profile? Active medicines referring to this supplier will not be deleted, but reference remains.")) {
      try {
        await removeSupplier(id);
      } catch (err) {
        console.error("Error deleting supplier:", err);
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top section */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
            Suppliers Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Maintain accounts, key contact personnel, and addresses of authorized medicine distributors.
          </p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="btn-primary flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>Add Supplier</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by supplier name, contact person or email..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Grid of suppliers / Table */}
      {loading ? (
        <div className="p-12 text-center card flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
          <p className="text-slate-500 dark:text-slate-400">Loading supplier profiles...</p>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="card p-8 text-center bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl">
          <p className="text-slate-500 dark:text-slate-400">No supplier entries found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredSuppliers.map((sup) => (
            <div 
              key={sup.id} 
              className="card p-6 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              {/* Card Header */}
              <div className="space-y-1">
                <div className="flex justify-between items-start gap-4">
                  <h3 className="font-bold text-slate-800 dark:text-white text-lg group-hover:text-primary-500 transition-colors">
                    {sup.name}
                  </h3>
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleOpenEditModal(sup)}
                      className="p-1 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-md hover:bg-slate-100 dark:hover:bg-dark-border"
                      title="Edit Supplier"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteSupplier(sup.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-slate-100 dark:hover:bg-dark-border"
                      title="Delete Supplier"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {sup.contactPerson && (
                  <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    <span>{sup.contactPerson}</span>
                  </div>
                )}
              </div>

              {/* Contact parameters */}
              <div className="border-t border-slate-100 dark:border-dark-border pt-4 mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-350">
                {sup.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{sup.phone}</span>
                  </div>
                )}
                {sup.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{sup.email}</span>
                  </div>
                )}
                {sup.address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{sup.address}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Supplier creation / editing Modal */}
      <MedicineModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSupplier ? "Edit Supplier Details" : "Register New Medicine Supplier"}
      >
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500">Company / Distributor Name *</label>
            <input
              type="text"
              placeholder="e.g., Apex Pharmaceuticals Ltd."
              {...register('name', { required: "Company Name is required" })}
              className="input-field"
            />
            {errors.name && <span className="text-[10px] text-rose-500 font-medium">{errors.name.message}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Contact Person Name</label>
              <input
                type="text"
                placeholder="e.g., Dr. Robert"
                {...register('contactPerson')}
                className="input-field"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Phone Number</label>
              <input
                type="text"
                placeholder="e.g., +1 (555) 0192"
                {...register('phone')}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500">Email Address</label>
            <input
              type="email"
              placeholder="e.g., supplier@apexpharm.com"
              {...register('email')}
              className="input-field"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500">Full Business Address</label>
            <textarea
              placeholder="123 Pharma Business park, Building C"
              rows="2"
              {...register('address')}
              className="input-field py-2"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-dark-border mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 px-4 py-2 border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-350 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitLoading}
              className="flex-1 btn-primary py-2 text-sm font-semibold"
            >
              {submitLoading ? "Saving..." : editingSupplier ? "Update Supplier" : "Register Supplier"}
            </button>
          </div>
        </form>
      </MedicineModal>
    </div>
  );
}
