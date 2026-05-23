import { doc, runTransaction, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { COLLECTIONS } from './firestore';

/**
 * Processes a checkout transaction:
 * 1. Checks available stock for all items in the cart.
 * 2. Aborts if any item is out of stock / oversold.
 * 3. Decrements stock for each item.
 * 4. Creates an Invoice record.
 * 5. Creates a Sales analytics record.
 * 
 * @param {Array} cart Items in cart: [{ id, name, salePrice, quantity, expiryDate }]
 * @param {Object} totals { subtotal, tax, discount, total }
 * @param {string} createdBy Email/Username of worker
 * @returns {Promise<Object>} The created invoice document data
 */
export async function processCheckout(cart, totals, createdBy) {
  const invoiceNo = `INV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  
  const invoiceData = {
    invoiceNo,
    medicines: cart.map(item => ({
      medicineId: item.id,
      name: item.name,
      salePrice: item.salePrice,
      quantity: item.quantity,
      total: item.salePrice * item.quantity
    })),
    subtotal: totals.subtotal,
    tax: totals.tax,
    taxRate: totals.taxPercent || 5, // Store transaction-specific tax rate percentage
    discount: totals.discount,
    total: totals.total,
    createdBy,
    createdAt: new Date() // local datetime for instant display, transaction sets timestamp or we map it
  };

  try {
    await runTransaction(db, async (transaction) => {
      // 1. Read phase: Retrieve current stock for all items in cart
      const medicineReds = [];
      for (const item of cart) {
        const medRef = doc(db, COLLECTIONS.MEDICINES, item.id);
        const medSnap = await transaction.get(medRef);
        
        if (!medSnap.exists()) {
          throw new Error(`Medicine "${item.name}" does not exist in inventory.`);
        }
        
        const currentData = medSnap.data();
        const currentQty = currentData.quantity || 0;
        
        if (currentQty < item.quantity) {
          throw new Error(`Insufficient stock for "${item.name}". Available: ${currentQty}, Requested: ${item.quantity}`);
        }
        
        medicineReds.push({
          ref: medRef,
          newQty: currentQty - item.quantity
        });
      }

      // 2. Write phase: Decrement quantities & write Invoice / Sales
      for (const item of medicineReds) {
        transaction.update(item.ref, { quantity: item.newQty, updatedAt: serverTimestamp() });
      }

      // Save Invoice document
      const invoiceRef = doc(collection(db, COLLECTIONS.INVOICES));
      transaction.set(invoiceRef, {
        ...invoiceData,
        createdAt: serverTimestamp()
      });

      // Save Sales record for analytics
      const saleRef = doc(collection(db, COLLECTIONS.SALES));
      transaction.set(saleRef, {
        invoiceNo,
        medicines: invoiceData.medicines,
        total: invoiceData.total,
        itemsCount: cart.reduce((acc, curr) => acc + curr.quantity, 0),
        createdBy,
        createdAt: serverTimestamp()
      });
    });

    return invoiceData;
  } catch (error) {
    console.error("Checkout transaction failed:", error);
    throw error;
  }
}
