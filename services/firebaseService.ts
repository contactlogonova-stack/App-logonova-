import { db, functions } from '../lib/firebase';
import { 
  collection, doc, getDocs, getDoc, addDoc, updateDoc, 
  query, where, orderBy, deleteDoc, Timestamp 
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Client, Mission, Payment, Invoice, MissionStatus, PaymentStatus, PaymentType } from '../types';

const CLIENTS_COLLECTION = 'clients';
const MISSIONS_COLLECTION = 'missions';
const PAYMENTS_COLLECTION = 'paiements';
const INVOICES_COLLECTION = 'factures';

// Helpers
const convertDoc = <T>(docSnap: any): T => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    createdAt: data.createdAt?.toMillis() || Date.now(),
    updatedAt: data.updatedAt?.toMillis() || Date.now(),
    paidAt: data.paidAt?.toMillis(),
    dateDebut: data.dateDebut?.toMillis(),
    dateFin: data.dateFin?.toMillis(),
  } as T;
};

export const FirebaseService = {
  // --- Clients ---
  getClients: async (): Promise<Client[]> => {
    const q = query(collection(db, CLIENTS_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => convertDoc<Client>(doc));
  },

  addClient: async (data: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
    const docRef = await addDoc(collection(db, CLIENTS_COLLECTION), {
      ...data,
      createdAt: Timestamp.now()
    });
    return { id: docRef.id, ...data, createdAt: Date.now() };
  },

  // --- Missions ---
  getMissions: async (): Promise<Mission[]> => {
    const q = query(collection(db, MISSIONS_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => convertDoc<Mission>(doc));
  },

  createMission: async (data: Omit<Mission, 'id' | 'createdAt' | 'updatedAt' | 'depositAmount' | 'balanceAmount' | 'status'>): Promise<{ mission: Mission, payment: Payment }> => {
    const depositAmount = data.totalPrice * 0.6;
    const balanceAmount = data.totalPrice * 0.4;
    
    // 1. Create Mission
    const missionData = {
      ...data,
      depositAmount,
      balanceAmount,
      status: MissionStatus.PENDING,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };
    
    const missionRef = await addDoc(collection(db, MISSIONS_COLLECTION), missionData);
    const newMission = { id: missionRef.id, ...missionData, createdAt: Date.now(), updatedAt: Date.now() } as Mission;

    // 2. Call Cloud Function to generate Payment Link (Secured)
    // Note: In a real deploy, this calls the backend. Here we simulate client-side creation for demo if function fails
    try {
        const generateLink = httpsCallable(functions, 'generatePaymentLink');
        const result = await generateLink({ 
            missionId: newMission.id, 
            clientId: newMission.clientId,
            type: PaymentType.DEPOSIT,
            amount: depositAmount
        });
        return { mission: newMission, payment: result.data as Payment };
    } catch (e) {
        // Fallback: Create locally (Less secure, but works for prototype without deployed functions)
        console.warn("Cloud function failed, creating locally", e);
        const paymentRef = await addDoc(collection(db, PAYMENTS_COLLECTION), {
            missionId: newMission.id,
            clientId: newMission.clientId,
            type: PaymentType.DEPOSIT,
            amount: depositAmount,
            status: PaymentStatus.PENDING,
            createdAt: Timestamp.now(),
            url: `${window.location.origin}/#/payment/temp_${Date.now()}` // Will need update with ID
        });
        // Update URL with ID
        const finalUrl = `${window.location.origin}/#/payment/${paymentRef.id}`;
        await updateDoc(paymentRef, { url: finalUrl, paymentId: paymentRef.id });
        
        return { 
            mission: newMission, 
            payment: { 
                id: paymentRef.id, 
                missionId: newMission.id, 
                clientId: newMission.clientId, 
                type: PaymentType.DEPOSIT, 
                amount: depositAmount, 
                url: finalUrl, 
                status: PaymentStatus.PENDING, 
                createdAt: Date.now() 
            } 
        };
    }
  },

  updateMissionStatus: async (id: string, status: MissionStatus) => {
    const docRef = doc(db, MISSIONS_COLLECTION, id);
    await updateDoc(docRef, { 
      status, 
      updatedAt: Timestamp.now() 
    });
  },

  // --- Payments ---
  getPayments: async (): Promise<Payment[]> => {
    const q = query(collection(db, PAYMENTS_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => convertDoc<Payment>(doc));
  },

  getPaymentById: async (id: string): Promise<Payment | undefined> => {
    const docRef = doc(db, PAYMENTS_COLLECTION, id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return convertDoc<Payment>(docSnap);
    }
    return undefined;
  },

  generateBalancePayment: async (missionId: string): Promise<Payment> => {
    const missionRef = doc(db, MISSIONS_COLLECTION, missionId);
    const missionSnap = await getDoc(missionRef);
    if (!missionSnap.exists()) throw new Error("Mission not found");
    const mission = missionSnap.data() as Mission;

    // Call Cloud Function preferred
    const paymentRef = await addDoc(collection(db, PAYMENTS_COLLECTION), {
        missionId,
        clientId: mission.clientId,
        type: PaymentType.BALANCE,
        amount: mission.balanceAmount,
        status: PaymentStatus.PENDING,
        createdAt: Timestamp.now(),
        // Placeholder, updated below
        url: '' 
    });

    const finalUrl = `${window.location.origin}/#/payment/${paymentRef.id}`;
    await updateDoc(paymentRef, { url: finalUrl, paymentId: paymentRef.id });

    return {
        id: paymentRef.id,
        missionId,
        clientId: mission.clientId,
        type: PaymentType.BALANCE,
        amount: mission.balanceAmount,
        url: finalUrl,
        status: PaymentStatus.PENDING,
        createdAt: Date.now()
    };
  },

  // Called by Public Page to check status (Polling)
  subscribeToPayment: (id: string, callback: (payment: Payment) => void) => {
      // In real code, use onSnapshot. For now, simple poll logic in component is safer.
      return doc(db, PAYMENTS_COLLECTION, id);
  }
};