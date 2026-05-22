/* global process */
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || "admin@medistore.com";
  const password = process.env.ADMIN_PASSWORD || "AdminPass123!";
  const name = "Super Admin";

  console.log("Attempting to provision administrator account in Firebase...");
  
  try {
    // 1. Try to create the Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    console.log(`Auth user successfully created. UID: ${user.uid}`);

    // 2. Set the Firestore profile document
    console.log("Writing admin profile document to Firestore users collection...");
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      name: name,
      email: email,
      role: "admin",
      isActive: true,
      createdAt: new Date().toISOString()
    });

    console.log("Seeding complete! Admin credentials successfully registered.");
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      console.log("Admin email is already in use. Attempting to ensure Firestore document is set...");
      try {
        const signin = await signInWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", signin.user.uid), {
          uid: signin.user.uid,
          name: name,
          email: email,
          role: "admin",
          isActive: true,
          createdAt: new Date().toISOString()
        });
        console.log("Firestore profile document verified and successfully synchronized.");
      } catch (innerError) {
        console.error("Failed to authenticate or write Firestore profile for existing user:", innerError.message);
      }
    } else {
      console.error("Provisioning failed:", error.message);
    }
  }
  process.exit(0);
};

seedAdmin();
