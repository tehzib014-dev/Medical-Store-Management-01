import { useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';

export default function MedicineForm({ defaultValues, onSubmit, isLoading, onCancel }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: defaultValues || {
      name: '',
      genericName: '',
      company: '',
      category: '',
      barcode: '',
      batchNo: '',
      purchasePrice: 0,
      salePrice: 0,
      quantity: 0,
      expiryDate: '',
      supplierId: '',
      prescriptionRequired: false
    }
  });

  useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
    }
  }, [defaultValues, reset]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Info */}
        <div className="space-y-4">
          <h3 className="font-semibold text-slate-800 dark:text-white border-b border-slate-200 dark:border-dark-border pb-2">Basic Details</h3>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Medicine Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              {...register("name", { required: "Name is required" })}
              className="input-field"
              placeholder="e.g. Paracetamol 500mg"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Generic Name</label>
            <input
              type="text"
              {...register("genericName")}
              className="input-field"
              placeholder="e.g. Acetaminophen"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Company/Manufacturer</label>
            <input
              type="text"
              {...register("company")}
              className="input-field"
              placeholder="e.g. Pfizer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <select
              {...register("category")}
              className="input-field"
            >
              <option value="">Select Category</option>
              <option value="Tablet">Tablet</option>
              <option value="Capsule">Capsule</option>
              <option value="Syrup">Syrup</option>
              <option value="Injection">Injection</option>
              <option value="Cream/Ointment">Cream/Ointment</option>
              <option value="Drops">Drops</option>
              <option value="Other">Other</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2 mt-4">
            <input
              type="checkbox"
              id="prescriptionRequired"
              {...register("prescriptionRequired")}
              className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="prescriptionRequired" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Prescription Required
            </label>
          </div>
        </div>

        {/* Inventory & Pricing */}
        <div className="space-y-4">
          <h3 className="font-semibold text-slate-800 dark:text-white border-b border-slate-200 dark:border-dark-border pb-2">Inventory & Pricing</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Barcode</label>
              <input
                type="text"
                {...register("barcode")}
                className="input-field"
                placeholder="Scan or enter"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Batch No.</label>
              <input
                type="text"
                {...register("batchNo")}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Purchase Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                {...register("purchasePrice", { valueAsNumber: true })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Sale Price ($) <span className="text-red-500">*</span></label>
              <input
                type="number"
                step="0.01"
                min="0"
                {...register("salePrice", { required: "Sale price required", valueAsNumber: true })}
                className="input-field"
              />
              {errors.salePrice && <p className="mt-1 text-xs text-red-500">{errors.salePrice.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Stock Quantity <span className="text-red-500">*</span></label>
              <input
                type="number"
                min="0"
                {...register("quantity", { required: "Quantity required", valueAsNumber: true })}
                className="input-field"
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-500">{errors.quantity.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Expiry Date <span className="text-red-500">*</span></label>
              <input
                type="date"
                {...register("expiryDate", { required: "Expiry date required" })}
                className="input-field"
              />
              {errors.expiryDate && <p className="mt-1 text-xs text-red-500">{errors.expiryDate.message}</p>}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Supplier ID</label>
            <input
              type="text"
              {...register("supplierId")}
              className="input-field"
              placeholder="Supplier identifier"
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-6 border-t border-slate-200 dark:border-dark-border">
        <button 
          type="button" 
          onClick={onCancel}
          className="px-4 py-2 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-dark-border transition-colors"
          disabled={isLoading}
        >
          Cancel
        </button>
        <button 
          type="submit" 
          className="btn-primary min-w-[120px]"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : 'Save Medicine'}
        </button>
      </div>
    </form>
  );
}
