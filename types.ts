// Status Enums
export enum MissionStatus {
  PENDING = 'En attente',
  DEPOSIT_PAID = 'Acompte payé',
  IN_PROGRESS = 'En cours',
  BALANCE_PAID = 'Solde payé',
  COMPLETED = 'Terminée',
  CANCELLED = 'Annulée'
}

export enum PaymentStatus {
  PENDING = 'En attente',
  PROCESSING = 'En cours',
  CONFIRMED = 'Confirmé',
  FAILED = 'Échoué'
}

export enum PaymentType {
  DEPOSIT = 'Acompte',
  BALANCE = 'Solde'
}

// Data Models
export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  address: string;
  createdAt: number; // Timestamp
}

export interface Mission {
  id: string;
  clientId: string;
  title: string;
  description: string;
  totalPrice: number;
  depositAmount: number; // 60%
  balanceAmount: number; // 40%
  status: MissionStatus;
  startDate: string;
  endDate: string;
  createdAt: number;
  updatedAt: number;
}

export interface Payment {
  id: string;
  missionId: string;
  clientId: string;
  type: PaymentType;
  amount: number;
  url: string;
  status: PaymentStatus;
  kkiaPayTransactionId?: string;
  createdAt: number;
  paidAt?: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // FAC-2026-0001
  paymentId: string;
  clientId: string;
  missionId: string;
  pdfUrl: string;
  generatedAt: number;
  amount: number;
  isDownloaded: boolean;
}