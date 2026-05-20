import { doc, runTransaction, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS } from './firestore';

/**
 * Saves a purchase entry atomically inside a Firestore transaction:
 * 1. Writes the Purchase record to `purchases`
 * 2. Increments the inventory `quantity` of each item in `medicines`
 * 3. Updates the `purchasePrice` of each item in `medicines`
 * 
 * @param {string} supplierId 
 * @param {string} supplierName 
 * @param {Array} items [{ id (medicineId), name, quantity (addition), purchasePrice }]
 * @param {number} totalAmount 
 * @param {string} createdBy Email/username of the creator
 * @returns {Promise<Object>} The logged purchase entry data
 */
export async function logPurchaseEntry(supplierId, supplierName, items, totalAmount, createdBy) {
  const purchaseNo = `PUR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const purchaseData = {
    purchaseNo,
    supplierId,
    supplierName,
    medicines: items.map(item => ({
      medicineId: item.id,
      name: item.name,
      quantity: item.quantity,
      purchasePrice: item.purchasePrice,
      total: item.quantity * item.purchasePrice
    })),
    totalAmount,
    createdBy,
    createdAt: new Date()
  };

  try {
    await runTransaction(db, async (transaction) => {
      const medicineUpdates = [];

      // 1. Read phase: Retrieve current stock levels
      for (const item of items) {
        const medRef = doc(db, COLLECTIONS.MEDICINES, item.id);
        const medSnap = await transaction.get(medRef);

        if (!medSnap.exists()) {
          throw new Error(`Medicine "${item.name}" does not exist in inventory.`);
        }

        const currentQty = medSnap.data().quantity || 0;
        
        medicineUpdates.push({
          ref: medRef,
          newQty: currentQty + item.quantity,
          newPrice: item.purchasePrice
        });
      }

      // 2. Write phase: Execute inventory increments & save purchase document
      for (const update of medicineUpdates) {
        transaction.update(update.ref, {
          quantity: update.newQty,
          purchasePrice: update.newPrice,
          updatedAt: serverTimestamp()
        });
      }

      // Add Purchase document
      const purchaseRef = doc(collection(db, COLLECTIONS.PURCHASES));
      transaction.set(purchaseRef, {
        ...purchaseData,
        createdAt: serverTimestamp()
      });
    });

    return purchaseData;
  } catch (error) {
    console.error("Log purchase entry transaction failed:", error);
    throw error;
  }
}
