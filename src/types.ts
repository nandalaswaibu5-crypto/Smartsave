import type { Timestamp } from 'firebase/firestore';

export type TransactionType = 'deposit' | 'withdrawal';
export type TransactionStatus = 'pending' | 'completed' | 'rejected';
export type LoanStatus = 'pending' | 'approved' | 'declined' | 'repaid';

export interface GroupMeta {
  memberCount: number;
  maxMembers: number;
  totalPool: number;
  updatedAt?: Timestamp;
}

export interface MemberProfile {
  uid: string;
  memberCode: string;
  fullName: string;
  age: number;
  balance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MemberPrivateSecurity {
  uid: string;
  phone: string;
  pinHash: string;
  pinSalt: string;
  updatedAt?: Timestamp;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  memberCode: string;
  memberName: string;
  type: TransactionType;
  amount: number;
  charge: number;
  netAmount: number;
  reference: string;
  status: TransactionStatus;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LoanRequest {
  id: string;
  userId: string;
  memberCode: string;
  memberName: string;
  requestedAmount: number;
  repayTerm: string;
  message: string;
  status: LoanStatus;
  adminReply: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ActiveTab = 'overview' | 'transact' | 'loans' | 'history' | 'admin';
