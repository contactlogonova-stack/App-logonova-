import { Client, Mission, Payment, Invoice, MissionStatus, PaymentStatus, PaymentType } from '../types';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// Initial Data (Simulating a database)
let clients: Client[] = [
  {
    id: 'c1',
    fullName: 'Jean Dupont',
    email: 'jean.dupont@example.com',
    phone: '+229 97 00 00 00',
    companyName: 'Dupont Import-Export',
    address: 'Cotonou, Bénin',
    createdAt: Date.now() - 10000000,
  }
];

let missions: Mission[] = [
  {
    id: 'm1',
    clientId: 'c1',
    title: 'Refonte Site E-commerce',
    description: 'Refonte complète du site sous Shopify avec intégration paiement.',
    totalPrice: 500000,
    depositAmount: 300000,
    balanceAmount: 200000,
    status: MissionStatus.DEPOSIT_PAID,
    startDate: '2025-02-01',
    endDate: '2025-03-01',
    createdAt: Date.now() - 5000000,
    updatedAt: Date.now() - 5000000,
  }
];

let payments: Payment[] = [
  {
    id: 'p1',
    missionId: 'm1',
    clientId: 'c1',
    type: PaymentType.DEPOSIT,
    amount: 300000,
    url: `${window.location.origin}/#/payment/p1`,
    status: PaymentStatus.CONFIRMED,
    kkiaPayTransactionId: 'kkiapay_tx_12345',
    createdAt: Date.now() - 5000000,
    paidAt: Date.now() - 4000000,
  }
];

let invoices: Invoice[] = [
    {
        id: 'i1',
        invoiceNumber: 'FAC-2026-0001',
        paymentId: 'p1',
        clientId: 'c1',
        missionId: 'm1',
        pdfUrl: '#',
        generatedAt: Date.now() - 4000000,
        amount: 300000,
        isDownloaded: false
    }
];

// Service Methods
export const DataService = {
  // Clients
  getClients: async (): Promise<Client[]> => [...clients],
  
  addClient: async (data: Omit<Client, 'id' | 'createdAt'>): Promise<Client> => {
    const newClient: Client = {
      ...data,
      id: generateId(),
      createdAt: Date.now(),
    };
    clients.push(newClient);
    return newClient;
  },

  // Missions
  getMissions: async (): Promise<Mission[]> => [...missions],
  
  createMission: async (data: Omit<Mission, 'id' | 'createdAt' | 'updatedAt' | 'depositAmount' | 'balanceAmount' | 'status'>): Promise<{ mission: Mission, payment: Payment }> => {
    const depositAmount = data.totalPrice * 0.6;
    const balanceAmount = data.totalPrice * 0.4;
    
    const newMission: Mission = {
      ...data,
      id: generateId(),
      depositAmount,
      balanceAmount,
      status: MissionStatus.PENDING,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    missions.push(newMission);

    // Auto-generate Deposit Payment
    const paymentId = generateId();
    const newPayment: Payment = {
      id: paymentId,
      missionId: newMission.id,
      clientId: newMission.clientId,
      type: PaymentType.DEPOSIT,
      amount: depositAmount,
      url: `${window.location.origin}/#/payment/${paymentId}`,
      status: PaymentStatus.PENDING,
      createdAt: Date.now(),
    };
    payments.push(newPayment);

    return { mission: newMission, payment: newPayment };
  },

  updateMissionStatus: async (id: string, status: MissionStatus) => {
    const idx = missions.findIndex(m => m.id === id);
    if (idx !== -1) {
      missions[idx] = { ...missions[idx], status, updatedAt: Date.now() };
    }
  },

  // Payments
  getPayments: async (): Promise<Payment[]> => [...payments],
  
  getPaymentById: async (id: string): Promise<Payment | undefined> => {
    return payments.find(p => p.id === id);
  },

  generateBalancePayment: async (missionId: string): Promise<Payment> => {
    const mission = missions.find(m => m.id === missionId);
    if (!mission) throw new Error("Mission not found");

    const paymentId = generateId();
    const newPayment: Payment = {
      id: paymentId,
      missionId: mission.id,
      clientId: mission.clientId,
      type: PaymentType.BALANCE,
      amount: mission.balanceAmount,
      url: `${window.location.origin}/#/payment/${paymentId}`,
      status: PaymentStatus.PENDING,
      createdAt: Date.now(),
    };
    payments.push(newPayment);
    return newPayment;
  },

  // Simulate Webhook / Payment Confirmation
  confirmPayment: async (paymentId: string, transactionId: string): Promise<Invoice> => {
    const pIdx = payments.findIndex(p => p.id === paymentId);
    if (pIdx === -1) throw new Error("Payment not found");

    const payment = payments[pIdx];
    payments[pIdx] = {
      ...payment,
      status: PaymentStatus.CONFIRMED,
      paidAt: Date.now(),
      kkiaPayTransactionId: transactionId
    };

    // Update Mission Status
    const mIdx = missions.findIndex(m => m.id === payment.missionId);
    if (mIdx !== -1) {
      const newStatus = payment.type === PaymentType.DEPOSIT ? MissionStatus.DEPOSIT_PAID : MissionStatus.BALANCE_PAID;
      missions[mIdx] = { ...missions[mIdx], status: newStatus, updatedAt: Date.now() };
    }

    // Generate Invoice
    const invoice: Invoice = {
      id: generateId(),
      invoiceNumber: `FAC-2026-${String(invoices.length + 1).padStart(4, '0')}`,
      paymentId: payment.id,
      clientId: payment.clientId,
      missionId: payment.missionId,
      pdfUrl: '#', // In a real app, this would be a Storage URL
      generatedAt: Date.now(),
      amount: payment.amount,
      isDownloaded: false
    };
    invoices.push(invoice);
    return invoice;
  },

  getInvoices: async (): Promise<Invoice[]> => [...invoices],

  getInvoiceByPaymentId: async (paymentId: string): Promise<Invoice | undefined> => {
    return invoices.find(i => i.paymentId === paymentId);
  }
};