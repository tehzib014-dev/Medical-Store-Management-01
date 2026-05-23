import { useState, useMemo, useRef, useEffect } from 'react';
import useMedicines from '../hooks/useMedicines';
import { processCheckout } from '../services/billing';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSystemSettings } from '../context/SettingsContext';
import ReceiptModal from '../features/billing/ReceiptModal';
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Tag, AlertTriangle, Sparkles, Barcode } from 'lucide-react';

export default function Billing() {
  const { medicines, loading } = useMedicines();
  const { currentUser } = useAuth();
  const toast = useToast();
  const { settings } = useSystemSettings();
  
  // Cart state
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  
  // Modal / Completed Checkout State
  const [completedInvoice, setCompletedInvoice] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Refs
  const barcodeRef = useRef(null);

  // Auto-focus barcode scanner input
  useEffect(() => {
    if (barcodeRef.current) {
      barcodeRef.current.focus();
    }
  }, []);

  // Helper date validations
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

  // 1. Barcode scanner detection
  const handleBarcodeSubmit = (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    // Find medicine matching exact barcode
    const match = medicines.find(med => med.barcode === barcodeInput.trim());
    if (match) {
      addToCart(match);
      setBarcodeInput('');
    } else {
      toast.error(`No medicine found with barcode: ${barcodeInput}`);
      setBarcodeInput('');
    }
  };

  // 2. Add to cart workflow
  const addToCart = (medicine) => {
    if (medicine.quantity <= 0) {
      toast.warn(`"${medicine.name}" is completely out of stock!`);
      return;
    }

    if (isExpired(medicine.expiryDate)) {
      const proceed = window.confirm(`WARNING: "${medicine.name}" is EXPIRED! Are you sure you want to add this to the sale?`);
      if (!proceed) return;
    }

    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === medicine.id);
      
      if (existingItem) {
        if (existingItem.quantity + 1 > medicine.quantity) {
          toast.error(`Cannot oversell. Only ${medicine.quantity} units available in stock.`);
          return prevCart;
        }
        return prevCart.map(item => 
          item.id === medicine.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      
      toast.success(`"${medicine.name}" added to cart.`);
      return [...prevCart, { ...medicine, quantity: 1 }];
    });
  };

  // 3. Cart quantity controls
  const updateQuantity = (itemId, newQty, stockQty) => {
    if (newQty <= 0) {
      removeFromCart(itemId);
      return;
    }

    if (newQty > stockQty) {
      toast.error(`Cannot oversell. Only ${stockQty} units available in stock.`);
      return;
    }

    setCart(prevCart => 
      prevCart.map(item => 
        item.id === itemId ? { ...item, quantity: newQty } : item
      )
    );
  };

  const removeFromCart = (itemId) => {
    const item = cart.find(i => i.id === itemId);
    setCart(prevCart => prevCart.filter(item => item.id !== itemId));
    if (item) {
      toast.info(`"${item.name}" removed from cart.`);
    }
  };

  // 4. Cart calculations
  const totals = useMemo(() => {
    const subtotal = cart.reduce((acc, curr) => acc + (curr.salePrice * curr.quantity), 0);
    const taxRate = (settings?.taxRate || 5) / 100;
    const tax = subtotal * taxRate;
    const total = Math.max(0, subtotal + tax - discount);
    
    return { subtotal, tax, discount, total };
  }, [cart, discount, settings?.taxRate]);

  // 5. Filter medicines catalog on search input
  const filteredCatalog = useMemo(() => {
    if (!searchQuery) return [];
    return medicines.filter(med => 
      med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.genericName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.barcode?.includes(searchQuery)
    ).slice(0, 5); // Limit output for super fast autocomplete list
  }, [medicines, searchQuery]);

  // 6. Complete checkout workflow
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.warn("Your cart is empty.");
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError('');

    try {
      const email = currentUser?.email || 'sales@medistore.com';
      const invoice = await processCheckout(cart, totals, email);
      
      setCompletedInvoice(invoice);
      setIsReceiptOpen(true);
      setCart([]); // Clear cart
      setDiscount(0); // Reset discount
      toast.success("POS Checkout successful! Receipt generated.");
    } catch (err) {
      setCheckoutError(err.message || "An error occurred during checkout.");
      toast.error(err.message || "Checkout transaction aborted.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Title & Barcode shortcut */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            POS Billing Terminal
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Fast pharmacy checkouts, barcode scanning, stock checks, and instant receipt generation.
          </p>
        </div>

        {/* Barcode scanner shortcut */}
        <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              ref={barcodeRef}
              type="text" 
              placeholder="Scan Barcode (Enter)..." 
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="input-field pl-9 pr-4 py-2 text-xs w-48 font-mono bg-white dark:bg-dark-card border-slate-200 focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <button type="submit" className="hidden">Scan</button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Medicine Search & Fast Catalog Catalog */}
        <div className="lg:col-span-7 space-y-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary-500" />
              Fast Search Catalog
            </h2>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search by name, generic name or barcode..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-10 py-3 text-sm"
              />
            </div>

            {/* Quick autocomplete results */}
            <div className="space-y-2.5">
              {searchQuery && filteredCatalog.length === 0 && (
                <div className="text-center py-4 text-sm text-slate-500">No matching medicines found.</div>
              )}
              {filteredCatalog.map((med) => {
                const expired = isExpired(med.expiryDate);
                const expiringSoon = isExpiringSoon(med.expiryDate);
                const outOfStock = med.quantity === 0;

                return (
                  <div 
                    key={med.id} 
                    onClick={() => !outOfStock && addToCart(med)}
                    className={`flex items-center justify-between p-3 border rounded-xl transition-all cursor-pointer select-none ${
                      outOfStock 
                        ? 'bg-slate-50 dark:bg-dark-bg/20 border-slate-100 dark:border-dark-border opacity-55 cursor-not-allowed'
                        : expired
                          ? 'bg-red-50/40 dark:bg-red-950/10 border-red-200 dark:border-red-900/30 hover:border-red-400'
                          : 'bg-white dark:bg-dark-card border-slate-200 dark:border-dark-border hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-sm'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{med.name}</span>
                        {expired && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 shrink-0">
                            <AlertTriangle className="w-2.5 h-2.5" /> EXPIRED
                          </span>
                        )}
                        {expiringSoon && !expired && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 shrink-0">
                            Expiring Soon
                          </span>
                        )}
                        {outOfStock && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                            OUT OF STOCK
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="truncate">{med.genericName || 'No generic'}</span>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <span>Barcode: {med.barcode || 'N/A'}</span>
                      </div>
                    </div>
                    
                    <div className="text-right pl-4">
                      <div className="font-bold text-slate-800 dark:text-slate-200">${Number(med.salePrice).toFixed(2)}</div>
                      <div className={`text-xs ${med.quantity <= 10 ? 'text-rose-500 font-semibold' : 'text-slate-400 dark:text-slate-500'}`}>
                        Stock: {med.quantity}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          {/* Quick instructions container */}
          <div className="card p-5 bg-gradient-to-r from-primary-500/5 to-indigo-500/5 border border-primary-100 dark:border-primary-950/20 rounded-xl space-y-2">
            <h3 className="text-xs font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wider">POS Quick Shortcuts</h3>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
              <li>Keep the cursor on the top-right barcode scanner box to scan inventory instantly.</li>
              <li>Expired medicines will warn the associate before adding, ensuring compliance.</li>
              <li>Stocks are atomic: checking out guarantees stock changes without overselling.</li>
            </ul>
          </div>
        </div>

        {/* Right Side: Cart Summary & Checkout */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card p-6 flex flex-col min-h-[450px]">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-dark-border pb-3 shrink-0">
              <ShoppingCart className="w-5 h-5 text-primary-600" />
              Active Sale Cart
            </h2>

            {/* Error alerts */}
            {checkoutError && (
              <div className="p-3 my-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-medium rounded-lg text-center shrink-0">
                {checkoutError}
              </div>
            )}

            {/* Cart listing */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 no-scrollbar min-h-[200px]">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                  <ShoppingCart className="w-12 h-12 stroke-[1.2] mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-medium">POS Cart is Empty</p>
                  <p className="text-xs mt-1">Start scanning barcodes or searching medicines to register items.</p>
                </div>
              ) : (
                cart.map((item) => {
                  const expired = isExpired(item.expiryDate);
                  return (
                    <div key={item.id} className="flex items-start justify-between gap-4 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-dark-bg/40 transition-colors">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                          {item.name}
                          {expired && <span className="w-1.5 h-1.5 bg-red-500 rounded-full shrink-0" title="Expired Medicine!" />}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          ${Number(item.salePrice).toFixed(2)} each
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity - 1, item.quantity)}
                          className="p-1 border border-slate-200 dark:border-dark-border rounded hover:bg-slate-100 dark:hover:bg-dark-bg text-slate-600 dark:text-slate-400 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input 
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0, item.quantity)}
                          className="w-10 text-center font-semibold text-xs bg-slate-50 dark:bg-dark-bg dark:text-white py-1 border border-transparent rounded outline-none"
                        />
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity + 1, item.quantity)}
                          className="p-1 border border-slate-200 dark:border-dark-border rounded hover:bg-slate-100 dark:hover:bg-dark-bg text-slate-600 dark:text-slate-400 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[70px] shrink-0">
                        <div className="font-bold text-sm text-slate-800 dark:text-slate-200">
                          ${Number(item.salePrice * item.quantity).toFixed(2)}
                        </div>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="text-[10px] text-rose-500 hover:underline mt-0.5 font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Price Calculations */}
            <div className="border-t border-slate-200 dark:border-dark-border pt-4 mt-auto space-y-3 shrink-0">
              <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>Subtotal:</span>
                <span className="font-semibold">${Number(totals.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>Tax (5%):</span>
                <span className="font-semibold">${Number(totals.tax).toFixed(2)}</span>
              </div>
              
              {/* Discount Input */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-slate-400" /> Apply Discount ($):
                </span>
                <input 
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-20 text-right font-bold text-xs bg-slate-50 dark:bg-dark-bg dark:text-white px-2 py-1.5 border border-slate-200 dark:border-dark-border rounded outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>

              {/* Grand Total */}
              <div className="flex justify-between text-lg font-bold border-t border-slate-200 dark:border-dark-border pt-3 mt-1 text-slate-800 dark:text-white">
                <span>Grand Total:</span>
                <span className="text-primary-600 dark:text-primary-400">${Number(totals.total).toFixed(2)}</span>
              </div>

              {/* Checkout Action button */}
              <button 
                onClick={handleCheckout}
                disabled={cart.length === 0 || checkoutLoading}
                className="w-full btn-primary flex justify-center items-center gap-2 py-3 mt-2 font-bold shadow-lg shadow-primary-500/20 disabled:opacity-50 disabled:shadow-none"
              >
                <CreditCard className="w-5 h-5" />
                <span>{checkoutLoading ? 'Processing Checkout...' : 'Confirm Sale (Checkout)'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      <ReceiptModal 
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        invoice={completedInvoice}
      />
    </div>
  );
}
