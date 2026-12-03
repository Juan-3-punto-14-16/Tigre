import type {
  CampusLocation,
  Debt,
  Enrollment,
  GradeRecord,
  Professor,
  Review,
  ScheduleSlot,
  Section,
  Student,
  Subject,
  Workshop,
} from '../types';

export const CURRENT_CYCLE = '2026-B';

export const TEAM_FOOTER_INFO = {
  members: [
    'Juan Pablo Valladolid Ramirez',
    'Brandon Moisés Rodriguez Gonzalez',
    'Diego Eduardo González Gutiérrez',
    'Raquel Estefanía Quevedo Rodriguez',
  ],
  course: 'Desarrollo de Aplicaciones Web en la Nube y Móviles',
  professor: 'Mtro. Zeus Cobián',
  cycle: CURRENT_CYCLE,
} as const;

export const ACTIVITY_EXTERNAL_LINKS = {
  socialService: 'https://ss.siiau.udg.mx/',
  professionalPractices: 'https://practicas.cucei.udg.mx/',
  jobBoard: 'https://www.cucei.udg.mx/servicios/bolsa-de-trabajo',
} as const;

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  unread: boolean;
}

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Inicio de ciclo 2026-B',
    message: 'Consulta tus aulas actualizadas en el apartado de Materias agendadas.',
    timeAgo: 'Hace 2 h',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Convocatoria de Talleres',
    message: 'Ya están abiertas las inscripciones para talleres culturales y tecnológicos.',
    timeAgo: 'Ayer',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Evaluación docente disponible',
    message: 'Recuerda compartir tus reseñas para apoyar a la comunidad de Informática.',
    timeAgo: 'Hace 3 días',
    unread: false,
  },
];

export const DAY_LABELS_ES: Record<ScheduleSlot['day'], string> = {
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
};

export const mockStudent: Student = {
  id: 'stu-2275337',
  studentCode: '2275337',
  fullName: 'SAUL EDUARDO QUEVEDO PEREZ',
  email: 'saul.quevedo@alumnos.udg.mx',
  career: 'INFORMATICA',
  campus: 'CUCEI',
  semester: 7,
  gpa: 92.3,
  creditsEarned: 256,
  totalCredits: 344,
  status: 'active',
};

export const mockProfessors: Professor[] = [
  {
    id: 'prof-zeus',
    fullName: 'Mtro. Zeus Cobián',
    department: 'Ciencias Computacionales',
    email: 'zeus.cobian@academicos.udg.mx',
    averageRating: 4.9,
    totalReviews: 42,
    subjectsTaught: ['I7042', 'CB224'],
  },
  {
    id: 'prof-mariana',
    fullName: 'Dra. Mariana Castellanos Vega',
    department: 'Ciencias Computacionales',
    email: 'mariana.castellanos@academicos.udg.mx',
    averageRating: 4.7,
    totalReviews: 35,
    subjectsTaught: ['V0724', 'V0738'],
  },
  {
    id: 'prof-alejandro',
    fullName: 'Mtro. Alejandro Navarro Ríos',
    department: 'Innovación Tecnológica',
    email: 'alejandro.navarro@academicos.udg.mx',
    averageRating: 4.5,
    totalReviews: 29,
    subjectsTaught: ['V0734', 'V0727'],
  },
  {
    id: 'prof-valeria',
    fullName: 'Ing. Valeria Mendoza Solís',
    department: 'Ciencias Computacionales',
    email: 'valeria.mendoza@academicos.udg.mx',
    averageRating: 4.8,
    totalReviews: 31,
    subjectsTaught: ['V0720', 'V0731'],
  },
  {
    id: 'prof-hector',
    fullName: 'Dr. Héctor Ramírez Lozano',
    department: 'Electrónica y Redes',
    email: 'hector.ramirez@academicos.udg.mx',
    averageRating: 4.3,
    totalReviews: 24,
    subjectsTaught: ['V0733', 'V0729'],
  },
  {
    id: 'prof-laura',
    fullName: 'Dra. Laura Patricia Gómez Ibarra',
    department: 'Inteligencia Artificial',
    email: 'laura.gomez@academicos.udg.mx',
    averageRating: 4.6,
    totalReviews: 27,
    subjectsTaught: ['V0726', 'V0728', 'IL361'],
  },
  {
    id: 'prof-ricardo',
    fullName: 'Mtro. Ricardo Morales Delgado',
    department: 'Ciencias Computacionales',
    email: 'ricardo.morales@academicos.udg.mx',
    averageRating: 4.2,
    totalReviews: 19,
    subjectsTaught: ['V0732', 'V0723', 'I5289'],
  },
  {
    id: 'prof-sofia',
    fullName: 'Dra. Sofía Elena Vázquez Ortiz',
    department: 'Matemáticas Aplicadas',
    email: 'sofia.vazquez@academicos.udg.mx',
    averageRating: 4.4,
    totalReviews: 22,
    subjectsTaught: ['CU208', 'V0729'],
  },
];

