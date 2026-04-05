/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type View = 'chessboard' | 'clients' | 'contracts' | 'settings';

export type ClientType = 'physical' | 'legal';

export interface PhysicalClient {
  id: string;
  type: 'physical';
  firstName: string;
  lastName: string;
  middleName?: string;
  birthDate?: string;
  phone: string;
  email?: string;
  passportSeries: string;
  passportNumber: string;
  passportIssuedBy: string;
  passportIssueDate: string;
  registrationAddress: string;
  additionalInfo?: string;
  isBlacklisted: boolean;
  createdAt: string;
}

export interface LegalClient {
  id: string;
  type: 'legal';
  organizationName: string;
  inn: string;
  kpp?: string;
  ogrn?: string;
  legalAddress: string;
  contactPerson: string;
  phone: string;
  email?: string;
  bankName?: string;
  bankAccount?: string;
  corrAccount?: string;
  bik?: string;
  additionalInfo?: string;
  isBlacklisted: boolean;
  createdAt: string;
}

export type Client = PhysicalClient | LegalClient;

export type BaseType = 'chunga-changa' | 'golubaya-bukhta';

export type ContractStatus = 
  | 'pre_booking' 
  | 'signed_not_paid' 
  | 'partial_paid' 
  | 'paid' 
  | 'cancelled';

export interface Booking {
  id: string;
  contractId: string;
  objectId: string; // e.g., "house-1", "cottage-2"
  baseType: BaseType;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  type: 'main' | 'service'; // main object or additional service (bath/furako)
  price: number;
}

export interface Contract {
  id: string;
  number: string; // e.g., "ДГ221"
  clientId: string;
  baseType: BaseType;
  status: ContractStatus;
  totalAmount: number;
  prepayment: number;
  remainder: number;
  createdAt: string;
  dateSigned: string;
  nextReminderAt?: string;
  comment?: string;
  bookings: Booking[];
  guestsCount?: number;
}

export interface Settings {
  companyName: string;
  inn: string;
  address: string;
  phone: string;
  vatRate: number; // e.g., 0.05 for 5%
}

export interface ObjectDefinition {
  id: string;
  name: string;
  capacity?: number;
  baseType: BaseType;
  type: 'house' | 'cottage' | 'service';
}
