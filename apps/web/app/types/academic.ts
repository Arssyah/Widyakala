export interface SemesterItem {
  id: string;
  academicYearId: string;
  name: string;
  isActive: boolean;
}

export interface AcademicYearItem {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
  semesters: SemesterItem[];
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  levelCode: string;
}

export interface TeacherOption {
  id: string;
  loginId: string;
  fullName: string;
}

export interface SchoolClassItem {
  id: string;
  academicYearId: string;
  academicYearName: string;
  name: string;
  levelCode: string;
  gradeNumber: number;
  homeroomTeacherId: string | null;
  homeroomTeacherName: string | null;
  subjectCount: number;
}

export interface ClassSubjectItem {
  id: string;
  classId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string | null;
  teacherName: string | null;
}