export const mockSubjects: Subject[] = [
  {
    id: 'sub-i7042',
    code: 'I7042',
    name: 'Desarrollo de Aplicaciones Web en la Nube y Móviles',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 7,
  },
  {
    id: 'sub-v0724',
    code: 'V0724',
    name: 'Administración de Base de Datos',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 7,
  },
  {
    id: 'sub-v0734',
    code: 'V0734',
    name: 'Seminario de Integración y Desarrollo',
    credits: 8,
    department: 'Innovación Tecnológica',
    semesterSuggested: 7,
  },
  {
    id: 'sub-v0720',
    code: 'V0720',
    name: 'Laboratorio Abierto de Diseño e Implementación',
    credits: 7,
    department: 'Ciencias Computacionales',
    semesterSuggested: 7,
  },
  {
    id: 'sub-v0733',
    code: 'V0733',
    name: 'Seguridad en Redes y Sistemas Distribuidos',
    credits: 8,
    department: 'Electrónica y Redes',
    semesterSuggested: 7,
  },
  {
    id: 'sub-v0729',
    code: 'V0729',
    name: 'Análisis y Visualización de la Información',
    credits: 8,
    department: 'Matemáticas Aplicadas',
    semesterSuggested: 8,
  },
  {
    id: 'sub-v0726',
    code: 'V0726',
    name: 'Sistemas Inteligentes',
    credits: 8,
    department: 'Inteligencia Artificial',
    semesterSuggested: 8,
  },
  {
    id: 'sub-v0728',
    code: 'V0728',
    name: 'Tecnologías de Inteligencia Artificial',
    credits: 8,
    department: 'Inteligencia Artificial',
    semesterSuggested: 9,
  },
  {
    id: 'sub-v0727',
    code: 'V0727',
    name: 'Control de Proyectos de Software',
    credits: 8,
    department: 'Innovación Tecnológica',
    semesterSuggested: 9,
  },
  {
    id: 'sub-v0732',
    code: 'V0732',
    name: 'Calidad en el Desarrollo de Software',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 6,
  },
  {
    id: 'sub-v0738',
    code: 'V0738',
    name: 'Bases de Datos',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 6,
  },
  {
    id: 'sub-v0723',
    code: 'V0723',
    name: 'Algoritmos y Estructuras Avanzadas',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 6,
  },
  {
    id: 'sub-cb224',
    code: 'CB224',
    name: 'Ingeniería de Software',
    credits: 8,
    department: 'Ciencias Computacionales',
    semesterSuggested: 5,
  },
  {
    id: 'sub-cu208',
    code: 'CU208',
    name: 'Minería de Datos',
    credits: 8,
    department: 'Matemáticas Aplicadas',
    semesterSuggested: 5,
  },
  {
    id: 'sub-il361',
    code: 'IL361',
    name: 'Fundamentos de Inteligencia Artificial',
    credits: 8,
    department: 'Inteligencia Artificial',
    semesterSuggested: 5,
  },
  {
    id: 'sub-v0731',
    code: 'V0731',
    name: 'Estructura de Datos',
    credits: 10,
    department: 'Ciencias Computacionales',
    semesterSuggested: 4,
  },
];

