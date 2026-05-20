import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS } from '../services/firestore';

let fallbackInvoices = [
  {
    id: "inv-1",
    invoiceNumber: "INV-2026-001",
    customerName: "Walking Customer",
    items: [
      { name: "Paracetamol", quantity: 2, price: 4.99, totalPrice: 9.98 }
    ],
    subtotal: 9.98,
    tax: 0.80,
    total: 10.78,
    paymentMethod: "Cash",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  },
  {
    id: "inv-Inv2",
    invoiceNumber: "INV-2026-002",
    customerName: "Jane Doe",
    items: [
      { name: "Amoxicillin", quantity: 1, price: 12.50, totalPrice: 12.50 }
    ],
    subtotal: 12.50,
    tax: 1.00,
    total: 13.50,
    paymentMethod: "Card",
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000)
  }
];

let isUsingFallback = false;

export default function useSalesData() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isUsingFallback) {
      setInvoices([...fallbackInvoices]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, COLLECTIONS.INVOICES),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q,
      (snapshot) => {
        const invoicesData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            // Fallback for dates since firestore stores as Timestamp objects
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
          };
        });
        setInvoices(invoicesData);
        setLoading(false);
      },
      (err) => {
        console.warn("[Firebase Developer Fallback] Failed to read Invoices collection. Applying secure in-memory mock catalog.", err);
        isUsingFallback = true;
        setInvoices([...fallbackInvoices]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return {
    invoices,
    loading,
    error
  };
}
