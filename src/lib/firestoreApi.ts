import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  isLanguageCode,
  type Bill,
  type BillCategory,
  type Family,
  type FamilyRole,
  type LanguageCode,
  type ParticipationMode,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function toDate(value: unknown): Date | null {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  return null;
}

function makeDocId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export async function checkUserAccess(uid: string): Promise<{
  isAdminDoc: boolean;
  memberFamilyId: string | null;
  userLanguage: LanguageCode | null;
}> {
  let isAdminDoc = false;
  let memberFamilyId: string | null = null;
  let userLanguage: LanguageCode | null = null;

  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    isAdminDoc = adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
  }

  try {
    const memberSnap = await getDoc(doc(db, 'members', uid));
    if (memberSnap.exists()) {
      const data = memberSnap.data();
      memberFamilyId = typeof data.familyId === 'string' ? data.familyId : null;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `members/${uid}`);
  }

  try {
    const infoSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (infoSnap.exists()) {
      const lang = infoSnap.data()?.language;
      if (isLanguageCode(lang)) {
        userLanguage = lang;
      }
    }
  } catch {
    // Non-blocking fallback when private info doc doesn't exist yet
  }

  return { isAdminDoc, memberFamilyId, userLanguage };
}

export async function syncPrivateUserInfo(
  uid: string,
  email: string,
  defaultLanguage: LanguageCode = 'pt',
): Promise<LanguageCode> {
  const path = `users/${uid}/private/info`;
  try {
    const ref = doc(db, 'users', uid, 'private', 'info');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        email: email.slice(0, 160),
        language: defaultLanguage,
        updatedAt: serverTimestamp(),
      });
      return defaultLanguage;
    }
    const data = snap.data();
    const existingLang = isLanguageCode(data?.language) ? data.language : null;
    const updates: Record<string, unknown> = {};
    if (data?.email !== email) {
      updates.email = email.slice(0, 160);
    }
    if (!existingLang) {
      updates.language = defaultLanguage;
    }
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = serverTimestamp();
      await updateDoc(ref, updates);
    }
    return existingLang ?? defaultLanguage;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserLanguage(
  uid: string,
  email: string | null,
  language: LanguageCode,
  ownedFamilyId?: string | null,
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    const ref = doc(db, 'users', uid, 'private', 'info');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        language,
        updatedAt: serverTimestamp(),
      });
    } else if (email) {
      await setDoc(ref, {
        uid,
        email: email.slice(0, 160),
        language,
        updatedAt: serverTimestamp(),
      });
    }

    if (ownedFamilyId) {
      await updateDoc(doc(db, 'families', ownedFamilyId), {
        language,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeFamilies(
  isAdmin: boolean,
  onData: (families: Family[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'families';
  const q = isAdmin
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('active', '==', true), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Family[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          adultName: String(data.adultName ?? ''),
          kidsCount: Number(data.kidsCount ?? 0),
          ownerUid: String(data.ownerUid ?? ''),
          role: data.role === 'admin' ? 'admin' : 'member',
          active: Boolean(data.active),
          language: isLanguageCode(data.language) ? data.language : 'pt',
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeBills(
  onData: (bills: Bill[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'bills';
  const q = query(
    collection(db, path),
    where('type', 'in', ['expense', 'settlement']),
    limit(250),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Bill[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          category: (data.category as BillCategory) ?? 'outros',
          amountCents: Number(data.amountCents ?? 0),
          type: data.type === 'settlement' ? 'settlement' : 'expense',
          paidByFamilyId: String(data.paidByFamilyId ?? ''),
          toFamilyId: String(data.toFamilyId ?? ''),
          date: String(data.date ?? ''),
          monthKey: String(data.monthKey ?? ''),
          participants: (data.participants as Record<string, ParticipationMode>) ?? {},
          sharesByFamily: (data.sharesByFamily as Record<string, number>) ?? {},
          notes: String(data.notes ?? ''),
          createdByUid: String(data.createdByUid ?? ''),
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      });
      items.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        const bt = b.createdAt?.getTime() ?? 0;
        const at = a.createdAt?.getTime() ?? 0;
        return bt - at;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export interface SaveFamilyInput {
  name: string;
  adultName: string;
  kidsCount: number;
  ownerUid: string;
  role: FamilyRole;
  active: boolean;
  language: LanguageCode;
}

export async function createFamily(input: SaveFamilyInput): Promise<string> {
  const familyId = makeDocId('fam');
  const path = `families/${familyId}`;
  try {
    await setDoc(doc(db, 'families', familyId), {
      name: input.name.trim(),
      adultName: input.adultName.trim(),
      kidsCount: input.kidsCount,
      ownerUid: input.ownerUid.trim(),
      role: input.role,
      active: input.active,
      language: input.language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const trimmedUid = input.ownerUid.trim();
    if (trimmedUid) {
      await setDoc(doc(db, 'members', trimmedUid), {
        uid: trimmedUid,
        familyId,
        createdAt: serverTimestamp(),
      });
      if (input.role === 'admin') {
        await setDoc(doc(db, 'admins', trimmedUid), {
          uid: trimmedUid,
          createdAt: serverTimestamp(),
        });
      }
      try {
        const infoRef = doc(db, 'users', trimmedUid, 'private', 'info');
        const infoSnap = await getDoc(infoRef);
        if (infoSnap.exists()) {
          await updateDoc(infoRef, {
            language: input.language,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // User info doc may not exist until their first sign-in
      }
    }

    return familyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFamilyAdmin(familyId: string, input: SaveFamilyInput): Promise<void> {
  const path = `families/${familyId}`;
  try {
    await updateDoc(doc(db, 'families', familyId), {
      name: input.name.trim(),
      adultName: input.adultName.trim(),
      kidsCount: input.kidsCount,
      ownerUid: input.ownerUid.trim(),
      role: input.role,
      active: input.active,
      language: input.language,
      updatedAt: serverTimestamp(),
    });

    const trimmedUid = input.ownerUid.trim();
    if (trimmedUid) {
      const memberRef = doc(db, 'members', trimmedUid);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        await setDoc(memberRef, {
          uid: trimmedUid,
          familyId,
          createdAt: serverTimestamp(),
        });
      } else if (memberSnap.data()?.familyId !== familyId) {
        await updateDoc(memberRef, { familyId });
      }

      const adminRef = doc(db, 'admins', trimmedUid);
      const adminSnap = await getDoc(adminRef);
      if (input.role === 'admin' && !adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: trimmedUid,
          createdAt: serverTimestamp(),
        });
      } else if (
        input.role !== 'admin' &&
        adminSnap.exists() &&
        trimmedUid !== auth.currentUser?.uid
      ) {
        await deleteDoc(adminRef);
      }

      try {
        const infoRef = doc(db, 'users', trimmedUid, 'private', 'info');
        const infoSnap = await getDoc(infoRef);
        if (infoSnap.exists()) {
          await updateDoc(infoRef, {
            language: input.language,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // User info doc may not exist until their first sign-in
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFamilyRecord(familyId: string): Promise<void> {
  const path = `families/${familyId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SaveExpenseInput {
  title: string;
  category: Exclude<BillCategory, 'acerto'>;
  amountCents: number;
  paidByFamilyId: string;
  date: string;
  participants: Record<string, ParticipationMode>;
  sharesByFamily: Record<string, number>;
  notes: string;
}

export async function createExpense(input: SaveExpenseInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Usuário não autenticado.');

  const billId = makeDocId('bill');
  const path = `bills/${billId}`;
  try {
    await setDoc(doc(db, 'bills', billId), {
      title: input.title.trim(),
      category: input.category,
      amountCents: input.amountCents,
      type: 'expense',
      paidByFamilyId: input.paidByFamilyId,
      toFamilyId: '',
      date: input.date,
      monthKey: input.date.slice(0, 7),
      participants: input.participants,
      sharesByFamily: input.sharesByFamily,
      notes: input.notes.trim(),
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return billId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(billId: string, input: SaveExpenseInput): Promise<void> {
  const path = `bills/${billId}`;
  try {
    await updateDoc(doc(db, 'bills', billId), {
      title: input.title.trim(),
      category: input.category,
      amountCents: input.amountCents,
      type: 'expense',
      paidByFamilyId: input.paidByFamilyId,
      toFamilyId: '',
      date: input.date,
      monthKey: input.date.slice(0, 7),
      participants: input.participants,
      sharesByFamily: input.sharesByFamily,
      notes: input.notes.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateSettlementInput {
  fromFamilyId: string;
  fromFamilyName: string;
  toFamilyId: string;
  toFamilyName: string;
  amountCents: number;
  date: string;
  notes: string;
}

export async function createSettlement(input: CreateSettlementInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Usuário não autenticado.');

  const billId = makeDocId('pay');
  const path = `bills/${billId}`;
  try {
    await setDoc(doc(db, 'bills', billId), {
      title: `Acerto: ${input.fromFamilyName} → ${input.toFamilyName}`.slice(0, 100),
      category: 'acerto',
      amountCents: input.amountCents,
      type: 'settlement',
      paidByFamilyId: input.fromFamilyId,
      toFamilyId: input.toFamilyId,
      date: input.date,
      monthKey: input.date.slice(0, 7),
      participants: {},
      sharesByFamily: {},
      notes: input.notes.trim(),
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return billId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBillRecord(billId: string): Promise<void> {
  const path = `bills/${billId}`;
  try {
    await deleteDoc(doc(db, 'bills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
