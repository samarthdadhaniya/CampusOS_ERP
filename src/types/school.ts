export const VIEWS = [
  "Dashboard",
  "Attendance",
  "Timetable",
  "Exam Papers",
  "Study Materials",
  "Fee Management",
  "Mock Tests",
  "Parent Meetings",
  "Students",
  "Teachers",
  "Exams & Results",
  "Assignments",
  "Announcements",
  "Calendar",
  "Communication",
  "School Library",
  "Transport",
  "Reports & Analytics",
  "Roles & Access",
] as const;

export type View = (typeof VIEWS)[number];

export type UserRole = "Admin" | "Teacher" | "Student" | "Parent";

export type AttendanceStatus = "Present" | "Late" | "Absent";

export type Student = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  className: string;
  email: string;
  phone: string;
  dob: string;
  bloodGroup: string;
  address: string;
  admissionDate: string;
  parent: string;
  parentEmail: string;
  parentPhone: string;
  attendanceRate: number;
  gpa: string;
  feeStatus: "Up to date" | "Due soon" | "Overdue";
  transportRoute: string;
};

export type Teacher = {
  id: string;
  name: string;
  initials: string;
  subjects: string;
  classes: string;
  email: string;
  phone: string;
  department: string;
  experienceYears: number;
  rating: number;
  officeHours: string;
  status: "In class" | "Available" | "On leave";
};

export type TimetableSlot = {
  id: string;
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri";
  time: string;
  endTime: string;
  subject: string;
  className: string;
  teacher: string;
  room: string;
  kind: "Class" | "Break" | "Exam" | "Lab";
};

export type PaperSection = {
  title: string;
  marks: number;
  questions: string[];
};

export type ExamPaper = {
  id: string;
  title: string;
  subject: string;
  className: string;
  board: "CBSE" | "ICSE" | "IB" | "Cambridge";
  year: string;
  examType: "Term I" | "Term II" | "Annual" | "Mid-year" | "Board Practice";
  pages: number;
  duration: string;
  maxMarks: number;
  sections: PaperSection[];
};

export type StudyMaterial = {
  id: string;
  title: string;
  subject: string;
  className: string;
  category: "PDF" | "Video" | "Notes" | "Worksheet" | "Document";
  size: string;
  added: string;
  views: number;
  downloads: number;
  bookmarked: boolean;
  author: string;
  summary: string;
  chapters: string[];
};

export type FeeCategory = {
  id: string;
  name: string;
  description: string;
  amount: number;
  frequency: "Per Term" | "Annual" | "Monthly";
};

export type FeeRecord = {
  id: string;
  studentId: string;
  name: string;
  className: string;
  period: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: "Paid" | "Pending" | "Overdue";
  lastReminderSent?: string;
  breakdown: { category: string; amount: number }[];
};

export type PaymentTransaction = {
  id: string;
  receiptNo: string;
  feeId: string;
  studentName: string;
  className: string;
  amount: number;
  method: "UPI" | "Card" | "Net Banking" | "Bank Transfer";
  reference: string;
  paidAt: string;
  period: string;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  marks: number;
};

export type MockTest = {
  id: string;
  title: string;
  subject: string;
  className: string;
  durationMinutes: number;
  totalMarks: number;
  attempts: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  questions: QuizQuestion[];
};

export type QuizAttempt = {
  id: string;
  testId: string;
  testTitle: string;
  subject: string;
  studentName: string;
  score: number;
  totalMarks: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  completedAt: string;
  answers: Record<number, number>;
};

export type PtmMeeting = {
  id: string;
  parent: string;
  student: string;
  className: string;
  teacher: string;
  date: string;
  time: string;
  duration: string;
  status: "Booked" | "Available" | "Completed" | "Cancelled";
  link: string;
  agenda: string;
  feedback: string;
  rating: number;
};

export type ExamScheduleItem = {
  id: string;
  title: string;
  subject: string;
  className: string;
  date: string;
  time: string;
  room: string;
  maxMarks: number;
  status: "Upcoming" | "Grading" | "Published";
};

