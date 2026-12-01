export interface Member {
  id: number;
  firstName: string; // z tabeli users
  lastName: string; // z tabeli users
  cardNumber: string;
  email: string; // z tabeli users
  status: 'ACTIVE' | 'BLOCKED';
  activeLoans: number; // z tabeli wypozyczenia
  activeReservations: number; // z tabeli rezerwacje
  unpaidFinesAmount: string; // z tabeli kary
  createdAt: string;
}

export interface MemberDetails {
  id: number;
  //firstName: string;
  //lastName: string;
  //email: string;
  cardNumber: string;
  status: 'ACTIVE' | 'BLOCKED';
  //activeLoans: number;
  //activeReservations: number;
  //unpaidFinesAmount: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMemberInput {
  firstName: string;
  lastName: string;
  email: string;
  cardNumber: string;
}

export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: 'member' | 'admin' | 'librarian';
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export type UserResponse = Omit<User, 'password_hash'>;

export interface MemberImportRow {
  firstName: string;
  lastName: string;
  email: string;
  cardNumber: string;
  status: string;
}

export interface MemberImportError {
  row: number;
  email?: string;
  message: string;
}

export interface MemberImportResult {
  imported: number;
  failed: number;
  errors: MemberImportError[];
}