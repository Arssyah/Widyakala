export type LetterDirection = 'outgoing' | 'incoming';
export type LetterStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'archived';

export interface LetterTemplateItem {
  id: string;
  code: string;
  name: string;
  category: string;
  numberPrefix: string;
  bodyTemplate: string;
  isActive: boolean;
  createdAt: string;
}

export interface LetterItem {
  id: string;
  letterNumber: string;
  templateId: string | null;
  direction: LetterDirection;
  subject: string;
  recipient: string;
  letterDate: string;
  renderedBody: string;
  status: LetterStatus;
  approvalNote: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface DocumentArchiveItem {
  id: string;
  letterId: string | null;
  archiveCode: string;
  title: string;
  category: string;
  documentDate: string;
  retentionYears: number;
  retentionUntil: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  sha256Checksum: string;
  notes: string | null;
  createdAt: string;
}
