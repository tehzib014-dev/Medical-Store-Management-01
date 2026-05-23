import { useState, useEffect, useMemo } from 'react';
import { getDocument, setDocument, COLLECTIONS } from '../services/firestore';
import { useToast } from '../context/ToastContext';
import { 
  Store, Archive, Lock, FileText, Save, RefreshCcw, 
  HelpCircle, Settings as SettingsIcon, AlertCircle, CheckCircle
} from 'lucide-react';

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

export default function Settings() {
  const toast = useToast();
  
  // Settings values state
  const [settings, setSettings] = useState(defaultSettings);
  const [originalSettings, setOriginalSettings] = useState(defaultSettings);
  
  // Loading & Saving states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Tab control state
  const [activeTab, setActiveTab] = useState('profile'); // profile, inventory, security, receipt

  // Load settings on component mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await getDocument(COLLECTIONS.SETTINGS, 'system');
        if (data) {
          // Merge defaults with loaded data to handle newly added fields
          const merged = { ...defaultSettings, ...data };
          setSettings(merged);
          setOriginalSettings(merged);
        } else {
          // Initialize system settings in db if it doesn't exist
          await setDocument(COLLECTIONS.SETTINGS, 'system', defaultSettings);
          setSettings(defaultSettings);
          setOriginalSettings(defaultSettings);
        }
      } catch (error) {
        console.warn("[Firestore Fallback] Failed to fetch settings from DB, loading secure in-memory default parameters.", error);
        toast.info("Using default system configurations (Local Offline Mode).");
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [toast]);

  // Handle input changes
  const handleInputChange = (category, field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Check if form is dirty (has changes)
  const isDirty = useMemo(() => {
    return JSON.stringify(settings) !== JSON.stringify(originalSettings);
  }, [settings, originalSettings]);

  // Save Settings to Firestore
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await setDocument(COLLECTIONS.SETTINGS, 'system', settings);
      setOriginalSettings(settings);
      toast.success("System configurations updated successfully.");
    } catch (error) {
      console.error("Failed to update settings in DB:", error);
      toast.error("Failed to save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Revert changes to last saved state
  const handleRevert = () => {
    setSettings(originalSettings);
    toast.info("Changes discarded.");
  };

  if (loading) {
    return (
      <div className="p-12 text-center card flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-3"></div>
        <p className="text-slate-500 dark:text-slate-400">Loading system settings...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', label: 'Store Profile', icon: Store },
    { id: 'inventory', label: 'Inventory Policies', icon: Archive },
    { id: 'security', label: 'Security & Session', icon: Lock },
    { id: 'receipt', label: 'Receipt Template', icon: FileText }
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-primary-500 animate-spin-slow" />
          System Settings
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Configure pharmacy details, tax calculations, inventory warning levels, and enterprise security policies.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Tab Links */}
        <div className="lg:col-span-3 space-y-2">
          <div className="card p-2 flex flex-row lg:flex-col overflow-x-auto no-scrollbar gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-dark-border hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-primary-600 dark:text-primary-400' : ''}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quick Warning box */}
          <div className="card p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl space-y-1.5 hidden lg:block">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
              <AlertCircle className="w-4 h-4" />
              <span>Admin Note</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Updates to Tax Rates, Low Stock thresholds, and Security Policies apply globally to all cashiers and terminal users.
            </p>
          </div>
        </div>

        {/* Right Side: Tab Form Contents */}
        <div className="lg:col-span-9 space-y-6">
          <div className="card p-6 min-h-[400px]">
            {/* Tab 1: Store Profile */}
            {activeTab === 'profile' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-dark-border pb-3">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white">Pharmacy Profile Settings</h2>
                  <p className="text-xs text-slate-400 mt-1">Configure business identity, location, contact, and sales tax settings.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Pharmacy / Store Name</label>
                    <input 
                      type="text" 
                      required
                      value={settings.storeName}
                      onChange={(e) => handleInputChange('profile', 'storeName', e.target.value)}
                      className="input-field" 
                      placeholder="e.g. Al-QAIM PHARMACY"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Contact Phone Number</label>
                    <input 
                      type="text" 
                      required
                      value={settings.storePhone}
                      onChange={(e) => handleInputChange('profile', 'storePhone', e.target.value)}
                      className="input-field"
                      placeholder="e.g. +92 (311) 005-4197"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Business Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={settings.storeEmail}
                      onChange={(e) => handleInputChange('profile', 'storeEmail', e.target.value)}
                      className="input-field"
                      placeholder="e.g. billing@pharmacy.com"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tax Rate (%)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        min="0"
                        required
                        value={settings.taxRate}
                        onChange={(e) => handleInputChange('profile', 'taxRate', parseFloat(e.target.value) || 0)}
                        className="input-field font-semibold"
                        placeholder="e.g. 5.0"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Currency Symbol</label>
                      <input 
                        type="text" 
                        maxLength="3"
                        required
                        value={settings.currencySymbol}
                        onChange={(e) => handleInputChange('profile', 'currencySymbol', e.target.value)}
                        className="input-field font-semibold text-center"
                        placeholder="e.g. $"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Store Location / Address</label>
                    <textarea 
                      required
                      rows="3"
                      value={settings.storeAddress}
                      onChange={(e) => handleInputChange('profile', 'storeAddress', e.target.value)}
                      className="input-field resize-none leading-relaxed"
                      placeholder="Enter the official pharmacy street address..."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Inventory Policies */}
            {activeTab === 'inventory' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-dark-border pb-3">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white">Inventory Threshold Policies</h2>
                  <p className="text-xs text-slate-400 mt-1">Configure warning thresholds for item quantities and product expiration times.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 p-4 bg-slate-50 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border rounded-xl">
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <label className="text-sm font-bold text-slate-800 dark:text-white">Low Stock Warning Threshold</label>
                        <p className="text-xs text-slate-400">Trigger warnings in dashboard alerts and medicine lists when quantity falls to or below this level.</p>
                      </div>
                    </div>
                    <div className="pt-2">
                      <input 
                        type="number" 
                        min="1"
                        required
                        value={settings.lowStockThreshold}
                        onChange={(e) => handleInputChange('inventory', 'lowStockThreshold', parseInt(e.target.value) || 10)}
                        className="input-field font-bold w-32"
                      />
                      <span className="text-xs text-slate-400 ml-2 font-medium">units</span>
                    </div>
                  </div>

                  <div className="space-y-2 p-4 bg-slate-50 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border rounded-xl">
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <label className="text-sm font-bold text-slate-800 dark:text-white">Expiry Warning Window</label>
                        <p className="text-xs text-slate-400">Mark medicines as "Expiring Soon" in terminal autocomplete alerts and alerts list within this time frame.</p>
                      </div>
                    </div>
                    <div className="pt-2">
                      <input 
                        type="number" 
                        min="1"
                        required
                        value={settings.expiryWarningMonths}
                        onChange={(e) => handleInputChange('inventory', 'expiryWarningMonths', parseInt(e.target.value) || 3)}
                        className="input-field font-bold w-32"
                      />
                      <span className="text-xs text-slate-400 ml-2 font-medium">months before expiry</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Security & Session */}
            {activeTab === 'security' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-dark-border pb-3">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white">Enterprise Security & Lockout Policies</h2>
                  <p className="text-xs text-slate-400 mt-1">Manage session timeout, login attempt limits, and account lockout periods.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Session Absolute Expiry (Hours)</label>
                    <input 
                      type="number" 
                      min="1"
                      required
                      value={settings.sessionExpiryHours}
                      onChange={(e) => handleInputChange('security', 'sessionExpiryHours', parseInt(e.target.value) || 6)}
                      className="input-field font-bold"
                    />
                    <p className="text-[10px] text-slate-400">Forces complete re-authentication once this absolute duration is met.</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Session Idle Timeout (Minutes)</label>
                    <input 
                      type="number" 
                      min="1"
                      required
                      value={settings.idleTimeoutMinutes}
                      onChange={(e) => handleInputChange('security', 'idleTimeoutMinutes', parseInt(e.target.value) || 30)}
                      className="input-field font-bold"
                    />
                    <p className="text-[10px] text-slate-400">Signs out users automatically after this period of keyboard/mouse inactivity.</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Max Failed Logins</label>
                    <input 
                      type="number" 
                      min="1"
                      required
                      value={settings.maxLoginAttempts}
                      onChange={(e) => handleInputChange('security', 'maxLoginAttempts', parseInt(e.target.value) || 5)}
                      className="input-field font-bold"
                    />
                    <p className="text-[10px] text-slate-400">Lock out account after this number of continuous incorrect credentials.</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Account Lockout Duration (Minutes)</label>
                    <input 
                      type="number" 
                      min="1"
                      required
                      value={settings.lockoutDurationMinutes}
                      onChange={(e) => handleInputChange('security', 'lockoutDurationMinutes', parseInt(e.target.value) || 15)}
                      className="input-field font-bold"
                    />
                    <p className="text-[10px] text-slate-400">Time length that accounts remain locked after failure count triggers.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Receipt Template */}
            {activeTab === 'receipt' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-dark-border pb-3">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white">POS Checkout Receipt Customization</h2>
                  <p className="text-xs text-slate-400 mt-1">Configure layout text, receipt header labels, and legal return policy notes.</p>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Receipt Header Text</label>
                      <input 
                        type="text" 
                        required
                        value={settings.receiptHeader}
                        onChange={(e) => handleInputChange('receipt', 'receiptHeader', e.target.value)}
                        className="input-field"
                        placeholder="e.g. Al-QAIM PHARMACY"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Receipt Footer Note</label>
                      <textarea 
                        required
                        rows="5"
                        value={settings.receiptFooter}
                        onChange={(e) => handleInputChange('receipt', 'receiptFooter', e.target.value)}
                        className="input-field resize-none leading-relaxed text-xs font-mono"
                        placeholder="Enter refund policies, customer support contact info, or greeting notes..."
                      />
                    </div>
                  </div>

                  {/* Realtime preview */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Receipt Layout Preview</span>
                    <div className="p-4 bg-slate-50 text-slate-700 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-[10px] space-y-3 select-none">
                      <div className="text-center space-y-0.5">
                        <span className="font-bold text-slate-900 block">{settings.receiptHeader.toUpperCase()}</span>
                        <span className="text-[9px] text-slate-400 block">{settings.storeAddress || 'Address details'}</span>
                        <span className="text-[9px] text-slate-400 block">Tel: {settings.storePhone || 'Phone details'}</span>
                        <span className="text-[9px] text-slate-400 block">*** SALES RECEIPT ***</span>
                      </div>
                      
                      <div className="border-y border-dashed border-slate-300 py-1.5 space-y-0.5 text-[9px] text-slate-500">
                        <div className="flex justify-between"><span>Receipt No:</span><span className="font-semibold">INV-2026-X12</span></div>
                        <div className="flex justify-between"><span>Date:</span><span>2026-05-23 13:28</span></div>
                        <div className="flex justify-between"><span>Tax Rate:</span><span>{settings.taxRate}%</span></div>
                      </div>

                      <div className="space-y-1 py-1">
                        <div className="flex justify-between text-slate-800 font-bold"><span>ITEM</span><span>QTY</span><span>TOTAL</span></div>
                        <div className="flex justify-between text-slate-500"><span>Panadol 500mg</span><span>2</span><span>$9.98</span></div>
                      </div>

                      <div className="border-t border-dashed border-slate-200 pt-2 space-y-0.5">
                        <div className="flex justify-between text-[11px] font-bold text-slate-900">
                          <span>GRAND TOTAL:</span>
                          <span>$9.98</span>
                        </div>
                      </div>

                      <div className="text-center text-[9px] text-slate-400 border-t border-dashed border-slate-200 pt-3 whitespace-pre-line leading-relaxed">
                        {settings.receiptFooter}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions Row */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-dark-border pt-6 mt-6 shrink-0">
              <button
                type="button"
                onClick={handleRevert}
                disabled={!isDirty || saving}
                className="px-4 py-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-dark-border transition-colors text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCcw className="w-4 h-4" />
                <span>Discard Changes</span>
              </button>
              
              <button
                type="submit"
                disabled={!isDirty || saving}
                className="btn-primary flex items-center justify-center gap-2 py-2.5 text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving System Changes...' : 'Save Settings'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
