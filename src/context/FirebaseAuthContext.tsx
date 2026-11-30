import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { BLUEPRINT_CONSTRAINTS } from '../utils/firebaseValidation';

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  profileSynced: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  ensureAccountProfile: (account: User) => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileSynced, setProfileSynced] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const ensureAccountProfile = useCallback(async (account: User) => {
    const profilePath = `users/${account.uid}`;
    const privatePath = `users/${account.uid}/private/info`;
    const userRef = doc(db, 'users', account.uid);
    const privateRef = doc(db, 'users', account.uid, 'private', 'info');

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    const displayName = (
      account.displayName ||
      account.email?.split('@')[0] ||
      'Rental Partner'
    )
      .trim()
      .slice(0, BLUEPRINT_CONSTRAINTS.maxDisplayNameLength);

    const photoUrl =
      account.photoURL &&
      account.photoURL.length <= BLUEPRINT_CONSTRAINTS.maxPhotoUrlLength
        ? account.photoURL
        : undefined;

    const batch = writeBatch(db);
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) {
        updatePayload.photoUrl = photoUrl;
      }
      batch.update(userRef, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        uid: account.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) {
        createPayload.photoUrl = photoUrl;
      }
      batch.set(userRef, createPayload);
    }

    if (account.email) {
      batch.set(privateRef, {
        uid: account.uid,
        email: account.email.slice(0, 254),
        emailVerified: Boolean(account.emailVerified),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      setProfileSynced(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${profilePath} & ${privatePath}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfileSynced(false);
        return;
      }

      if (nextUser.emailVerified) {
        try {
          await ensureAccountProfile(nextUser);
        } catch (err) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to sync account profile.'
          );
        }
      }
    });

    return () => unsubscribe();
  }, [ensureAccountProfile]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user?.emailVerified) {
        await ensureAccountProfile(result.user);
      }
      return result.user;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked. Allow popups for this site and try again.');
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Google sign-in failed. Please try again.'
        );
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [ensureAccountProfile]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfileSynced(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        authReady,
        profileSynced,
        signingIn,
        authError,
        signInWithGoogle,
        signOutUser,
        ensureAccountProfile,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
};

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
