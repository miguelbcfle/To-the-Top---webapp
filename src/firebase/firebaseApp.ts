import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const YOUTUBE_OAUTH_SCOPE = 'https://www.googleapis.com/auth/youtube';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// In-memory YouTube OAuth access token only (never persisted in localStorage/sessionStorage)
let cachedYouTubeAccessToken: string | null = null;
const tokenListeners = new Set<(token: string | null) => void>();

function setCachedYouTubeToken(token: string | null) {
  cachedYouTubeAccessToken = token;
  for (const listener of tokenListeners) {
    listener(token);
  }
}

export function getYouTubeAccessToken(): string | null {
  return cachedYouTubeAccessToken;
}

export function clearYouTubeAccessToken(): void {
  setCachedYouTubeToken(null);
}

export function subscribeYouTubeToken(listener: (token: string | null) => void): () => void {
  tokenListeners.add(listener);
  listener(cachedYouTubeAccessToken);
  return () => {
    tokenListeners.delete(listener);
  };
}

function buildGoogleProvider(includeYouTubeScope: boolean): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  if (includeYouTubeScope) {
    provider.addScope(YOUTUBE_OAUTH_SCOPE);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export async function signInWithGoogle(includeYouTubeScope = true): Promise<{
  user: User;
  youtubeAccessToken: string | null;
}> {
  const provider = buildGoogleProvider(includeYouTubeScope);
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;
  if (includeYouTubeScope && accessToken) {
    setCachedYouTubeToken(accessToken);
  }
  return { user: result.user, youtubeAccessToken: accessToken };
}

export async function authorizeYouTubeExport(): Promise<string> {
  if (cachedYouTubeAccessToken) {
    return cachedYouTubeAccessToken;
  }
  const provider = new GoogleAuthProvider();
  provider.addScope(YOUTUBE_OAUTH_SCOPE);
  provider.setCustomParameters({ prompt: 'consent' });
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Google sign-in succeeded, but no YouTube access token was returned.');
  }
  setCachedYouTubeToken(token);
  return token;
}

export async function signOutGoogle(): Promise<void> {
  setCachedYouTubeToken(null);
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      setCachedYouTubeToken(null);
    }
    callback(user);
  });
}

// Validate Firestore connectivity at startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
