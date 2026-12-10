export type BookAcquisitionType = 'lama' | 'baru';
export type BookLoanStatus = 'borrowed' | 'returned';

export interface LibraryBookItem {
  id: string;
  code: string;
  isbn: string | null;
  title: string;
  author: string | null;
  publisher: string | null;
  publishYear: number | null;
  category: string;
  acquisitionType: BookAcquisitionType;
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string | null;
  createdAt: string;
}

export interface BookLoanItem {
  id: string;
  bookId: string;
  bookCode: string;
  bookTitle: string;
  borrowerUserId: string;
  borrowerLoginId: string;
  borrowerName: string;
  borrowedOn: string;
  dueOn: string;
  returnedOn: string | null;
  status: BookLoanStatus;
  isOverdue: boolean;
  notes: string | null;
}

export interface ReadingLogItem {
  id: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  bookId: string | null;
  bookTitle: string;
  readOn: string;
  summary: string | null;
}
