import { useMemo } from 'react';
import useMedicines from './useMedicines.js';

export default function useAlerts() {
  const { medicines, loading, error } = useMedicines();

  const alerts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    thirtyDaysFromNow.setHours(23, 59, 59, 999);

    const lowStockList = [];
    const expiringSoonList = []; // within 30 days
    const expiredList = []; // expired

    medicines.forEach(med => {
      // 1. Low stock detection
      if (med.quantity <= 10) {
        lowStockList.push(med);
      }

      // 2. Expiry detection
      if (med.expiryDate) {
        const expiry = new Date(med.expiryDate);
        expiry.setHours(0, 0, 0, 0);

        if (expiry < today) {
          expiredList.push(med);
        } else if (expiry >= today && expiry <= thirtyDaysFromNow) {
          expiringSoonList.push(med);
        }
      }
    });

    return {
      lowStockList,
      expiringSoonList,
      expiredList,
      lowStockCount: lowStockList.length,
      warningCount: expiringSoonList.length,
      criticalCount: expiredList.length
    };
  }, [medicines]);

  return {
    ...alerts,
    loading,
    error
  };
}
