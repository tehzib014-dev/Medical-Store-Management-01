import { createContext, useContext, useEffect, useState } from 'react';
import { getDocument, setDocument, COLLECTIONS } from '../services/firestore';

const SettingsContext = createContext();

const defaultSettings = {
  // Store Profile
  storeName: "Al-QAIM PHARMACY",
  storePhone: "+92 (311) 005-4197",
  storeEmail: "contact@alqaimpharmacy.com",
  storeAddress: "Mithial, Tehsil Jand, District Attock",
  taxRate: 5.0, // percentage
  currencySymbol: "$",

  // Inventory Thresholds
  lowStockThreshold: 10,
  expiryWarningMonths: 3,

  // Session & Security
  sessionExpiryHours: 6,
  idleTimeoutMinutes: 30,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 15,

  // Receipt Customization
  receiptHeader: "Al-QAIM PHARMACY",
  receiptFooter: "Thank you for your visit!\nMedicines cannot be returned without a valid receipt.\nStay Healthy!"
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const data = await getDocument(COLLECTIONS.SETTINGS, 'system');
      if (data) {
        setSettings({ ...defaultSettings, ...data });
      } else {
        await setDocument(COLLECTIONS.SETTINGS, 'system', defaultSettings);
        setSettings(defaultSettings);
      }
    } catch (error) {
      console.warn("[SettingsProvider] Failed to fetch settings from DB, using memory fallback.", error);
      setSettings(defaultSettings);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateSettingsState = (newSettings) => {
    setSettings(newSettings);
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings, updateSettingsState }}>
      {children}
    </SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSystemSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSystemSettings must be used within a SettingsProvider');
  }
  return context;
}
