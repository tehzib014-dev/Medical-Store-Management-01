import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD8dt9C1O7t65rse3bcggkbIxkiDtdSb2I",
  authDomain: "medical-store-management-mvp.firebaseapp.com",
  projectId: "medical-store-management-mvp",
  storageBucket: "medical-store-management-mvp.firebasestorage.app",
  messagingSenderId: "841211555666",
  appId: "1:841211555666:web:ee01e3a3045175789b548b"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const seedAdmin = async () => {
  const email = "admin@medistore.com";
  const password = "AdminPass123!";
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