export const mockSections: Section[] = [
  // Current Cycle 2026-B (Enrolled by student)
  {
    id: 'sec-2026b-web-d01',
    nrc: '19482',
    sectionCode: 'D01',
    subjectId: 'sub-i7042',
    professorId: 'prof-zeus',
    cycle: '2026-B',
    schedule: [
      { day: 'Monday', startTime: '07:00', endTime: '09:00' },
      { day: 'Wednesday', startTime: '07:00', endTime: '09:00' },
    ],
    classroom: 'Módulo X-04',
    availableSeats: 4,
    totalSeats: 35,
  },
  {
    id: 'sec-2026b-db-d02',
    nrc: '18321',
    sectionCode: 'D02',
    subjectId: 'sub-v0724',
    professorId: 'prof-mariana',
    cycle: '2026-B',
    schedule: [
      { day: 'Monday', startTime: '09:00', endTime: '11:00' },
      { day: 'Thursday', startTime: '09:00', endTime: '11:00' },
    ],
    classroom: 'Módulo O-203',
    availableSeats: 7,
    totalSeats: 32,
  },
  {
    id: 'sec-2026b-sem-d01',
    nrc: '18765',
    sectionCode: 'D01',
    subjectId: 'sub-v0734',
    professorId: 'prof-alejandro',
    cycle: '2026-B',
    schedule: [
      { day: 'Monday', startTime: '11:00', endTime: '13:00' },
      { day: 'Friday', startTime: '11:00', endTime: '13:00' },
    ],
    classroom: 'Módulo S-102',
    availableSeats: 2,
    totalSeats: 28,
  },
  {
    id: 'sec-2026b-lab-d03',
    nrc: '19110',
    sectionCode: 'D03',
    subjectId: 'sub-v0720',
    professorId: 'prof-valeria',
    cycle: '2026-B',
    schedule: [
      { day: 'Monday', startTime: '13:00', endTime: '15:00' },
      { day: 'Tuesday', startTime: '13:00', endTime: '15:00' },
    ],
    classroom: 'Lab. Cómputo L-1',
    availableSeats: 5,
    totalSeats: 25,
  },
  {
    id: 'sec-2026b-net-d01',
    nrc: '19504',
    sectionCode: 'D01',
    subjectId: 'sub-v0733',
    professorId: 'prof-hector',
    cycle: '2026-B',
    schedule: [
      { day: 'Monday', startTime: '15:00', endTime: '17:00' },
      { day: 'Wednesday', startTime: '15:00', endTime: '17:00' },
    ],
    classroom: 'Módulo V-108',
    availableSeats: 9,
    totalSeats: 30,
  },
  // Additional 2026-B Academic Offer (for RegistrationPage)
  {
    id: 'sec-2026b-vis-d01',
    nrc: '19612',
    sectionCode: 'D01',
    subjectId: 'sub-v0729',
    professorId: 'prof-sofia',
    cycle: '2026-B',
    schedule: [
      { day: 'Tuesday', startTime: '09:00', endTime: '11:00' },
      { day: 'Thursday', startTime: '09:00', endTime: '11:00' },
    ],
    classroom: 'Módulo Z-201',
    availableSeats: 11,
    totalSeats: 32,
  },
  {
    id: 'sec-2026b-si-d02',
    nrc: '19688',
    sectionCode: 'D02',
    subjectId: 'sub-v0726',
    professorId: 'prof-laura',
    cycle: '2026-B',
    schedule: [
      { day: 'Tuesday', startTime: '11:00', endTime: '13:00' },
      { day: 'Thursday', startTime: '11:00', endTime: '13:00' },
    ],
    classroom: 'Módulo X-12',
    availableSeats: 6,
    totalSeats: 30,
  },
  {
    id: 'sec-2026b-ia-d01',
    nrc: '19705',
    sectionCode: 'D01',
    subjectId: 'sub-v0728',
    professorId: 'prof-laura',
    cycle: '2026-B',
    schedule: [
      { day: 'Wednesday', startTime: '11:00', endTime: '13:00' },
      { day: 'Friday', startTime: '09:00', endTime: '11:00' },
    ],
    classroom: 'Módulo X-08',
    availableSeats: 0,
    totalSeats: 28,
  },
  {
    id: 'sec-2026b-ctrl-d01',
    nrc: '19840',
    sectionCode: 'D01',
    subjectId: 'sub-v0727',
    professorId: 'prof-alejandro',
    cycle: '2026-B',
    schedule: [
      { day: 'Tuesday', startTime: '17:00', endTime: '19:00' },
      { day: 'Thursday', startTime: '17:00', endTime: '19:00' },
    ],
    classroom: 'Módulo Q-105',
    availableSeats: 14,
    totalSeats: 35,
  },
  {
    id: 'sec-2026b-web-d02',
    nrc: '19483',
    sectionCode: 'D02',
    subjectId: 'sub-i7042',
    professorId: 'prof-zeus',
    cycle: '2026-B',
    schedule: [
      { day: 'Tuesday', startTime: '15:00', endTime: '17:00' },
      { day: 'Thursday', startTime: '15:00', endTime: '17:00' },
    ],
    classroom: 'Módulo X-04',
    availableSeats: 8,
    totalSeats: 35,
  },
  {
    id: 'sec-2026b-db-d04',
    nrc: '18329',
    sectionCode: 'D04',
    subjectId: 'sub-v0724',
    professorId: 'prof-ricardo',
    cycle: '2026-B',
    schedule: [
      { day: 'Wednesday', startTime: '17:00', endTime: '19:00' },
      { day: 'Saturday', startTime: '09:00', endTime: '11:00' },
    ],
    classroom: 'Módulo O-104',
    availableSeats: 15,
    totalSeats: 32,
  },
  // Past Cycle 2026-A (Completed)
  {
    id: 'sec-2026a-cal-d01',
    nrc: '15210',
    sectionCode: 'D01',
    subjectId: 'sub-v0732',
    professorId: 'prof-ricardo',
    cycle: '2026-A',
    schedule: [
      { day: 'Monday', startTime: '09:00', endTime: '11:00' },
      { day: 'Wednesday', startTime: '09:00', endTime: '11:00' },
    ],
    classroom: 'Módulo S-204',
    availableSeats: 0,
    totalSeats: 30,
  },
  {
    id: 'sec-2026a-bd-d02',
    nrc: '15344',
    sectionCode: 'D02',
    subjectId: 'sub-v0738',
    professorId: 'prof-mariana',
    cycle: '2026-A',
    schedule: [
      { day: 'Tuesday', startTime: '07:00', endTime: '09:00' },
      { day: 'Thursday', startTime: '07:00', endTime: '09:00' },
    ],
    classroom: 'Módulo O-201',
    availableSeats: 0,
    totalSeats: 32,
  },
  {
    id: 'sec-2026a-alg-d01',
    nrc: '15490',
    sectionCode: 'D01',
    subjectId: 'sub-v0723',
    professorId: 'prof-ricardo',
    cycle: '2026-A',
    schedule: [
      { day: 'Monday', startTime: '13:00', endTime: '15:00' },
      { day: 'Friday', startTime: '13:00', endTime: '15:00' },
    ],
    classroom: 'Módulo X-06',
    availableSeats: 0,
    totalSeats: 30,
  },
  // Past Cycle 2025-B (Completed)
  {
    id: 'sec-2025b-is-d01',
    nrc: '12104',
    sectionCode: 'D01',
    subjectId: 'sub-cb224',
    professorId: 'prof-zeus',
    cycle: '2025-B',
    schedule: [
      { day: 'Tuesday', startTime: '11:00', endTime: '13:00' },
      { day: 'Thursday', startTime: '11:00', endTime: '13:00' },
    ],
    classroom: 'Módulo X-01',
    availableSeats: 0,
    totalSeats: 35,
  },
  {
    id: 'sec-2025b-md-d02',
    nrc: '12340',
    sectionCode: 'D02',
    subjectId: 'sub-cu208',
    professorId: 'prof-sofia',
    cycle: '2025-B',
    schedule: [
      { day: 'Monday', startTime: '11:00', endTime: '13:00' },
      { day: 'Wednesday', startTime: '11:00', endTime: '13:00' },
    ],
    classroom: 'Módulo Z-103',
    availableSeats: 0,
    totalSeats: 30,
  },
  {
    id: 'sec-2025b-ia-d01',
    nrc: '12508',
    sectionCode: 'D01',
    subjectId: 'sub-il361',
    professorId: 'prof-laura',
    cycle: '2025-B',
    schedule: [
      { day: 'Wednesday', startTime: '15:00', endTime: '17:00' },
      { day: 'Friday', startTime: '15:00', endTime: '17:00' },
    ],
    classroom: 'Módulo X-09',
    availableSeats: 0,
    totalSeats: 28,
  },
  {
    id: 'sec-2025a-ed-d01',
    nrc: '10442',
    sectionCode: 'D01',
    subjectId: 'sub-v0731',
    professorId: 'prof-valeria',
    cycle: '2025-A',
    schedule: [
      { day: 'Monday', startTime: '07:00', endTime: '09:00' },
      { day: 'Wednesday', startTime: '07:00', endTime: '09:00' },
      { day: 'Friday', startTime: '07:00', endTime: '09:00' },
    ],
    classroom: 'Lab. Cómputo L-2',
    availableSeats: 0,
    totalSeats: 30,
  },
];

