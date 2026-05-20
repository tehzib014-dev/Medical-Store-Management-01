import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS, addDocument, updateDocument, deleteDocument } from '../services/firestore';
import { useToast } from '../context/ToastContext';

let fallbackMedicines = [
  {
    id: "med-1",
    name: "Paracetamol",
    genericName: "Acetaminophen",
    sku: "MED-PRC-500",
    category: "Analgesic",
    price: 4.99,
    salePrice: 4.99,
    buyPrice: 2.00,
    quantity: 120,
    minThreshold: 15,
    shelfLocation: "Aisle A-3",
    supplier: "Apex Pharmaceuticals",
    expiryDate: "2027-08-15"
  },
  {
    id: "med-2",
    name: "Amoxicillin",
    genericName: "Amoxicillin Trihydrate",
    sku: "MED-AMX-250",
    category: "Antibiotic",
    price: 12.50,
    salePrice: 12.50,
    buyPrice: 5.50,
    quantity: 8,
    minThreshold: 10,
    shelfLocation: "Aisle B-1",
    supplier: "Medline Industries",
    expiryDate: "2026-11-20"
  },
  {
    id: "med-3",
    name: "Metformin",
    genericName: "Metformin Hydrochloride",
    sku: "MED-MTF-850",
    category: "Antidiabetic",
    price: 8.99,
    salePrice: 8.99,
    buyPrice: 3.50,
    quantity: 250,
    minThreshold: 20,
    shelfLocation: "Aisle C-2",
    supplier: "Beacon Distribution",
    expiryDate: "2026-06-05"
  },
  {
    id: "med-4",
    name: "Atorvastatin",
    genericName: "Atorvastatin Calcium",
    sku: "MED-ATV-20",
    category: "Cardiovascular",
    price: 15.99,
    salePrice: 15.99,
    buyPrice: 7.00,
    quantity: 45,
    minThreshold: 10,
    shelfLocation: "Aisle A-1",
    supplier: "Apex Pharmaceuticals",
    expiryDate: "2026-04-10"
  },
  {
    id: "med-5",
    name: "Ibuprofen",
    genericName: "Ibuprofen 400mg",
    sku: "MED-IBU-400",
    category: "Analgesic",
    price: 5.49,
    salePrice: 5.49,
    buyPrice: 2.20,
    quantity: 95,
    minThreshold: 15,
    shelfLocation: "Aisle A-3",
    supplier: "Medline Industries",
    expiryDate: "2027-12-01"
  }
];

let isUsingFallback = false;

export default function useMedicines() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (isUsingFallback) {
      setMedicines([...fallbackMedicines]);
      setLoading(false);
      return;
    }

    // Create query to get medicines ordered by creation date descending
    const q = query(
      collection(db, COLLECTIONS.MEDICINES),
      orderBy('createdAt', 'desc')
    );

    // Setup real-time listener
    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const medsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setMedicines(medsData);
        setLoading(false);
      },
      (err) => {
        console.warn("[Firebase Developer Fallback] Failed to read Medicines collection. Applying secure in-memory mock catalog.", err);
        isUsingFallback = true;
        setMedicines([...fallbackMedicines]);
        setLoading(false);
      }
    );

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, []);

  const addMedicine = async (data) => {
    try {
      if (isUsingFallback) {
        const newMed = {
          id: `med-${Date.now()}`,
          ...data,
          createdAt: new Date()
        };
        fallbackMedicines.unshift(newMed);
        setMedicines([...fallbackMedicines]);
        toast.success(`Medicine "${data.name}" added to local developer catalog.`);
        return newMed.id;
      }
      const docId = await addDocument(COLLECTIONS.MEDICINES, data);
      toast.success(`Medicine "${data.name}" added successfully.`);
      return docId;
    } catch (err) {
      toast.error("Failed to add medicine to inventory catalog.");
      throw err;
    }
  };

  const editMedicine = async (id, data) => {
    try {
      if (isUsingFallback) {
        fallbackMedicines = fallbackMedicines.map(m => m.id === id ? { ...m, ...data } : m);
        setMedicines([...fallbackMedicines]);
        toast.success(`Medicine "${data.name}" updated in local developer catalog.`);
        return true;
      }
      await updateDocument(COLLECTIONS.MEDICINES, id, data);
      toast.success(`Medicine "${data.name}" updated successfully.`);
      return true;
    } catch (err) {
      toast.error("Failed to update medicine parameters.");
      throw err;
    }
  };

  const removeMedicine = async (id) => {
    try {
      if (isUsingFallback) {
        fallbackMedicines = fallbackMedicines.filter(m => m.id !== id);
        setMedicines([...fallbackMedicines]);
        toast.success("Medicine deleted from local developer catalog.");
        return true;
      }
      await deleteDocument(COLLECTIONS.MEDICINES, id);
      toast.success("Medicine deleted from inventory.");
      return true;
    } catch (err) {
      toast.error("Failed to delete medicine batch.");
      throw err;
    }
  };

  return {
    medicines,
    loading,
    error,
    addMedicine,
    editMedicine,
    removeMedicine
  };
}
