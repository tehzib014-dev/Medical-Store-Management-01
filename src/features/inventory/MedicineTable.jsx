import { AlertTriangle, Clock, Edit2, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useSystemSettings } from '../../context/SettingsContext';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function MedicineTable({ medicines, onEdit, onDelete }) {
  const { settings } = useSystemSettings();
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

  if (medicines.length === 0) {
    return (
      <div className="p-8 text-center bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl">
        <p className="text-slate-500 dark:text-slate-400">No medicines found matching your criteria.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 dark:bg-dark-bg border-b border-slate-200 dark:border-dark-border">
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Medicine Name</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Category</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Price</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Stock</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Expiry</th>
            <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-dark-border">
          {medicines.map((medicine) => (
            <tr key={medicine.id} className="hover:bg-slate-50 dark:hover:bg-dark-bg/50 transition-colors group">
              <td className="px-6 py-4">
                <div className="font-semibold text-slate-800 dark:text-slate-200">{medicine.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{medicine.genericName || 'No generic name'}</div>
              </td>
              <td className="px-6 py-4 hidden md:table-cell">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
                  {medicine.category || 'Uncategorized'}
                </span>
              </td>
              <td className="px-6 py-4 text-right font-medium text-slate-700 dark:text-slate-300">
                ${Number(medicine.salePrice).toFixed(2)}
              </td>
              <td className="px-6 py-4 text-right">
                <div className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium",
                  medicine.quantity <= (settings?.lowStockThreshold || 10)
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400"
                    : "text-slate-700 dark:text-slate-300"
                )}>
                  {medicine.quantity <= (settings?.lowStockThreshold || 10) && <AlertTriangle className="w-4 h-4" />}
                  {medicine.quantity}
                </div>
              </td>
              <td className="px-6 py-4 hidden sm:table-cell">
                <div className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium",
                  isExpired(medicine.expiryDate)
                    ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
                    : isExpiringSoon(medicine.expiryDate)
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                      : "text-slate-700 dark:text-slate-300"
                )}>
                  {(isExpired(medicine.expiryDate) || isExpiringSoon(medicine.expiryDate)) && <Clock className="w-4 h-4" />}
                  {medicine.expiryDate ? new Date(medicine.expiryDate).toLocaleDateString() : 'N/A'}
                </div>
              </td>
              <td className="px-6 py-4 text-center">
                <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => onEdit(medicine)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/20 rounded-md transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => onDelete(medicine.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/20 rounded-md transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