export const mockEnrollments: Enrollment[] = [
  // Current 2026-B
  {
    id: 'enr-2026b-1',
    studentId: mockStudent.id,
    sectionId: 'sec-2026b-web-d01',
    status: 'enrolled',
    enrolledAt: '2026-08-05T09:15:00Z',
  },
  {
    id: 'enr-2026b-2',
    studentId: mockStudent.id,
    sectionId: 'sec-2026b-db-d02',
    status: 'enrolled',
    enrolledAt: '2026-08-05T09:16:00Z',
  },
  {
    id: 'enr-2026b-3',
    studentId: mockStudent.id,
    sectionId: 'sec-2026b-sem-d01',
    status: 'enrolled',
    enrolledAt: '2026-08-05T09:17:00Z',
  },
  {
    id: 'enr-2026b-4',
    studentId: mockStudent.id,
    sectionId: 'sec-2026b-lab-d03',
    status: 'enrolled',
    enrolledAt: '2026-08-05T09:18:00Z',
  },
  {
    id: 'enr-2026b-5',
    studentId: mockStudent.id,
    sectionId: 'sec-2026b-net-d01',
    status: 'enrolled',
    enrolledAt: '2026-08-05T09:20:00Z',
  },
  // Past 2026-A
  {
    id: 'enr-2026a-1',
    studentId: mockStudent.id,
    sectionId: 'sec-2026a-cal-d01',
    status: 'completed',
    enrolledAt: '2026-01-12T10:00:00Z',
  },
  {
    id: 'enr-2026a-2',
    studentId: mockStudent.id,
    sectionId: 'sec-2026a-bd-d02',
    status: 'completed',
    enrolledAt: '2026-01-12T10:05:00Z',
  },
  {
    id: 'enr-2026a-3',
    studentId: mockStudent.id,
    sectionId: 'sec-2026a-alg-d01',
    status: 'completed',
    enrolledAt: '2026-01-12T10:08:00Z',
  },
  // Past 2025-B & 2025-A
  {
    id: 'enr-2025b-1',
    studentId: mockStudent.id,
    sectionId: 'sec-2025b-is-d01',
    status: 'completed',
    enrolledAt: '2025-08-08T08:30:00Z',
  },
  {
    id: 'enr-2025b-2',
    studentId: mockStudent.id,
    sectionId: 'sec-2025b-md-d02',
    status: 'completed',
    enrolledAt: '2025-08-08T08:35:00Z',
  },
  {
    id: 'enr-2025b-3',
    studentId: mockStudent.id,
    sectionId: 'sec-2025b-ia-d01',
    status: 'completed',
    enrolledAt: '2025-08-08T08:40:00Z',
  },
  {
    id: 'enr-2025a-1',
    studentId: mockStudent.id,
    sectionId: 'sec-2025a-ed-d01',
    status: 'completed',
    enrolledAt: '2025-01-14T11:00:00Z',
  },
];

