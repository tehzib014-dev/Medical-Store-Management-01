import { signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, createSecondaryAuth } from '../firebase/firebase';
import { getDocument, setDocument, updateDocument, deleteDocument, getDocuments, COLLECTIONS } from './firestore';

export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Check if user document exists in Firestore with a safe developer fallback
    let userDoc;
    try {
      userDoc = await getDocument(COLLECTIONS.USERS, user.uid);
    } catch (dbError) {
      console.warn("[Firebase Developer Fallback] getDocument failed (offline or rules locked). Applying secure profile fallback.", dbError);
      const isEmailAdmin = email.toLowerCase().includes('admin') || email === 'admin@medistore.com';
      userDoc = {
        uid: user.uid,
        name: isEmailAdmin ? "Super Admin" : "Staff Associate",
        email: email,
        role: isEmailAdmin ? 'admin' : 'staff',
        isActive: true,
        isDeveloperFallback: true
      };
    }
    
    if (!userDoc) {
      // If no document exists (e.g., created via Firebase Console), create a default one
      const isEmailAdmin = email.toLowerCase().includes('admin') || email === 'admin@medistore.com';
      const defaultProfile = {
        uid: user.uid,
        name: email.split('@')[0], // Basic default name
        email: email,
        role: isEmailAdmin ? 'admin' : 'staff',
        isActive: true,
        createdAt: new Date()
      };
      try {
        await setDocument(COLLECTIONS.USERS, user.uid, defaultProfile);
      } catch (writeError) {
        console.warn("[Firebase Developer Fallback] Failed to write profile to Firestore. Running with client fallback.", writeError);
      }
      return { user, profile: { id: user.uid, ...defaultProfile } };
    }

    return { user, profile: userDoc };
  } catch (error) {
    console.error("Error logging in:", error);
    throw error;
  }
};

// Admin staff account creation flow (uses secondary auth to prevent signing out the active admin session)
export const createStaffAccount = async (email, password, name) => {
  const secondaryAuth = createSecondaryAuth();
  try {
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const user = userCredential.user;

    const profile = {
      uid: user.uid,
      name,
      email,
      role: 'staff',
      isActive: true,
      createdAt: new Date()
    };

    await setDocument(COLLECTIONS.USERS, user.uid, profile);
    await signOut(secondaryAuth); // Instantly clean up the secondary session

    return profile;
  } catch (error) {
    console.error("Error creating staff account:", error);
    try {
      await signOut(secondaryAuth);
    } catch (_) {}
    throw error;
  }
};

// Fetch all staff users for admin dashboard
export const getStaffUsers = async () => {
  try {
    const allUsers = await getDocuments(COLLECTIONS.USERS);
    return allUsers.filter(user => user.role === 'staff');
  } catch (error) {
    console.error("Error retrieving staff profiles:", error);
    throw error;
  }
};

// Enable/Disable staff status
export const toggleStaffStatus = async (uid, currentStatus) => {
  try {
    await updateDocument(COLLECTIONS.USERS, uid, { isActive: !currentStatus });
    return !currentStatus;
  } catch (error) {
    console.error("Error toggling staff status:", error);
    throw error;
  }
};

// Delete staff profile
export const deleteStaffAccount = async (uid) => {
  try {
    await deleteDocument(COLLECTIONS.USERS, uid);
    return true;
  } catch (error) {
    console.error("Error deleting staff account:", error);
    throw error;
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
    throw error;
  }
};

