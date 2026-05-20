import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Shield, Mail, Lock } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login, currentUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      role: 'staff'
    }
  });

  // If already authenticated, automatically redirect to appropriate dashboard
  useEffect(() => {
    if (currentUser) {
      navigate('/');
    }
  }, [currentUser, navigate]);

  const onSubmit = async (data) => {
    try {
      setError('');
      setLoading(true);
      
      // Attempt login with strict Firestore role matching
      await login(data.email, data.password, data.role);
      
      toast.success("Successfully logged in.");
      reset(); // Clear the form on successful submission
      navigate('/');
    } catch (err) {
      console.error("Login component caught error:", err);
      
      if (err.code === "ROLE_MISMATCH") {
        // Enforce secure redirect rule: Correct credentials but wrong role selected -> redirect to /unauthorized
        toast.error("Security Access Denied: Mismatched Role selected.");
        navigate('/unauthorized');
      } else {
        setError(err.message || 'Failed to sign in. Please check your credentials.');
        toast.error(err.message || "Sign-in failed. Invalid parameters.");
        reset({ email: data.email, role: data.role, password: "" }); // Retain email/role but clear password
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-dark-bg p-4 transition-colors duration-200">
      <div className="max-w-md w-full space-y-8 card p-8 shadow-2xl shadow-slate-900/10">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded-xl flex items-center justify-center">
            <Shield className="h-8 w-8 text-primary-500" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Sign in to account
          </h2>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            MediStore MVP Inventory & Billing Console
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-lg text-center border border-rose-100 dark:border-rose-900/10">
              {error}
            </div>
          )}
          
          <div className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  {...register("email", { required: "Email is required" })}
                  className="input-field pl-10 text-xs"
                  placeholder="admin@medistore.com"
                />
              </div>
              {errors.email && <p className="mt-1 text-[10px] text-red-500 font-semibold">{errors.email.message}</p>}
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  {...register("password", { required: "Password is required" })}
                  className="input-field pl-10 text-xs"
                  placeholder="••••••••"
                />
              </div>
              {errors.password && <p className="mt-1 text-[10px] text-red-500 font-semibold">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wider">Access Role Selector</label>
              <select
                {...register("role", { required: "Selecting a role is required" })}
                className="input-field text-xs py-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border/40"
              >
                <option value="staff">Staff Associate (Billing & Medicines)</option>
                <option value="admin">Administrator (Inventory CRM & Reports)</option>
              </select>
              {errors.role && <p className="mt-1 text-[10px] text-red-500 font-semibold">{errors.role.message}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary flex justify-center py-3 text-xs font-bold shadow-lg shadow-primary-500/20"
          >
            {loading ? 'Validating Credentials...' : 'Sign in'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100 dark:border-dark-border/40 text-[10px] text-slate-400">
          Secured by Firebase Auth & Firestore rules. Staff account registration is managed exclusively by Administrators.
        </div>
      </div>
    </div>
  );
}

