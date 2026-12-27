import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types';
import { loginToEmail, normalizeLogin } from '../lib/auth';
import { getErrorMessage } from '../lib/errors';
import { supabase } from '../lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;
  signIn: (login: string, password: string) => Promise<void>;
  signUp: (login: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  applyProfile: (profile: Profile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function loadOrCreateProfile(user: User): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  if (data) return data as Profile;

  const metaName =
    typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name.trim() : '';
  const fallbackName = metaName || user.email?.split('@')[0] || 'Мечтатель';

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert({ id: user.id, display_name: fallbackName.slice(0, 60) }, { onConflict: 'id' })
    .select('*')
    .single();
  if (insertError) throw insertError;
  return created as Profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileLoadedFor, setProfileLoadedFor] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId || !session?.user) {
      setProfile(null);
      setProfileError(null);
      setProfileLoadedFor(null);
      return;
    }

    let active = true;
    setProfileError(null);
    setProfileLoadedFor(null);

    loadOrCreateProfile(session.user)
      .then((loaded) => {
        if (!active) return;
        setProfile(loaded);
        setProfileLoadedFor(userId);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setProfile(null);
        setProfileError(getErrorMessage(error));
        setProfileLoadedFor(userId);
      });

    return () => {
      active = false;
    };
    // Загружаем профиль при смене пользователя или по явному запросу refreshProfile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloadNonce]);

  const loading = authLoading || (Boolean(userId) && profileLoadedFor !== userId);

  const signIn = useCallback(async (login: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: loginToEmail(normalizeLogin(login)),
      password,
    });
    if (error) throw new Error(getErrorMessage(error));
  }, []);

  const signUp = useCallback(async (login: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: loginToEmail(normalizeLogin(login)),
      password,
      options: {
        data: { display_name: displayName.trim().slice(0, 60) },
      },
    });
    if (error) throw new Error(getErrorMessage(error));
    // Если в проекте Supabase включено подтверждение почты, сессии не будет:
    // письмо уйдёт на служебный адрес, и войти сразу не получится.
    if (!data.session) throw new Error('CONFIRM_EMAIL_ENABLED');
  }, []);

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(getErrorMessage(error));
    } finally {
      queryClient.clear();
    }
  }, [queryClient]);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(getErrorMessage(error));
  }, []);

  const refreshProfile = useCallback(async () => {
    setReloadNonce((value) => value + 1);
  }, []);

  const applyProfile = useCallback((next: Profile) => {
    setProfile(next);
    setProfileError(null);
    setProfileLoadedFor(next.id);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      profileError,
      signIn,
      signUp,
      signOut,
      updatePassword,
      refreshProfile,
      applyProfile,
    }),
    [
      session,
      profile,
      loading,
      profileError,
      signIn,
      signUp,
      signOut,
      updatePassword,
      refreshProfile,
      applyProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
