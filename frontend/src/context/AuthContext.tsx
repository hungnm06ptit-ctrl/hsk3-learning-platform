import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, onSnapshot, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { apiRequest } from '../api/client';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authModalOpen: boolean;
  authError: string;
  needsStandaloneBrowser: boolean;
  standaloneUrl: string;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  ensureSignedIn: () => Promise<User | null>;
  logout: () => Promise<void>;
  updateProfile: (payload: { displayName?: string; dailyGoal?: number }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function computeStandaloneUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

function areUsersEqual(a: User | null, b: User | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.uid === b.uid &&
    a.email === b.email &&
    a.photoURL === b.photoURL &&
    a.displayName === b.displayName &&
    a.dailyGoal === b.dailyGoal &&
    a.streakDays === b.streakDays &&
    a.lastStudyDate === b.lastStudyDate &&
    (a.createdAt ?? null) === (b.createdAt ?? null)
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState(false);

  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const standaloneUrl = typeof window !== 'undefined' ? computeStandaloneUrl() : '';

  const setUserIfChanged = useCallback((nextUser: User | null) => {
    setUser((prev) => (areUsersEqual(prev, nextUser) ? prev : nextUser));
  }, []);

  useEffect(() => {
    let profileUnsub: Unsubscribe | null = null;

    const authUnsub = onAuthStateChanged(auth, async (fbUser) => {
      profileUnsub?.();
      profileUnsub = null;

      if (!fbUser) {
        setUserIfChanged(null);
        setLoading(false);
        return;
      }

      const fallbackName =
        fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Học viên HSK 3');

      setUserIfChanged({
        uid: fbUser.uid,
        email: fbUser.email || '',
        photoURL: fbUser.photoURL || '',
        displayName: fallbackName,
        dailyGoal: 25,
        streakDays: 0,
        lastStudyDate: null,
      });

      // Ensure profile exists via verified backend and subscribe live via Firestore Web SDK
      try {
        const res = await apiRequest<{ user: User }>('/auth/me');
        setUserIfChanged(res.user);
      } catch {
        // Profile listener below will also hydrate once available
      }

      const profilePath = `user_profiles/${fbUser.uid}`;
      const profileRef = doc(db, 'user_profiles', fbUser.uid);
      profileUnsub = onSnapshot(
        profileRef,
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setUserIfChanged({
              uid: fbUser.uid,
              email: fbUser.email || '',
              photoURL: fbUser.photoURL || '',
              displayName: String(d.displayName || fallbackName),
              dailyGoal: Number(d.dailyGoal || 25),
              streakDays: Number(d.streakDays || 0),
              lastStudyDate: d.lastStudyDate || null,
              createdAt: d.createdAt || null,
            });
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, profilePath);
          } catch {
            // Surface structured error in console without crashing UI
          }
        }
      );

      setLoading(false);
    });

    return () => {
      profileUnsub?.();
      authUnsub();
    };
  }, [setUserIfChanged]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError('');
    const currentUrl = new URL(window.location.href);
    if (currentUrl.hostname === '127.0.0.1') {
      currentUrl.hostname = 'localhost';
      window.location.replace(currentUrl.toString());
      return null;
    }

    if (isEmbedded) {
      setNeedsStandaloneBrowser(true);
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const fallbackName =
        fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Học viên HSK 3');
      const signedUser: User = {
        uid: fbUser.uid,
        email: fbUser.email || '',
        photoURL: fbUser.photoURL || '',
        displayName: fallbackName,
        dailyGoal: 25,
        streakDays: 0,
        lastStudyDate: null,
      };
      setUser(signedUser);
      setAuthModalOpen(false);
      setNeedsStandaloneBrowser(false);
      return signedUser;
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: string }).code) : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setNeedsStandaloneBrowser(true);
        setAuthError(
          code === 'auth/unauthorized-domain'
            ? 'Tên miền đang được kích hoạt xác thực Google. Vui lòng mở trên trình duyệt độc lập hoặc tải lại sau ít giây.'
            : 'Trình duyệt đã chặn hoặc đóng cửa sổ đăng nhập Google. Bạn có thể mở trang trên tab trình duyệt độc lập để đăng nhập.'
        );
      } else {
        setAuthError('Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại.');
      }
      setAuthModalOpen(true);
      return null;
    }
  }, [isEmbedded]);

  const ensureSignedIn = useCallback(async (): Promise<User | null> => {
    if (auth.currentUser && user) return user;
    return signInWithGoogle();
  }, [user, signInWithGoogle]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: { displayName?: string; dailyGoal?: number }) => {
      const activeUser = auth.currentUser ? user : await signInWithGoogle();
      if (!auth.currentUser || !activeUser) return;

      const uid = auth.currentUser.uid;
      const profilePath = `user_profiles/${uid}`;
      const nextDisplayName = (payload.displayName ?? activeUser.displayName).trim().slice(0, 80);
      const nextGoal = payload.dailyGoal ?? activeUser.dailyGoal;

      try {
        await updateDoc(doc(db, 'user_profiles', uid), {
          displayName: nextDisplayName,
          dailyGoal: nextGoal,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, profilePath);
      }

      setUser((prev) =>
        prev ? { ...prev, displayName: nextDisplayName, dailyGoal: nextGoal } : prev
      );
    },
    [user, signInWithGoogle]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authModalOpen,
        authError,
        needsStandaloneBrowser: needsStandaloneBrowser || isEmbedded,
        standaloneUrl,
        openAuthModal: () => {
          setAuthError('');
          setAuthModalOpen(true);
        },
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        ensureSignedIn,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
