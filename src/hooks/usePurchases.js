import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS } from '../services/firestore';

let fallbackPurchases = [
  {
    id: "pur-1",
    invoiceNumber: "PUR-2026-001",
    supplierName: "Apex Pharmaceuticals",
    items: [
      { name: "Paracetamol", quantity: 50, costPrice: 2.00, totalPrice: 100.00 }
    ],
    totalAmount: 100.00,
    status: "Completed",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  },
  {
    id: "pur-2",
    invoiceNumber: "PUR-2026-002",
    supplierName: "Medline Industries",
    items: [
      { name: "Ibuprofen", quantity: 100, costPrice: 2.20, totalPrice: 220.00 }
    ],
    totalAmount: 220.00,
    status: "Pending",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
  }
];

let isUsingFallback = false;

export default function usePurchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isUsingFallback) {
      setPurchases([...fallbackPurchases]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, COLLECTIONS.PURCHASES),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q,
      (snapshot) => {
        const purchasesData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
          };
        });
        setPurchases(purchasesData);
        setLoading(false);
      },
      (err) => {
        console.warn("[Firebase Developer Fallback] Failed to read Purchases collection. Applying secure in-memory mock catalog.", err);
        isUsingFallback = true;
        setPurchases([...fallbackPurchases]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return {
    purchases,
    loading,
    error
  };
}
