import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// === STRUCTURED ERROR HANDLING (MANDATORY) ===
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// === STARTUP CONNECTION CHECK ===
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

// === BLUEPRINT-SYNCHRONIZED VALIDATION & TYPES ===
export const HANDLE_PATTERN = /^[a-zA-Z0-9_\- ]+$/;
export const FIGHTER_ID_PATTERN = /^[a-z0-9_]+$/;
export const ROOM_CODE_PATTERN = /^[A-Z0-9]+$/;

export interface FighterProfile {
  uid: string;
  handle: string;
  favoriteFighterId: string;
  wins: number;
  losses: number;
  matchesPlayed: number;
  rating: number;
  isPublic: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OnlineMatchRecord {
  id: string;
  uid: string;
  playerHandle: string;
  opponentHandle: string;
  playerFighterId: string;
  opponentFighterId: string;
  stageId: string;
  outcome: 'win' | 'loss';
  roundsFor: number;
  roundsAgainst: number;
  roomCode: string;
  createdAt?: Timestamp | null;
}

export function sanitizeHandle(raw: string, fallback = 'SoulReaper'): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  if (cleaned.length >= 2 && HANDLE_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

export function sanitizeIdToken(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
  if (cleaned.length >= 2 && FIGHTER_ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

export function sanitizeRoomCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  return cleaned.length >= 4 && ROOM_CODE_PATTERN.test(cleaned) ? cleaned : 'ARENA';
}

// === AUTHENTICATION (GOOGLE POPUP LOGIN) ===
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

// === PROFILE & PRIVATE ACCOUNT PROVISIONING ===
export async function ensurePlayerProfile(user: User): Promise<FighterProfile> {
  const uid = user.uid;
  const profilePath = `profiles/${uid}`;
  const accountPath = `accounts/${uid}`;

  // 1. Ensure private PII account record exists (owner-only)
  if (user.email && user.emailVerified) {
    try {
      const accRef = doc(db, 'accounts', uid);
      const accSnap = await getDoc(accRef);
      if (!accSnap.exists()) {
        await setDoc(accRef, {
          uid,
          email: user.email.slice(0, 254),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (accSnap.data().email !== user.email) {
        await updateDoc(accRef, {
          email: user.email.slice(0, 254),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, accountPath);
    }
  }

  // 2. Load or initialize public PII-free fighter profile
  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'profiles', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (existingSnap.exists()) {
    return existingSnap.data() as FighterProfile;
  }

  const defaultHandle = sanitizeHandle(
    user.displayName || user.email?.split('@')[0] || `Fighter_${uid.slice(0, 4)}`,
    'SoulReaper'
  );

  const newProfilePayload = {
    uid,
    handle: defaultHandle,
    favoriteFighterId: 'ichigo',
    wins: 0,
    losses: 0,
    matchesPlayed: 0,
    rating: 1000,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'profiles', uid), newProfilePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, profilePath);
  }

  return {
    uid,
    handle: defaultHandle,
    favoriteFighterId: 'ichigo',
    wins: 0,
    losses: 0,
    matchesPlayed: 0,
    rating: 1000,
    isPublic: true,
    createdAt: null,
    updatedAt: null,
  };
}

export async function updatePlayerProfile(
  uid: string,
  handleInput: string,
  favoriteFighterIdInput: string
): Promise<{ handle: string; favoriteFighterId: string }> {
  const handle = sanitizeHandle(handleInput);
  const favoriteFighterId = sanitizeIdToken(favoriteFighterIdInput, 'ichigo');
  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      handle,
      favoriteFighterId,
      updatedAt: serverTimestamp(),
    });
    return { handle, favoriteFighterId };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordOnlineMatchResult(params: {
  profile: FighterProfile;
  opponentHandle: string;
  playerFighterId: string;
  opponentFighterId: string;
  stageId: string;
  outcome: 'win' | 'loss';
  roundsFor: number;
  roundsAgainst: number;
  roomCode: string;
}): Promise<FighterProfile> {
  const { profile, outcome } = params;
  const uid = profile.uid;
  const matchId = `${uid.slice(0, 12)}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const delta = outcome === 'win' ? 25 : -20;
  const nextWins = profile.wins + (outcome === 'win' ? 1 : 0);
  const nextLosses = profile.losses + (outcome === 'loss' ? 1 : 0);
  const nextMatchesPlayed = nextWins + nextLosses;
  const nextRating = Math.max(100, Math.min(5000, profile.rating + delta));

  const batch = writeBatch(db);
  batch.set(doc(db, 'matches', matchId), {
    uid,
    playerHandle: sanitizeHandle(profile.handle),
    opponentHandle: sanitizeHandle(params.opponentHandle, 'Rival'),
    playerFighterId: sanitizeIdToken(params.playerFighterId, 'ichigo'),
    opponentFighterId: sanitizeIdToken(params.opponentFighterId, 'ulquiorra'),
    stageId: sanitizeIdToken(params.stageId, 'seireitei'),
    outcome,
    roundsFor: Math.max(0, Math.min(5, Math.floor(params.roundsFor))),
    roundsAgainst: Math.max(0, Math.min(5, Math.floor(params.roundsAgainst))),
    roomCode: sanitizeRoomCode(params.roomCode),
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'profiles', uid), {
    wins: nextWins,
    losses: nextLosses,
    matchesPlayed: nextMatchesPlayed,
    rating: nextRating,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}`);
  }

  return {
    ...profile,
    wins: nextWins,
    losses: nextLosses,
    matchesPlayed: nextMatchesPlayed,
    rating: nextRating,
  };
}

export async function fetchOnlineLeaderboard(): Promise<FighterProfile[]> {
  if (!auth.currentUser) return [];
  const path = 'profiles';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    const list: FighterProfile[] = snap.docs.map((d) => d.data() as FighterProfile);
    list.sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.handle.localeCompare(b.handle));
    return list.slice(0, 10);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPlayerMatchHistory(uid: string): Promise<OnlineMatchRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'matches';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(15));
    const snap = await getDocs(q);
    const list: OnlineMatchRecord[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OnlineMatchRecord, 'id'>),
    }));
    list.sort((a, b) => {
      const ta = a.createdAt ? a.createdAt.toMillis() : 0;
      const tb = b.createdAt ? b.createdAt.toMillis() : 0;
      return tb - ta;
    });
    return list.slice(0, 8);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
