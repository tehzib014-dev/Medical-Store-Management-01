import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS, addDocument, updateDocument, deleteDocument } from '../services/firestore';
import { useToast } from '../context/ToastContext';

let fallbackSuppliers = [
  {
    id: "sup-1",
    name: "Apex Pharmaceuticals",
    contactPerson: "John Davis",
    email: "orders@apexpharma.com",
    phone: "(555) 123-4567",
    address: "100 Biotech Parkway, Boston, MA",
    isActive: true,
    createdAt: new Date()
  },
  {
    id: "sup-2",
    name: "Medline Industries",
    contactPerson: "Sarah Jenkins",
    email: "jenkins@medline.com",
    phone: "(555) 987-6543",
    address: "450 Healthcare Way, Chicago, IL",
    isActive: true,
    createdAt: new Date()
  },
  {
    id: "sup-3",
    name: "Beacon Distribution",
    contactPerson: "Robert Miller",
    email: "rmiller@beacondist.com",
    phone: "(555) 456-7890",
    address: "88 Logistics Blvd, Dallas, TX",
    isActive: true,
    createdAt: new Date()
  }
];

let isUsingFallback = false;

export default function useSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (isUsingFallback) {
      setSuppliers([...fallbackSuppliers]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, COLLECTIONS.SUPPLIERS),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q,
      (snapshot) => {
        const suppliersData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setSuppliers(suppliersData);
        setLoading(false);
      },
      (err) => {
        console.warn("[Firebase Developer Fallback] Failed to read Suppliers collection. Applying secure in-memory mock catalog.", err);
        isUsingFallback = true;
        setSuppliers([...fallbackSuppliers]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const addSupplier = async (data) => {
    try {
      if (isUsingFallback) {
        const newSup = {
          id: `sup-${Date.now()}`,
          ...data,
          isActive: true,
          createdAt: new Date()
        };
        fallbackSuppliers.unshift(newSup);
        setSuppliers([...fallbackSuppliers]);
        toast.success(`Distributor "${data.name}" added to local developer registry.`);
        return newSup.id;
      }
      const docId = await addDocument(COLLECTIONS.SUPPLIERS, data);
      toast.success(`Distributor "${data.name}" registered successfully.`);
      return docId;
    } catch (err) {
      toast.error("Failed to register supplier profile.");
      throw err;
    }
  };

  const editSupplier = async (id, data) => {
    try {
      if (isUsingFallback) {
        fallbackSuppliers = fallbackSuppliers.map(s => s.id === id ? { ...s, ...data } : s);
        setSuppliers([...fallbackSuppliers]);
        toast.success(`Distributor "${data.name}" profile updated in local developer registry.`);
        return true;
      }
      await updateDocument(COLLECTIONS.SUPPLIERS, id, data);
      toast.success(`Distributor "${data.name}" profile updated.`);
      return true;
    } catch (err) {
      toast.error("Failed to save changes to supplier profile.");
      throw err;
    }
  };

  const removeSupplier = async (id) => {
    try {
      if (isUsingFallback) {
        fallbackSuppliers = fallbackSuppliers.filter(s => s.id !== id);
        setSuppliers([...fallbackSuppliers]);
        toast.success("Supplier deleted from local developer registry.");
        return true;
      }
      await deleteDocument(COLLECTIONS.SUPPLIERS, id);
      toast.success("Supplier account deleted successfully.");
      return true;
    } catch (err) {
      toast.error("Failed to delete supplier from database.");
      throw err;
    }
  };

  return {
    suppliers,
    loading,
    error,
    addSupplier,
    editSupplier,
    removeSupplier
  };
}
