import { useState, useMemo } from 'react';
import useSuppliers from '../hooks/useSuppliers';
import useMedicines from '../hooks/useMedicines';
import usePurchases from '../hooks/usePurchases';
import { logPurchaseEntry } from '../services/purchases';
import { useAuth } from '../context/AuthContext';
import MedicineModal from '../features/inventory/MedicineModal';
import { Search, ShoppingBag, Plus, Minus, Trash2, Calendar, FileText, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Purchases() {
  const { suppliers } = useSuppliers();
  const { medicines } = useMedicines();
  const { purchases, loading: historyLoading } = usePurchases();
  const { currentUser } = useAuth();

  // Selected supplier state
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  
  // Search medicines
  const [medSearchQuery, setMedSearchQuery] = useState('');
  
  // Entry Cart
  const [entryCart, setEntryCart] = useState([]);
  
  // Action Loading / Errors
  const [submitLoading, setSubmitLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Selected Historical Purchase Invoice for modal view
  const [viewingPurchase, setViewingPurchase] = useState(null);

  // 1. Filtered Medicines for selection catalog
  const filteredCatalog = useMemo(() => {
    if (!medSearchQuery) return [];
    return medicines.filter(med => 
      med.name.toLowerCase().includes(medSearchQuery.toLowerCase()) ||
      med.genericName?.toLowerCase().includes(medSearchQuery.toLowerCase())
    ).slice(0, 5);
  }, [medicines, medSearchQuery]);

  // 2. Add to entry cart
  const addToCart = (med) => {
    setEntryCart(prev => {
      const exists = prev.find(item => item.id === med.id);
      if (exists) {
        return prev; // already added, modify quantity inline
      }
      return [...prev, {
        id: med.id,
        name: med.name,
        purchasePrice: med.purchasePrice || 0,
        quantity: 10 // default addition count
      }];
    });
    setMedSearchQuery('');
  };

  // 3. Edit cart parameters
  const updateCartItem = (id, key, val) => {
    setEntryCart(prev => prev.map(item => 
      item.id === id ? { ...item, [key]: val } : item
    ));
  };

  const removeFromCart = (id) => {
    setEntryCart(prev => prev.filter(item => item.id !== id));
  };

  // 4. Cart Totals
  const totalAmount = useMemo(() => {
    return entryCart.reduce((acc, curr) => acc + (curr.purchasePrice * curr.quantity), 0);
  }, [entryCart]);

  // 5. Submit Entry
  const handleSavePurchase = async (e) => {
    e.preventDefault();
    if (!selectedSupplierId) {
      alert("Please select a valid supplier.");
      return;
    }
    if (entryCart.length === 0) {
      alert("Please add at least one medicine to the purchase entry.");
      return;
    }

    setSubmitLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const supplier = suppliers.find(s => s.id === selectedSupplierId);
      const supplierName = supplier ? supplier.name : 'Unknown Supplier';
      const creator = currentUser?.email || 'admin@medistore.com';

      await logPurchaseEntry(selectedSupplierId, supplierName, entryCart, totalAmount, creator);
      
      setSuccessMsg("Purchase entry recorded! Medicine stock updated successfully.");
      setEntryCart([]);
      setSelectedSupplierId('');
    } catch (err) {
      setErrorMsg(err.message || "Failed to log purchase.");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Banner */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
          Procurement & Purchases
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Log purchases, restock your pharmaceutical inventory, and track billing assets transactions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Record Purchase */}
        <div className="lg:col-span-7 card p-6 space-y-5">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-dark-border pb-3">
            <ShoppingBag className="w-5 h-5 text-primary-500" />
            Record Restock Entry
          </h2>

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-450 text-xs font-semibold rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-medium rounded-lg">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSavePurchase} className="space-y-4">
            {/* Supplier Selector */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Select Distributor / Supplier *</label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                required
                className="input-field"
              >
                <option value="">-- Choose Supplier --</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name} {s.contactPerson ? `(${s.contactPerson})` : ''}</option>
                ))}
              </select>
            </div>

            {/* Medicine autocomplete search */}
            <div className="space-y-1 relative">
              <label className="text-xs font-semibold text-slate-500">Search Restocking Medicines *</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Type name to append medicine to list..."
                  value={medSearchQuery}
                  onChange={(e) => setMedSearchQuery(e.target.value)}
                  className="input-field pl-9"
                />
              </div>

              {/* Autocomplete suggestion drop */}
              {medSearchQuery && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-xl shadow-xl z-20 overflow-hidden divide-y divide-slate-100 dark:divide-dark-border text-xs">
                  {filteredCatalog.length === 0 ? (
                    <div className="p-3 text-center text-slate-400">No medicines found.</div>
                  ) : (
                    filteredCatalog.map(med => (
                      <div
                        key={med.id}
                        onClick={() => addToCart(med)}
                        className="p-3 hover:bg-slate-50 dark:hover:bg-dark-bg/60 cursor-pointer flex justify-between items-center"
                      >
                        <div>
                          <div className="font-bold text-slate-800 dark:text-slate-200">{med.name}</div>
                          <div className="text-[10px] text-slate-400">{med.genericName || 'No generic'}</div>
                        </div>
                        <div className="text-[10px] font-semibold text-slate-500 bg-slate-100 dark:bg-dark-border px-2 py-0.5 rounded">
                          Current Stock: {med.quantity}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Cart listing */}
            <div className="space-y-3.5 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Medicines Procurement Cart</h3>
              
              {entryCart.length === 0 ? (
                <div className="p-6 border border-dashed border-slate-200 dark:border-dark-border rounded-xl text-center text-xs text-slate-400">
                  Select medicines from search above to begin your restock invoice.
                </div>
              ) : (
                <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 no-scrollbar">
                  {entryCart.map(item => (
                    <div 
                      key={item.id}
                      className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border/40 rounded-xl text-xs"
                    >
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{item.name}</span>
                      </div>
                      
                      {/* Quantity input */}
                      <div className="w-20 shrink-0">
                        <label className="text-[9px] text-slate-400 block font-medium">Add Count</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateCartItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                          className="w-full input-field py-1 px-2 font-mono"
                        />
                      </div>

                      {/* Cost price input */}
                      <div className="w-24 shrink-0">
                        <label className="text-[9px] text-slate-400 block font-medium">Unit Cost ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.purchasePrice}
                          onChange={(e) => updateCartItem(item.id, 'purchasePrice', parseFloat(e.target.value) || 0)}
                          className="w-full input-field py-1 px-2 font-mono text-right"
                        />
                      </div>

                      {/* Total */}
                      <div className="w-20 text-right font-bold text-slate-700 dark:text-slate-350 shrink-0">
                        ${Number(item.purchasePrice * item.quantity).toFixed(2)}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-md shrink-0 hover:bg-slate-100 dark:hover:bg-dark-border"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Total summary & action */}
            {entryCart.length > 0 && (
              <div className="border-t border-slate-200 dark:border-dark-border pt-4 mt-6 flex justify-between items-center">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Restock Cost Total</div>
                  <div className="text-2xl font-black text-slate-800 dark:text-white">${Number(totalAmount).toFixed(2)}</div>
                </div>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="btn-primary py-3 px-6 text-sm font-bold shadow-lg shadow-primary-500/10 disabled:opacity-50"
                >
                  {submitLoading ? "Saving Procurement..." : "Confirm & Save Restock"}
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Right Pane: Audits & Purchase History Logs */}
        <div className="lg:col-span-5 card p-6 flex flex-col min-h-[450px]">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-dark-border pb-3 shrink-0">
            <Calendar className="w-5 h-5 text-indigo-500" />
            Procurement Logs
          </h2>

          {historyLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-3"></div>
              <p className="text-xs">Loading ledger history...</p>
            </div>
          ) : purchases.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <FileText className="w-12 h-12 stroke-[1.2] text-slate-300 dark:text-slate-650 mb-2" />
              <p className="text-sm font-medium">No Procurement logs recorded.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto no-scrollbar py-3 divide-y divide-slate-100 dark:divide-dark-border/40">
              {purchases.map(log => (
                <div 
                  key={log.id} 
                  onClick={() => setViewingPurchase(log)}
                  className="py-3 flex justify-between items-start gap-4 hover:bg-slate-50 dark:hover:bg-dark-bg/20 rounded-lg p-2 transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate group-hover:text-primary-500 transition-colors">
                      {log.supplierName}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                      <span>{log.purchaseNo}</span>
                      <span>•</span>
                      <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-xs text-slate-800 dark:text-slate-200">
                      ${Number(log.totalAmount).toFixed(2)}
                    </div>
                    <div className="text-[9px] text-slate-400 mt-0.5">
                      {log.medicines.reduce((acc, curr) => acc + curr.quantity, 0)} items
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Viewing Purchase Invoice details Modal */}
      <MedicineModal
        isOpen={viewingPurchase !== null}
        onClose={() => setViewingPurchase(null)}
        title="Procurement Details"
      >
        {viewingPurchase && (
          <div className="space-y-4 text-xs">
            {/* Header info */}
            <div className="bg-slate-50 dark:bg-dark-bg p-3.5 rounded-xl space-y-1.5 border border-slate-100 dark:border-dark-border/40 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Restock Ref:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{viewingPurchase.purchaseNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Distributor:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{viewingPurchase.supplierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Processed At:</span>
                <span>{new Date(viewingPurchase.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">By Admin:</span>
                <span className="truncate max-w-[150px]">{viewingPurchase.createdBy}</span>
              </div>
            </div>

            {/* Medicines List */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Itemized restock details</h4>
              <div className="border border-slate-100 dark:border-dark-border/40 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-dark-border">
                {viewingPurchase.medicines.map((item, idx) => (
                  <div key={idx} className="p-2.5 flex justify-between bg-white dark:bg-dark-card font-medium">
                    <div>
                      <span className="font-bold text-slate-850 dark:text-slate-200 block">{item.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">Cost: ${Number(item.purchasePrice).toFixed(2)}</span>
                    </div>
                    <div className="text-right font-mono">
                      <div>+{item.quantity} units</div>
                      <div className="font-bold text-slate-800 dark:text-slate-250">${Number(item.total).toFixed(2)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total cost */}
            <div className="flex justify-between items-center border-t border-slate-200 dark:border-dark-border pt-4 mt-4">
              <span className="text-xs font-bold text-slate-400 uppercase">Grand Cost Total:</span>
              <span className="text-xl font-black text-primary-600 dark:text-primary-400">${Number(viewingPurchase.totalAmount).toFixed(2)}</span>
            </div>
            
            {/* Action close */}
            <button
              onClick={() => setViewingPurchase(null)}
              className="w-full btn-primary py-2.5 text-xs font-bold mt-4"
            >
              Close Audits
            </button>
          </div>
        )}
      </MedicineModal>
    </div>
  );
}
