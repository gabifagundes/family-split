import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { LanguageCode } from '../types';
import { TRANSLATIONS } from './i18n';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
  path: string | null,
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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Verifique a configuração do Firebase — cliente offline.');
    }
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}

export function getFirebaseAuthErrorMessage(
  error: unknown,
  language: LanguageCode = 'pt',
): string {
  const e = TRANSLATIONS[language].auth.errors;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return e.invalidCredential;
    case 'auth/invalid-email':
      return e.invalidEmail;
    case 'auth/too-many-requests':
      return e.tooManyRequests;
    case 'auth/user-disabled':
      return e.userDisabled;
    case 'auth/network-request-failed':
      return e.networkFailed;
    case 'auth/operation-not-allowed':
      return e.operationNotAllowed;
    case 'auth/requires-recent-login':
      return e.requiresRecentLogin;
    case 'auth/weak-password':
      return e.weakPassword;
    default:
      return e.genericAuth;
  }
}

export function getFriendlyFirestoreError(
  error: unknown,
  language: LanguageCode = 'pt',
): string {
  const e = TRANSLATIONS[language].auth.errors;
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.toLowerCase().includes('quota exceeded')) {
    return e.quotaExceeded;
  }
  if (msg.toLowerCase().includes('missing or insufficient permissions')) {
    return e.permissionDenied;
  }
  if (msg.toLowerCase().includes('offline')) {
    return e.offline;
  }
  return e.genericSave;
}
