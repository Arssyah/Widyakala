export type PpdbGender = 'L' | 'P';
export type PpdbStatus = 'submitted' | 'verified' | 'accepted' | 'rejected';
export type JobRoleType = 'guru' | 'staff' | 'lainnya';

export interface SchoolProfileItem {
  id: number;
  tagline: string | null;
  about: string | null;
  vision: string | null;
  mission: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  ppdbOpen: boolean;
  ppdbAcademicYear: string | null;
  ppdbInfo: string | null;
  updatedAt: string;
}

export interface PpdbApplicationItem {
  id: string;
  registrationCode: string;
  academicYearLabel: string;
  studentFullName: string;
  birthDate: string;
  gender: PpdbGender;
  previousSchool: string | null;
  guardianName: string;
  guardianPhone: string;
  address: string | null;
  status: PpdbStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface PublicPpdbStatusView {
  registrationCode: string;
  academicYearLabel: string;
  studentFullName: string;
  status: PpdbStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface JobVacancyItem {
  id: string;
  title: string;
  roleType: JobRoleType;
  employmentType: string;
  description: string;
  requirements: string | null;
  deadline: string | null;
  contactInfo: string | null;
  isOpen: boolean;
  createdAt: string;
}

export interface PublicSiteBundle {
  tenant: {
    name: string;
    levelCode: string;
    primaryColor: string;
    logoUrl: string | null;
  };
  profile: SchoolProfileItem;
  openJobs: JobVacancyItem[];
}