export type StudentMark = {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  marksObtained: number;
  maxMarks: number;
  remarks: string;
};

export type AssignmentSubmission = {
  studentId: string;
  studentName: string;
  status: "Submitted" | "Late" | "Pending" | "Graded";
  submittedAt: string;
  score?: number;
  feedback?: string;
};

export type Assignment = {
  id: string;
  title: string;
  subject: string;
  className: string;
  teacher: string;
  dueDate: string;
  maxMarks: number;
  description: string;
  status: "Active" | "Reviewing" | "Closed";
  submissions: AssignmentSubmission[];
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: "All School" | "Parents" | "Teachers" | "Grades 8–12";
  category: "Event" | "Academic" | "Urgent" | "General";
  author: string;
  date: string;
  status: "Published" | "Draft";
  pinned: boolean;
};

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  category: "Holiday" | "Examination" | "PTM" | "Event" | "Activity";
  description: string;
  location: string;
  audience: string;
};

export type ChatMessage = {
  id: string;
  from: "You" | "Other";
  senderName: string;
  text: string;
  time: string;
};

export type ConversationThread = {
  id: string;
  participantName: string;
  participantRole: string;
  category: "Parent" | "Teacher" | "Administration";
  initials: string;
  unread: number;
  lastTime: string;
  messages: ChatMessage[];
};

export type LibraryBook = {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  shelf: string;
  totalCopies: number;
  availableCopies: number;
  gradeRange: string;
};

export type LibraryLoan = {
  id: string;
  bookId: string;
  bookTitle: string;
  studentName: string;
  className: string;
  issuedDate: string;
  dueDate: string;
  returnedDate?: string;
  status: "Issued" | "Returned" | "Overdue";
};

export type TransportStudent = {
  studentName: string;
  className: string;
  stop: string;
};

export type TransportRoute = {
  id: string;
  routeName: string;
  busNumber: string;
  vehiclePlate: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  stops: string[];
  departureTime: string;
  status: "On route" | "At school" | "Maintenance";
  students: TransportStudent[];
};

export type RolePermissionConfig = {
  id: string;
  role: UserRole;
  description: string;
  memberCount: number;
  permissions: {
    attendance: boolean;
    timetable: boolean;
    academics: boolean;
    fees: boolean;
    communication: boolean;
    reports: boolean;
    admin: boolean;
  };
};

export type SchoolUserAccount = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentOrClass: string;
  status: "Active" | "Invited" | "Suspended";
  lastActive: string;
};

export type ActivityLogItem = {
  id: string;
  initials: string;
  person: string;
  action: string;
  time: string;
  tone: "violet" | "mint" | "amber" | "blue";
  targetView: View;
};

export type PendingTask = {
  id: string;
  title: string;
  detail: string;
  due: string;
  done: boolean;
  targetView: View;
};

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  tone: "violet" | "amber" | "mint";
  targetView: View;
};

export type SchoolStoreState = {
  version: number;
  activeRole: UserRole;
  activeCampus: string;
  attendanceByDate: Record<string, Record<string, AttendanceStatus>>;
  students: Student[];
  teachers: Teacher[];
  timetable: TimetableSlot[];
  papers: ExamPaper[];
  materials: StudyMaterial[];
  feeCategories: FeeCategory[];
  fees: FeeRecord[];
  transactions: PaymentTransaction[];
  mockTests: MockTest[];
  quizAttempts: QuizAttempt[];
  meetings: PtmMeeting[];
  exams: ExamScheduleItem[];
  marks: StudentMark[];
  assignments: Assignment[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  conversations: ConversationThread[];
  books: LibraryBook[];
  loans: LibraryLoan[];
  routes: TransportRoute[];
  roleConfigs: RolePermissionConfig[];
  userAccounts: SchoolUserAccount[];
  activities: ActivityLogItem[];
  tasks: PendingTask[];
  notifications: NotificationItem[];
};
