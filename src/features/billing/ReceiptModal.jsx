import { X, Printer, CheckCircle } from 'lucide-react';
import { useEffect, useMemo } from 'react';

export default function ReceiptModal({ isOpen, onClose, invoice }) {
  // Prevent background scrolling
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const receiptDate = useMemo(() => {
    if (!invoice) return '';
    return new Date(invoice.createdAt || Date.now()).toLocaleString();
  }, [invoice]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      
      {/* Printable CSS Hook */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt-area, #printable-receipt-area * {
            visibility: visible;
          }
          #printable-receipt-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            margin: 0;
            background: white !important;
            color: black !important;
          }
          /* Hide interactive modal/backdrops when printing */
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-white dark:bg-dark-card rounded-xl shadow-2xl flex flex-col max-h-[90vh] border border-slate-200 dark:border-dark-border z-10 no-print">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-dark-border shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Sale Completed</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-dark-border transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Scrollable Body containing Receipt preview */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50 dark:bg-dark-bg/50">
          
          {/* Printable Receipt Area */}
          <div 
            id="printable-receipt-area" 
            className="bg-white text-slate-800 p-6 rounded-lg border border-slate-200 shadow-sm font-mono text-xs w-full select-text"
          >
            {/* Pharmacy Header */}
            <div className="text-center space-y-1 mb-4">
              <h1 className="text-base font-bold tracking-wider">MEDISTORE PHARMACY</h1>
              <p className="text-[10px] text-slate-500">123 Health Ave, Medical District</p>
              <p className="text-[10px] text-slate-500">Tel: +1 (555) 019-2834</p>
              <p className="text-[10px] text-slate-500">*** SALES RECEIPT ***</p>
            </div>

            {/* Invoice Info */}
            <div className="border-y border-dashed border-slate-300 py-2 my-2 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>Receipt No:</span>
                <span className="font-semibold">{invoice.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{receiptDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier:</span>
                <span className="truncate max-w-[150px]">{invoice.createdBy}</span>
              </div>
            </div>

            {/* Medicines List */}
            <div className="space-y-3 my-4">
              <div className="flex justify-between text-[10px] font-bold border-b border-dashed border-slate-200 pb-1">
                <span>Description</span>
                <div className="flex gap-4">
                  <span className="w-10 text-right">Qty</span>
                  <span className="w-16 text-right">Amount</span>
                </div>
              </div>
              
              {invoice.medicines.map((item, index) => (
                <div key={index} className="flex justify-between items-start gap-2">
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[9px] text-slate-500">Unit Price: ${Number(item.salePrice).toFixed(2)}</div>
                  </div>
                  <div className="flex gap-4 shrink-0 font-medium">
                    <span className="w-10 text-right">{item.quantity}</span>
                    <span className="w-16 text-right">${Number(item.total).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Calculation */}
            <div className="border-t border-dashed border-slate-300 pt-2 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${Number(invoice.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (5%):</span>
                <span>${Number(invoice.tax).toFixed(2)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span>-${Number(invoice.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-bold border-t border-dashed border-slate-200 pt-1.5 mt-1 text-slate-950">
                <span>GRAND TOTAL:</span>
                <span>${Number(invoice.total).toFixed(2)}</span>
              </div>
            </div>

            {/* Footer note */}
            <div className="text-center mt-6 pt-4 border-t border-dashed border-slate-200 space-y-1">
              <p className="text-[10px] font-semibold">Thank you for your visit!</p>
              <p className="text-[9px] text-slate-400">Medicines cannot be returned without a valid receipt.</p>
              <p className="text-[9px] text-slate-400">Stay Healthy!</p>
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-3 p-5 border-t border-slate-200 dark:border-dark-border shrink-0 bg-slate-50 dark:bg-dark-card/50">
          <button 
            type="button" 
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-dark-border transition-colors text-sm"
          >
            Close POS
          </button>
          <button 
            onClick={handlePrint}
            className="flex-1 btn-primary flex items-center justify-center gap-2 py-2.5 text-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