export const mockGradeRecords: GradeRecord[] = [
  // In-progress courses (2026-B)
  {
    id: 'grd-1',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026b-1',
    score: null,
    passed: null,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-2',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026b-2',
    score: null,
    passed: null,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-3',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026b-3',
    score: null,
    passed: null,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-4',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026b-4',
    score: null,
    passed: null,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-5',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026b-5',
    score: null,
    passed: null,
    gradeType: 'ordinary',
  },
  // Past cycles with grades
  {
    id: 'grd-6',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026a-1',
    score: 89,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-7',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026a-2',
    score: 95,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-8',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2026a-3',
    score: 91,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-9',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2025b-1',
    score: 97,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-10',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2025b-2',
    score: 88,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-11',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2025b-3',
    score: 92,
    passed: true,
    gradeType: 'ordinary',
  },
  {
    id: 'grd-12',
    studentId: mockStudent.id,
    enrollmentId: 'enr-2025a-1',
    score: 94,
    passed: true,
    gradeType: 'ordinary',
  },
];

export const mockReviews: Review[] = [
  {
    id: 'rev-1',
    professorId: 'prof-zeus',
    studentId: 'stu-2275337',
    subjectCode: 'CB224',
    rating: 5,
    difficulty: 3,
    comment: 'Excelente dominio de arquitectura web y nube. Explica con proyectos reales y da retroalimentación muy clara.',
    wouldTakeAgain: true,
    createdAt: '2026-05-18',
  },
  {
    id: 'rev-2',
    professorId: 'prof-zeus',
    studentId: 'stu-2198441',
    subjectCode: 'I7042',
    rating: 5,
    difficulty: 3,
    comment: 'Muy recomendado para aprender despliegue en la nube y buenas prácticas de desarrollo moderno.',
    wouldTakeAgain: true,
    createdAt: '2026-09-10',
  },
  {
    id: 'rev-3',
    professorId: 'prof-mariana',
    studentId: 'stu-2275337',
    subjectCode: 'V0738',
    rating: 5,
    difficulty: 4,
    comment: 'Exigente con la normalización y consultas SQL, pero aprendes muchísimo para la industria.',
    wouldTakeAgain: true,
    createdAt: '2026-05-20',
  },
  {
    id: 'rev-4',
    professorId: 'prof-alejandro',
    studentId: 'stu-2201432',
    subjectCode: 'V0734',
    rating: 4,
    difficulty: 3,
    comment: 'Ayuda mucho a aterrizar el proyecto modular desde cero y mantiene un ritmo ordenado cada semana.',
    wouldTakeAgain: true,
    createdAt: '2026-06-04',
  },
  {
    id: 'rev-5',
    professorId: 'prof-valeria',
    studentId: 'stu-2275337',
    subjectCode: 'V0731',
    rating: 5,
    difficulty: 4,
    comment: 'Sus prácticas de laboratorio te preparan súper bien. Siempre responde dudas con paciencia.',
    wouldTakeAgain: true,
    createdAt: '2025-05-28',
  },
  {
    id: 'rev-6',
    professorId: 'prof-hector',
    studentId: 'stu-2239812',
    subjectCode: 'V0733',
    rating: 4,
    difficulty: 4,
    comment: 'Laboratorios interesantes de firewalls y redes. Conviene repasar subredes antes de entrar.',
    wouldTakeAgain: true,
    createdAt: '2026-05-12',
  },
  {
    id: 'rev-7',
    professorId: 'prof-laura',
    studentId: 'stu-2275337',
    subjectCode: 'IL361',
    rating: 5,
    difficulty: 4,
    comment: 'Apasionada por la IA. Los proyectos en Python son retadores y muy bien estructurados.',
    wouldTakeAgain: true,
    createdAt: '2025-12-02',
  },
  {
    id: 'rev-8',
    professorId: 'prof-ricardo',
    studentId: 'stu-2275337',
    subjectCode: 'V0732',
    rating: 4,
    difficulty: 3,
    comment: 'Buen profesor para pruebas automatizadas y métricas de calidad. Evalúa con entregas continuas.',
    wouldTakeAgain: true,
    createdAt: '2026-05-19',
  },
  {
    id: 'rev-9',
    professorId: 'prof-sofia',
    studentId: 'stu-2275337',
    subjectCode: 'CU208',
    rating: 4,
    difficulty: 4,
    comment: 'Explica muy bien la parte estadística detrás de los algoritmos de minería.',
    wouldTakeAgain: true,
    createdAt: '2025-11-29',
  },
];

