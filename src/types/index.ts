export type AcademicStatus = 'active' | 'inactive' | 'graduated' | 'leave';

export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  career: string;
  campus: string;
  semester: number;
  gpa: number;
  creditsEarned: number;
  totalCredits: number;
  status: AcademicStatus;
  avatarUrl?: string;
}

export interface ScheduleSlot {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string;
  endTime: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  semesterSuggested?: number;
}

export interface Section {
  id: string;
  nrc: string;
  sectionCode: string;
  subjectId: string;
  professorId: string;
  cycle: string;
  schedule: ScheduleSlot[];
  classroom: string;
  availableSeats: number;
  totalSeats: number;
}

export type EnrollmentStatus = 'enrolled' | 'dropped' | 'completed';

export interface Enrollment {
  id: string;
  studentId: string;
  sectionId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
}

export type GradeType = 'ordinary' | 'extraordinary' | 'accredited';

export interface GradeRecord {
  id: string;
  studentId: string;
  enrollmentId: string;
  score: number | null;
  passed: boolean | null;
  gradeType: GradeType;
}

export interface Professor {
  id: string;
  fullName: string;
  department: string;
  email?: string;
  averageRating: number;
  totalReviews: number;
  subjectsTaught: string[];
}

export interface Review {
  id: string;
  professorId: string;
  studentId: string;
  subjectCode: string;
  rating: number;
  difficulty: number;
  comment: string;
  wouldTakeAgain: boolean;
  createdAt: string;
}

export type DebtStatus = 'pending' | 'paid' | 'overdue';

export interface Debt {
  id: string;
  studentId: string;
  concept: string;
  category: 'tuition' | 'library' | 'laboratory' | 'administrative';
  amount: number;
  currency: string;
  dueDate: string;
  status: DebtStatus;
  referenceCode?: string;
}

export interface Workshop {
  id: string;
  title: string;
  category: 'sports' | 'culture' | 'academic' | 'technology';
  instructor: string;
  schedule: string;
  location: string;
  availableSeats: number;
  totalSeats: number;
  creditsValue?: number;
  description: string;
}

export interface WorkshopEnrollment {
  id: string;
  studentId: string;
  workshopId: string;
  enrolledAt: string;
}

export interface CampusLocation {
  id: string;
  campus: string;
  name: string;
  buildingCode: string;
  category:
    | 'building'
    | 'coordination'
    | 'laboratory'
    | 'library'
    | 'auditorium'
    | 'service';
  description: string;
  floor?: string;
  coordinates?: {
    x: number;
    y: number;
  };
}
