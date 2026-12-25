import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';

const AuthContext = createContext(null);
const DEMO_USER_KEY = 'aabwatch_demo_user';

const DEFAULT_DEMO_CITIZEN = {
  id: 'demo-citizen-1',
  full_name: 'Ayesha Siddiqui',
  email: 'citizen.demo@aabwatch.local',
  role: 'citizen',
  area: 'Gulshan-e-Iqbal',
  isDemoSession: true,
};

const DEFAULT_DEMO_ADMIN = {
  id: 'demo-admin-1',
  full_name: 'Tariq Mahmood',
  email: 'admin.demo@aabwatch.local',
  role: 'admin',
  area: 'Karachi Central Desk',
  isDemoSession: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (authUser) => {
    if (!supabase || !authUser) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, area, created_at')
      .eq('id', authUser.id)
      .single();

    if (error) {
      const fallback = {
        id: authUser.id,
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Citizen',
        email: authUser.email || '',
        role: 'citizen',
        area: '',
      };
      setProfile(fallback);
      return fallback;
    }

    setProfile(data);
    return data;
  }, []);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      try {
        const stored = localStorage.getItem(DEMO_USER_KEY);
        if (stored && active) {
          const parsed = JSON.parse(stored);
          if (parsed?.id && (parsed.role === 'citizen' || parsed.role === 'admin')) {
            setUser({ id: parsed.id, email: parsed.email });
            setProfile(parsed);
          }
        }
      } catch {
        localStorage.removeItem(DEMO_USER_KEY);
      }
      if (active) setLoading(false);
      return () => {
        active = false;
      };
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const sessionUser = data?.session?.user || null;
      setUser(sessionUser);
      if (sessionUser) {
        await loadProfile(sessionUser);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const sessionUser = session?.user || null;
      setUser(sessionUser);
      if (sessionUser) {
        await loadProfile(sessionUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const signUp = useCallback(async ({ fullName, email, password, area }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured yet. Use the labeled Demo Citizen preview below or configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          area: area || '',
        },
      },
    });

    if (error) throw error;
    if (data?.user && area) {
      await supabase
        .from('profiles')
        .update({ area })
        .eq('id', data.user.id);
    }
    return data;
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured yet. Use the labeled Demo preview buttons to explore Citizen or Admin workflows.'
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data?.user) {
      await loadProfile(data.user);
    }
    return data;
  }, [loadProfile]);

  const resetPassword = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password reset requires live Supabase Authentication credentials.');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
  }, []);

  const enterDemoMode = useCallback((role = 'citizen') => {
    if (isSupabaseConfigured) return;
    const selected = role === 'admin' ? DEFAULT_DEMO_ADMIN : DEFAULT_DEMO_CITIZEN;
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(selected));
    setUser({ id: selected.id, email: selected.email });
    setProfile(selected);
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
      setProfile(null);
      return;
    }

    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const value = {
    user,
    profile,
    loading,
    isAuthenticated: Boolean(user && profile),
    isAdmin: profile?.role === 'admin',
    isDemoMode: !isSupabaseConfigured,
    signUp,
    signIn,
    signOut,
    resetPassword,
    enterDemoMode,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