export const mockDebts: Debt[] = [
  {
    id: 'debt-1',
    studentId: mockStudent.id,
    concept: 'Orden de pago — Aportación semestral y mantenimiento de laboratorios (2026-B)',
    category: 'tuition',
    amount: 450,
    currency: 'MXN',
    dueDate: '2026-12-15',
    status: 'pending',
    referenceCode: 'CUCEI-2026B-882104',
  },
  {
    id: 'debt-2',
    studentId: mockStudent.id,
    concept: 'Reposición de credencial inteligente universitaria',
    category: 'administrative',
    amount: 180,
    currency: 'MXN',
    dueDate: '2026-12-10',
    status: 'pending',
    referenceCode: 'ADM-2026B-331920',
  },
  {
    id: 'debt-3',
    studentId: mockStudent.id,
    concept: 'Adeudo acumulado — Multa de biblioteca (Sistemas Distribuidos, 2026-A)',
    category: 'library',
    amount: 120,
    currency: 'MXN',
    dueDate: '2026-06-30',
    status: 'overdue',
    referenceCode: 'BIB-2026A-109442',
  },
  {
    id: 'debt-4',
    studentId: mockStudent.id,
    concept: 'Adeudo acumulado — Material de laboratorio de redes (2025-B)',
    category: 'laboratory',
    amount: 260,
    currency: 'MXN',
    dueDate: '2025-12-12',
    status: 'overdue',
    referenceCode: 'LAB-2025B-774120',
  },
  {
    id: 'debt-5',
    studentId: mockStudent.id,
    concept: 'Inscripción ciclo 2026-A (Liquidado)',
    category: 'tuition',
    amount: 420,
    currency: 'MXN',
    dueDate: '2026-02-10',
    status: 'paid',
    referenceCode: 'CUCEI-2026A-004912',
  },
];

export const mockWorkshops: Workshop[] = [
  {
    id: 'ws-1',
    title: 'Club de Programación Competitiva y Algoritmia',
    category: 'technology',
    instructor: 'Mtro. Ricardo Morales Delgado',
    schedule: 'Viernes 15:00 - 17:00',
    location: 'Lab. Cómputo L-3 (Módulo X)',
    availableSeats: 8,
    totalSeats: 25,
    creditsValue: 2,
    description: 'Resolución de problemas tipo ICPC, grafos, programación dinámica y preparación para concursos nacionales.',
  },
  {
    id: 'ws-2',
    title: 'Desarrollo de Apps Móviles con React Native y Cloud',
    category: 'technology',
    instructor: 'Mtro. Zeus Cobián',
    schedule: 'Sábados 10:00 - 12:30',
    location: 'CTA Sala Multimedia 2',
    availableSeats: 5,
    totalSeats: 30,
    creditsValue: 2,
    description: 'Taller práctico de integración móvil, autenticación moderna y despliegue continuo.',
  },
  {
    id: 'ws-3',
    title: 'Selección de Fútbol Tigres CUCEI',
    category: 'sports',
    instructor: 'Coach Fernando Chávez',
    schedule: 'Martes y Jueves 17:00 - 19:00',
    location: 'Campo Deportivo CUCEI',
    availableSeats: 6,
    totalSeats: 22,
    creditsValue: 1,
    description: 'Entrenamiento físico, técnica de balón y participación en torneos intercentros UdeG.',
  },
  {
    id: 'ws-4',
    title: 'Redacción Técnica y Comunicación para Proyectos Modulares',
    category: 'academic',
    instructor: 'Dra. Sofía Elena Vázquez Ortiz',
    schedule: 'Miércoles 13:00 - 14:30',
    location: 'Auditorio Matute Remus — Sala B',
    availableSeats: 14,
    totalSeats: 30,
    creditsValue: 1,
    description: 'Estructura de reportes IEEE, documentación de arquitectura y presentaciones efectivas.',
  },
  {
    id: 'ws-5',
    title: 'Fotografía Digital y Diseño Creativo Universitario',
    category: 'culture',
    instructor: 'Lic. Andrea Campos Ruelas',
    schedule: 'Viernes 11:00 - 13:00',
    location: 'Módulo B — Taller Cultural',
    availableSeats: 10,
    totalSeats: 20,
    creditsValue: 1,
    description: 'Composición visual, iluminación y edición fotográfica para proyectos y eventos del campus.',
  },
  {
    id: 'ws-6',
    title: 'Ajedrez Estratégico y Pensamiento Lógico',
    category: 'sports',
    instructor: 'Mtro. Carlos Eduardo Torres',
    schedule: 'Lunes y Miércoles 17:00 - 18:30',
    location: 'Biblioteca Central CUCEI — Planta Alta',
    availableSeats: 12,
    totalSeats: 24,
    creditsValue: 1,
    description: 'Aperturas clásicas, táctica en medio juego y torneos internos semestrales.',
  },
];

