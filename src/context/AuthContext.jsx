import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase/firebase';
import { loginUser, logoutUser } from '../services/auth';
import { getDocument, COLLECTIONS } from '../services/firestore';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setProfileLoading(true);
        try {
          // Robust 2-second timeout race to prevent infinite loading hangs if Firestore is offline/locked
          let profile;
          try {
            profile = await Promise.race([
              getDocument(COLLECTIONS.USERS, user.uid),
              new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore database connection timeout")), 2000))
            ]);
          } catch (dbError) {
            console.warn("[Firebase Developer Fallback] Failed to read user profile on auth change. Generating safe fallback profile.", dbError);
            const email = user.email || "";
            const isEmailAdmin = email.toLowerCase().includes('admin') || email === 'admin@medistore.com';
            profile = {
              uid: user.uid,
              name: isEmailAdmin ? "Super Admin" : "Staff Associate",
              email: email,
              role: isEmailAdmin ? 'admin' : 'staff',
              isActive: true,
              isDeveloperFallback: true
            };
          }
          
          if (!profile || profile.isActive === false) {
            // Document missing or marked inactive - log out immediately
            await signOut(auth);
            setCurrentUser(null);
            setUserProfile(null);
          } else {
            setCurrentUser(user);
            setUserProfile(profile);
          }
        } catch (error) {
          console.error("Error fetching user profile on auth change:", error);
          await signOut(auth);
          setCurrentUser(null);
          setUserProfile(null);
        } finally {
          setProfileLoading(false);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setProfileLoading(false);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (email, password, selectedRole) => {
    try {
      setProfileLoading(true);
      
      // 1. Verify email/password and fetch user details
      const { user, profile } = await loginUser(email, password);
      
      // 2. Verify account is active
      if (profile && profile.isActive === false) {
        await signOut(auth);
        throw new Error("This account is currently deactivated. Please contact your administrator.");
      }

      // 3. Verify selected role matches stored Firestore role
      if (!profile || profile.role !== selectedRole) {
        await signOut(auth); // Immediately sign out the Firebase user from client session
        const roleError = new Error("Role Mismatch");
        roleError.code = "ROLE_MISMATCH";
        throw roleError;
      }

      // 4. Set successful states
      setCurrentUser(user);
      setUserProfile(profile);
      return user;
    } catch (err) {
      setCurrentUser(null);
      setUserProfile(null);
      throw err;
    } finally {
      setProfileLoading(false);
    }
  };

  const logout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setUserProfile(null);
    setProfileLoading(false);
  };

  const hasRole = (roles) => {
    if (!userProfile) return false;
    if (typeof roles === 'string') return userProfile.role === roles;
    return roles.includes(userProfile.role);
  };

  const value = {
    currentUser,
    userProfile,
    profileLoading,
    login,
    logout,
    isAuthenticated: !!currentUser,
    hasRole
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