export const mockCampusLocations: CampusLocation[] = [
  {
    id: 'loc-coord-info',
    campus: 'CUCEI',
    career: 'INFORMATICA',
    name: 'Coordinación de Carrera — Ingeniería Informática',
    buildingCode: 'Módulo X',
    category: 'building',
    floor: 'Planta Baja',
    description: 'Atención a trayectorias académicas, validación de créditos, proyectos modulares y trámites de licenciatura.',
    coordinates: { x: 64, y: 38 },
  },
  {
    id: 'loc-control-escolar',
    campus: 'CUCEI',
    career: null,
    name: 'Control Escolar CUCEI',
    buildingCode: 'Módulo A',
    category: 'service',
    floor: 'Planta Baja',
    description: 'Expedición de constancias, kárdex oficial, revalidaciones, credencialización y seguimiento de matrícula.',
    coordinates: { x: 24, y: 28 },
  },
  {
    id: 'loc-rectoria',
    campus: 'CUCEI',
    career: null,
    name: 'Rectoría y Secretaría Académica',
    buildingCode: 'Módulo A',
    category: 'building',
    floor: 'Piso 2',
    description: 'Dirección del Centro Universitario, atención institucional y gestión administrativa general.',
    coordinates: { x: 28, y: 22 },
  },
  {
    id: 'loc-vinculacion',
    campus: 'CUCEI',
    career: null,
    name: 'Unidad de Vinculación',
    buildingCode: 'Módulo P',
    category: 'service',
    floor: 'Planta Baja',
    description: 'Convenios con empresas tecnológicas, bolsa de trabajo universitaria y seguimiento de prácticas profesionales.',
    coordinates: { x: 48, y: 66 },
  },
  {
    id: 'loc-cta',
    campus: 'CUCEI',
    career: null,
    name: 'Centro de Tecnología para el Aprendizaje (CTA)',
    buildingCode: 'Módulo W',
    category: 'laboratory',
    floor: 'Plantas 1 y 2',
    description: 'Salas de cómputo abiertas, soporte de red institucional, aulas multimedia y préstamo de equipo.',
    coordinates: { x: 74, y: 58 },
  },
  {
    id: 'loc-servicio-social',
    campus: 'CUCEI',
    career: null,
    name: 'Unidad de Servicio Social',
    buildingCode: 'Módulo B',
    category: 'service',
    floor: 'Planta Baja',
    description: 'Registro de plazas de servicio social, entrega de reportes bimestrales y cartas de liberación.',
    coordinates: { x: 38, y: 44 },
  },
  {
    id: 'loc-auditorios',
    campus: 'CUCEI',
    career: null,
    name: 'Auditorios (Antonio Alatorre y Matute Remus)',
    buildingCode: 'Módulo E / Zona Central',
    category: 'auditorium',
    floor: 'Planta Baja',
    description: 'Espacios para congresos de tecnología, hackathones, conferencias magistrales y ceremonias académicas.',
    coordinates: { x: 52, y: 28 },
  },
];

export interface UdgCenterLocation {
  id: string;
  acronym: string;
  fullName: string;
  area: string;
  address: string;
  focus: string;
  x: number;
  y: number;
  isCurrentCampus?: boolean;
}

export const mockUdgCenters: UdgCenterLocation[] = [
  {
    id: 'udg-cucei',
    acronym: 'CUCEI',
    fullName: 'Centro Universitario de Ciencias Exactas e Ingenierías',
    area: 'Zona Olímpica, Guadalajara',
    address: 'Blvd. Marcelino García Barragán #1421',
    focus: 'Ingenierías, Informática, Física, Química y Matemáticas',
    x: 56,
    y: 55,
    isCurrentCampus: true,
  },
  {
    id: 'udg-cucea',
    acronym: 'CUCEA',
    fullName: 'Centro Universitario de Ciencias Económico Administrativas',
    area: 'Los Belenes, Zapopan',
    address: 'Periférico Norte #799',
    focus: 'Administración, Economía, Mercadotecnia y Tecnologías de Información',
    x: 34,
    y: 22,
  },
  {
    id: 'udg-cucs',
    acronym: 'CUCS',
    fullName: 'Centro Universitario de Ciencias de la Salud',
    area: 'Independencia, Guadalajara',
    address: 'Sierra Mojada #950',
    focus: 'Medicina, Enfermería, Psicología y Nutrición',
    x: 48,
    y: 42,
  },
  {
    id: 'udg-cucsh',
    acronym: 'CUCSH',
    fullName: 'Centro Universitario de Ciencias Sociales y Humanidades',
    area: 'Belenes / La Normal, Guadalajara',
    address: 'Av. José Parres Arias #150',
    focus: 'Derecho, Comunicación, Historia y Letras',
    x: 38,
    y: 34,
  },
  {
    id: 'udg-cuaad',
    acronym: 'CUAAD',
    fullName: 'Centro Universitario de Arte, Arquitectura y Diseño',
    area: 'Huentitán, Guadalajara',
    address: 'Calzada Independencia Norte #5075',
    focus: 'Arquitectura, Diseño Industrial, Artes Visuales y Música',
    x: 58,
    y: 20,
  },
  {
    id: 'udg-cucba',
    acronym: 'CUCBA',
    fullName: 'Centro Universitario de Ciencias Biológicas y Agropecuarias',
    area: 'Nextipac, Zapopan',
    address: 'Camino Ramón Padilla Sánchez #2100',
    focus: 'Biología, Agronomía y Medicina Veterinaria',
    x: 16,
    y: 46,
  },
  {
    id: 'udg-cutonala',
    acronym: 'CUTonalá',
    fullName: 'Centro Universitario de Tonalá',
    area: 'Tonalá, Jalisco',
    address: 'Av. Nuevo Periférico #555',
    focus: 'Ciencias Computacionales, Energía, Salud y Diseño',
    x: 82,
    y: 68,
  },
  {
    id: 'udg-cutlajomulco',
    acronym: 'CUTlajomulco',
    fullName: 'Centro Universitario de Tlajomulco',
    area: 'Tlajomulco de Zúñiga',
    address: 'Carretera Tlajomulco - Santa Fe km 3.5',
    focus: 'Ingeniería Mecatrónica, Diseño Industrial y Terapia Física',
    x: 36,
    y: 82,
  },
];

export interface EnrichedSection {
  section: Section;
  subject: Subject;
  professor: Professor;
}

export interface EnrichedEnrollment {
  enrollment: Enrollment;
  section: Section;
  subject: Subject;
  professor: Professor;
}

export interface EnrichedGradeRecord {
  grade: GradeRecord;
  enrollment: Enrollment;
  section: Section;
  subject: Subject;
  professor: Professor;
}

export function getEnrichedSections(cycle?: string): EnrichedSection[] {
  return mockSections
    .filter((section) => (cycle ? section.cycle === cycle : true))
    .map((section) => {
      const subject = mockSubjects.find((s) => s.id === section.subjectId)!;
      const professor = mockProfessors.find((p) => p.id === section.professorId)!;
      return { section, subject, professor };
    });
}

export function getStudentEnrollments(cycle?: string): EnrichedEnrollment[] {
  return mockEnrollments
    .map((enrollment) => {
      const section = mockSections.find((s) => s.id === enrollment.sectionId)!;
      const subject = mockSubjects.find((s) => s.id === section.subjectId)!;
      const professor = mockProfessors.find((p) => p.id === section.professorId)!;
      return { enrollment, section, subject, professor };
    })
    .filter((item) => (cycle ? item.section.cycle === cycle : true));
}

export function getStudentGrades(cycle?: string): EnrichedGradeRecord[] {
  return mockGradeRecords
    .map((grade) => {
      const enrollment = mockEnrollments.find((e) => e.id === grade.enrollmentId)!;
      const section = mockSections.find((s) => s.id === enrollment.sectionId)!;
      const subject = mockSubjects.find((s) => s.id === section.subjectId)!;
      const professor = mockProfessors.find((p) => p.id === section.professorId)!;
      return { grade, enrollment, section, subject, professor };
    })
    .filter((item) => (cycle && cycle !== 'ALL' ? item.section.cycle === cycle : true));
}

export function formatScheduleLabel(slots: ScheduleSlot[]): string {
  return slots
    .map((slot) => `${DAY_LABELS_ES[slot.day].slice(0, 3)} ${slot.startTime}-${slot.endTime}`)
    .join(' · ');
}
