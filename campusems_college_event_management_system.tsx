import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Building2,
  Shield,
  LayoutDashboard,
  Plus,
  Search,
  Filter,
  X,
  Check,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Download,
  Menu,
  Ticket,
  ClipboardList,
  Eye,
  ArrowLeft,
  UserPlus,
  Wrench,
  Cpu,
  Music,
  Trophy,
  Briefcase,
  BookOpen,
  Info,
  Layers,
  GraduationCap,
} from 'lucide-react';

/* ============================================================================
 * PROJECT ARCHITECTURE MAP (Single-File Modular Layout for Phase 1)
 * ----------------------------------------------------------------------------
 * 1. constants & utils     -> Date/time helpers, CSV export, Conflict Engine
 * 2. data/mockData         -> Venues, Users, Events (with seeded conflicts),
 *                             and Student Registrations
 * 3. components/ui/*       -> Button, Badge, Card, Input, Select, Textarea,
 *                             Modal, ToastContainer, EventBanner, EmptyState
 * 4. components/layout/*   -> AppLayout (Sidebar, Mobile Drawer, Top Header,
 *                             Role Switcher)
 * 5. pages/student/*       -> StudentEventsPage, StudentEventDetailPage,
 *                             RegistrationConfirmationModal
 * 6. pages/manager/*       -> ManagerDashboardPage, EventFormPage,
 *                             EventRegistrationsPage
 * 7. pages/admin/*         -> AdminDashboardPage, VenueManagementPage,
 *                             UserManagementPage
 * 8. pages/shared/*        -> CalendarViewPage, VenueTimelinePage,
 *                             EventQuickViewModal
 * 9. App                   -> Top-level state provider & view router
 * ============================================================================ */

// ============================================================================
// 1. CONSTANTS & UTILITIES
// ============================================================================

const ROLES = {
  STUDENT: 'student',
  MANAGER: 'manager',
  ADMIN: 'admin',
};

const ROLE_PROFILES = {
  [ROLES.STUDENT]: {
    id: 'u1',
    name: 'Ananya Verma',
    email: 'ananya.verma@campus.edu',
    rollNo: '2024CS1042',
    department: 'Computer Science',
    roleLabel: 'Student',
    initials: 'AV',
  },
  [ROLES.MANAGER]: {
    id: 'u2',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campus.edu',
    department: 'Computer Science',
    roleLabel: 'Event Manager',
    initials: 'AS',
  },
  [ROLES.ADMIN]: {
    id: 'u5',
    name: 'Dr. Rajesh Kulkarni',
    email: 'r.kulkarni@campus.edu',
    department: 'Administration',
    roleLabel: 'Admin',
    initials: 'RK',
  },
};

const DEPARTMENTS = [
  'Computer Science',
  'Electronics',
  'Cultural Committee',
  'Business Club',
  'Mechanical Eng.',
  'Sports Council',
];

const EVENT_TYPES = [
  'Technical Fest',
  'Cultural Fest',
  'Workshop',
  'Seminar',
  'Sports',
];

// Soft category styling for Calendar & Event Type pills
const EVENT_TYPE_STYLES = {
  'Technical Fest': {
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-600',
    accent: 'border-l-indigo-600',
    bannerGradient: 'from-indigo-600 via-indigo-700 to-slate-900',
  },
  'Cultural Fest': {
    pill: 'bg-violet-50 text-violet-700 border-violet-200',
    dot: 'bg-violet-500',
    accent: 'border-l-violet-500',
    bannerGradient: 'from-slate-800 via-indigo-800 to-indigo-600',
  },
  Workshop: {
    pill: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    accent: 'border-l-sky-500',
    bannerGradient: 'from-slate-900 via-slate-800 to-indigo-700',
  },
  Seminar: {
    pill: 'bg-teal-50 text-teal-700 border-teal-200',
    dot: 'bg-teal-500',
    accent: 'border-l-teal-500',
    bannerGradient: 'from-indigo-700 via-slate-800 to-slate-900',
  },
  Sports: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    accent: 'border-l-amber-500',
    bannerGradient: 'from-slate-800 via-slate-700 to-indigo-800',
  },
};

/** Converts "HH:MM" string to total minutes from midnight */
function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Converts total minutes back to "HH:MM" */
function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Formats "HH:MM" into 12-hour readable time e.g. "10:00 AM" */
function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${suffix}`;
}

/** Formats YYYY-MM-DD safely without timezone shifts */
function formatDateReadable(dateStr, includeWeekday = false) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-IN', {
    weekday: includeWeekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Formats currency in Indian Rupees */
function formatINR(amount) {
  if (amount === undefined || amount === null || amount === '') return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

/** Generates a mock registration pass ID */
function generatePassId() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `EMS-2026-${num}`;
}

/**
 * Conflict Detection Engine
 * Computes all overlapping venue-time booking pairs across non-rejected events.
 */
function detectVenueConflicts(events) {
  const activeEvents = events.filter((e) => e.status !== 'Rejected');
  const conflicts = [];
  const conflictingEventIds = new Set();

  for (let i = 0; i < activeEvents.length; i++) {
    for (let j = i + 1; j < activeEvents.length; j++) {
      const a = activeEvents[i];
      const b = activeEvents[j];

      if (a.venueId !== b.venueId || a.date !== b.date) continue;

      const startA = timeToMinutes(a.startTime);
      const endA = timeToMinutes(a.endTime);
      const startB = timeToMinutes(b.startTime);
      const endB = timeToMinutes(b.endTime);

      if (startA < endB && startB < endA) {
        const overlapStart = Math.max(startA, startB);
        const overlapEnd = Math.min(endA, endB);

        conflictingEventIds.add(a.id);
        conflictingEventIds.add(b.id);

        conflicts.push({
          id: `${a.id}__${b.id}`,
          eventA: a,
          eventB: b,
          venueId: a.venueId,
          date: a.date,
          overlapStart: minutesToTime(overlapStart),
          overlapEnd: minutesToTime(overlapEnd),
        });
      }
    }
  }

  return { conflicts, conflictingEventIds };
}

/** Checks if a candidate form payload overlaps any existing non-rejected event */
function checkCandidateConflicts(candidate, allEvents, excludeId = null) {
  if (!candidate.venueId || !candidate.date || !candidate.startTime || !candidate.endTime) {
    return [];
  }
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = timeToMinutes(candidate.endTime);
  if (cEnd <= cStart) return [];

  return allEvents.filter((ev) => {
    if (ev.id === excludeId) return false;
    if (ev.status === 'Rejected') return false;
    if (ev.venueId !== candidate.venueId || ev.date !== candidate.date) return false;
    const eStart = timeToMinutes(ev.startTime);
    const eEnd = timeToMinutes(ev.endTime);
    return cStart < eEnd && eStart < cEnd;
  });
}

/** Safe CSV download utility */
function exportRowsToCSV(filename, headers, rows) {
  try {
    const escapeCell = (val) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('CSV export error:', err);
    return false;
  }
}

// ============================================================================
// 2. MOCK DATA (Phase 1 Frontend Seed)
// ============================================================================

const INITIAL_VENUES = [
  {
    id: 'v1',
    name: 'Main Auditorium',
    location: 'Academic Block A, Ground Floor',
    capacity: 500,
    amenities: ['Stage Lighting', 'Dolby Audio', '4K Projector', 'Central AC'],
    status: 'Active',
  },
  {
    id: 'v2',
    name: 'Open Air Theatre',
    location: 'Central Campus Courtyard',
    capacity: 800,
    amenities: ['Outdoor Stage', 'Floodlights', 'Concert PA System'],
    status: 'Active',
  },
  {
    id: 'v3',
    name: 'Seminar Hall A',
    location: 'Engineering Block B, 2nd Floor',
    capacity: 150,
    amenities: ['Smart Board', 'Podium Mic', 'Video Conferencing', 'AC'],
    status: 'Active',
  },
  {
    id: 'v4',
    name: 'CS Innovation Lab',
    location: 'IT Building, 3rd Floor',
    capacity: 80,
    amenities: ['80 Workstations', '1Gbps LAN', 'Dual Projectors'],
    status: 'Active',
  },
  {
    id: 'v5',
    name: 'Sports Arena',
    location: 'West Campus Complex',
    capacity: 400,
    amenities: ['Turf Ground', 'Digital Scoreboard', 'First Aid Booth'],
    status: 'Active',
  },
  {
    id: 'v6',
    name: 'Design Studio',
    location: 'Architecture Wing, 1st Floor',
    capacity: 60,
    amenities: ['Drafting Tables', '3D Printers', 'Display Easels'],
    status: 'Active',
  },
  {
    id: 'v7',
    name: 'Conference Annex C',
    location: 'Admin Block, 1st Floor',
    capacity: 45,
    amenities: ['Boardroom Table', 'Telepresence', 'AC'],
    status: 'Maintenance',
  },
];

const INITIAL_USERS = [
  {
    id: 'u1',
    name: 'Ananya Verma',
    email: 'ananya.verma@campus.edu',
    rollNo: '2024CS1042',
    department: 'Computer Science',
    role: ROLES.STUDENT,
    status: 'Active',
  },
  {
    id: 'u2',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campus.edu',
    rollNo: '2023CS0811',
    department: 'Computer Science',
    role: ROLES.MANAGER,
    status: 'Active',
  },
  {
    id: 'u3',
    name: 'Priya Nair',
    email: 'priya.nair@campus.edu',
    rollNo: '2023EC0419',
    department: 'Cultural Committee',
    role: ROLES.MANAGER,
    status: 'Active',
  },
  {
    id: 'u4',
    name: 'Rohan Deshmukh',
    email: 'rohan.deshmukh@campus.edu',
    rollNo: '2024ME1120',
    department: 'Mechanical Eng.',
    role: ROLES.STUDENT,
    status: 'Active',
  },
  {
    id: 'u5',
    name: 'Dr. Rajesh Kulkarni',
    email: 'r.kulkarni@campus.edu',
    rollNo: 'FAC-0012',
    department: 'Administration',
    role: ROLES.ADMIN,
    status: 'Active',
  },
  {
    id: 'u6',
    name: 'Sneha Patel',
    email: 'sneha.patel@campus.edu',
    rollNo: '2025EC0204',
    department: 'Electronics',
    role: ROLES.STUDENT,
    status: 'Active',
  },
  {
    id: 'u7',
    name: 'Kabir Mehta',
    email: 'kabir.mehta@campus.edu',
    rollNo: '2024BA0315',
    department: 'Business Club',
    role: ROLES.STUDENT,
    status: 'Active',
  },
  {
    id: 'u8',
    name: 'Vikram Joshi',
    email: 'vikram.joshi@campus.edu',
    rollNo: '2023SP0092',
    department: 'Sports Council',
    role: ROLES.MANAGER,
    status: 'Suspended',
  },
];

// Seeded with TWO deliberate venue-time overlaps on 2026-12-04:
// Conflict 1: Main Auditorium -> e1 (10:00-12:00) vs e2 (11:00-13:00)
// Conflict 2: Seminar Hall A  -> e3 (14:00-16:00) vs e4 (15:00-17:00)
const INITIAL_EVENTS = [
  {
    id: 'e1',
    name: 'TechNova Opening Keynote',
    date: '2026-12-04',
    startTime: '10:00',
    endTime: '12:00',
    venueId: 'v1',
    type: 'Technical Fest',
    department: 'Computer Science',
    description:
      'Kick off TechNova 2026 with industry leaders discussing applied AI, cloud infrastructure, and student-led innovation across Indian campuses. Includes live product demos and Q&A.',
    capacity: 450,
    budget: 45000,
    notes: 'Carry college ID card for front-row check-in. Doors close at 09:50 AM.',
    status: 'Approved',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e2',
    name: 'RoboWars Prelims',
    date: '2026-12-04',
    startTime: '11:00',
    endTime: '13:00',
    venueId: 'v1', // Deliberate overlap with e1 in Main Auditorium
    type: 'Technical Fest',
    department: 'Electronics',
    description:
      'Preliminary combat robotics rounds featuring 15kg autonomous and RC bots built by inter-college engineering teams. Safety briefing begins 20 minutes prior.',
    capacity: 300,
    budget: 35000,
    notes: 'Teams must submit LiPo battery safety checklist at the pit desk.',
    status: 'Pending',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e3',
    name: 'Startup Pitch Deck Clinic',
    date: '2026-12-04',
    startTime: '14:00',
    endTime: '16:00',
    venueId: 'v3',
    type: 'Seminar',
    department: 'Business Club',
    description:
      'Interactive pitch critique session with seed-stage founders and campus incubation mentors. Learn unit economics storytelling, market sizing, and investor Q&A tactics.',
    capacity: 140,
    budget: 12000,
    notes: 'Bring a 5-slide PDF deck if you want live feedback on stage.',
    status: 'Approved',
    managerId: 'u3',
    organizerName: 'Priya Nair',
  },
  {
    id: 'e4',
    name: 'AI & Ethics Panel Discussion',
    date: '2026-12-04',
    startTime: '15:00',
    endTime: '17:00',
    venueId: 'v3', // Deliberate overlap with e3 in Seminar Hall A
    type: 'Seminar',
    department: 'Computer Science',
    description:
      'Faculty researchers and policy fellows debate algorithmic fairness, copyright in generative media, and responsible deployment of campus AI tools.',
    capacity: 120,
    budget: 18000,
    notes: 'Open to all undergraduate and postgraduate departments.',
    status: 'Pending',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e5',
    name: 'HackSprint 24h Coding Arena',
    date: '2026-12-04',
    startTime: '09:00',
    endTime: '17:00',
    venueId: 'v4',
    type: 'Technical Fest',
    department: 'Computer Science',
    description:
      'Day-one sprint of our flagship campus hackathon. Build full-stack prototypes tackling campus sustainability, smart mobility, or fintech accessibility.',
    capacity: 80,
    budget: 50000,
    notes: 'Bring laptops and chargers. High-speed LAN and lunch coupons provided.',
    status: 'Approved',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e6',
    name: 'Acoustic Sunset & Battle of Bands',
    date: '2026-12-04',
    startTime: '16:30',
    endTime: '19:30',
    venueId: 'v2',
    type: 'Cultural Fest',
    department: 'Cultural Committee',
    description:
      'Eight student bands compete live under the open sky for the Utsav Trophy, followed by an unplugged indie showcase by alumni musicians.',
    capacity: 750,
    budget: 85000,
    notes: 'Seating is first-come, first-served. Food stalls open at 04:00 PM.',
    status: 'Approved',
    managerId: 'u3',
    organizerName: 'Priya Nair',
  },
  {
    id: 'e7',
    name: 'Inter-Dept Futsal Cup',
    date: '2026-12-05',
    startTime: '09:00',
    endTime: '13:00',
    venueId: 'v5',
    type: 'Sports',
    department: 'Sports Council',
    description:
      'Fast-paced 5-a-side knockout futsal tournament across 12 departmental squads. Spectators welcome in the west bleachers.',
    capacity: 300,
    budget: 22000,
    notes: 'Players must wear non-marking turf shoes and shin guards.',
    status: 'Approved',
    managerId: 'u3',
    organizerName: 'Priya Nair',
  },
  {
    id: 'e8',
    name: 'CAD & Rapid Prototyping Bootcamp',
    date: '2026-12-05',
    startTime: '10:30',
    endTime: '13:30',
    venueId: 'v6',
    type: 'Workshop',
    department: 'Mechanical Eng.',
    description:
      'Hands-on SolidWorks to 3D-printing workflow workshop. Participants design and slice a custom mechanical bracket and watch live FDM printing.',
    capacity: 55,
    budget: 16000,
    notes: 'Beginner friendly. Basic CAD templates pre-loaded in the studio.',
    status: 'Pending',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e9',
    name: 'Utsav Classical & Fusion Night',
    date: '2026-12-05',
    startTime: '17:00',
    endTime: '20:00',
    venueId: 'v2',
    type: 'Cultural Fest',
    department: 'Cultural Committee',
    description:
      'Celebrate campus heritage with Bharatanatyam, Kathak, contemporary street choreography, and a grand percussion ensemble finale.',
    capacity: 800,
    budget: 110000,
    notes: 'Digital registration pass required at Gate 2.',
    status: 'Approved',
    managerId: 'u3',
    organizerName: 'Priya Nair',
  },
  {
    id: 'e10',
    name: 'FinTech Case Competition Finals',
    date: '2026-12-06',
    startTime: '11:00',
    endTime: '13:30',
    venueId: 'v3',
    type: 'Seminar',
    department: 'Business Club',
    description:
      'Top 6 finalist teams present real-world digital payments and rural credit solutions before a jury of banking executives and professors.',
    capacity: 150,
    budget: 25000,
    notes: 'Audience Q&A round follows each 12-minute team presentation.',
    status: 'Approved',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
  {
    id: 'e11',
    name: 'Midnight Electronic DJ Night',
    date: '2026-12-06',
    startTime: '18:00',
    endTime: '20:00',
    venueId: 'v2',
    type: 'Cultural Fest',
    department: 'Cultural Committee',
    description:
      'Proposed high-decibel DJ showcase in the central courtyard. Declined due to campus acoustic guidelines near exam prep week.',
    capacity: 600,
    budget: 95000,
    notes: 'Reschedule request pending alternate indoor venue.',
    status: 'Rejected',
    managerId: 'u2',
    organizerName: 'Aarav Sharma',
  },
];

const INITIAL_REGISTRATIONS = [
  {
    id: 'r1',
    eventId: 'e1',
    studentId: 'u1',
    studentName: 'Ananya Verma',
    rollNo: '2024CS1042',
    department: 'Computer Science',
    email: 'ananya.verma@campus.edu',
    registeredAt: '2026-11-26',
    passId: 'EMS-2026-4108',
    status: 'Confirmed',
  },
  {
    id: 'r2',
    eventId: 'e1',
    studentId: 'u4',
    studentName: 'Rohan Deshmukh',
    rollNo: '2024ME1120',
    department: 'Mechanical Eng.',
    email: 'rohan.deshmukh@campus.edu',
    registeredAt: '2026-11-27',
    passId: 'EMS-2026-4115',
    status: 'Confirmed',
  },
  {
    id: 'r3',
    eventId: 'e1',
    studentId: 'u6',
    studentName: 'Sneha Patel',
    rollNo: '2025EC0204',
    department: 'Electronics',
    email: 'sneha.patel@campus.edu',
    registeredAt: '2026-11-28',
    passId: 'EMS-2026-4190',
    status: 'Confirmed',
  },
  {
    id: 'r4',
    eventId: 'e1',
    studentId: 'u7',
    studentName: 'Kabir Mehta',
    rollNo: '2024BA0315',
    department: 'Business Club',
    email: 'kabir.mehta@campus.edu',
    registeredAt: '2026-11-29',
    passId: 'EMS-2026-4231',
    status: 'Confirmed',
  },
  {
    id: 'r5',
    eventId: 'e5',
    studentId: 'u1',
    studentName: 'Ananya Verma',
    rollNo: '2024CS1042',
    department: 'Computer Science',
    email: 'ananya.verma@campus.edu',
    registeredAt: '2026-11-27',
    passId: 'EMS-2026-5082',
    status: 'Confirmed',
  },
  {
    id: 'r6',
    eventId: 'e5',
    studentId: 'u6',
    studentName: 'Sneha Patel',
    rollNo: '2025EC0204',
    department: 'Electronics',
    email: 'sneha.patel@campus.edu',
    registeredAt: '2026-11-28',
    passId: 'EMS-2026-5104',
    status: 'Confirmed',
  },
  {
    id: 'r7',
    eventId: 'e3',
    studentId: 'u7',
    studentName: 'Kabir Mehta',
    rollNo: '2024BA0315',
    department: 'Business Club',
    email: 'kabir.mehta@campus.edu',
    registeredAt: '2026-11-28',
    passId: 'EMS-2026-6120',
    status: 'Confirmed',
  },
  {
    id: 'r8',
    eventId: 'e6',
    studentId: 'u4',
    studentName: 'Rohan Deshmukh',
    rollNo: '2024ME1120',
    department: 'Mechanical Eng.',
    email: 'rohan.deshmukh@campus.edu',
    registeredAt: '2026-11-29',
    passId: 'EMS-2026-6844',
    status: 'Confirmed',
  },
  {
    id: 'r9',
    eventId: 'e10',
    studentId: 'u7',
    studentName: 'Kabir Mehta',
    rollNo: '2024BA0315',
    department: 'Business Club',
    email: 'kabir.mehta@campus.edu',
    registeredAt: '2026-11-29',
    passId: 'EMS-2026-7319',
    status: 'Confirmed',
  },
];

// ============================================================================
// 3. REUSABLE UI PRIMITIVES (shadcn/ui-inspired Tailwind components)
// ============================================================================

function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs',
    secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-xs',
    ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-xs',
    dangerOutline: 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs',
    successOutline: 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100',
  };

  const sizes = {
    xs: 'px-2.5 py-1.5 text-xs',
    sm: 'px-3 py-1.5 text-xs sm:text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm sm:text-base',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function Badge({ children, variant = 'neutral', className = '' }) {
  const variants = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    primary: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    conflict: 'bg-rose-600 text-white border-rose-700',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant] || variants.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

function StatusBadge({ status }) {
  if (status === 'Approved' || status === 'Active' || status === 'Confirmed') {
    return <Badge variant="approved">{status}</Badge>;
  }
  if (status === 'Pending' || status === 'Maintenance') {
    return <Badge variant="pending">{status}</Badge>;
  }
  if (status === 'Rejected' || status === 'Suspended') {
    return <Badge variant="rejected">{status}</Badge>;
  }
  return <Badge variant="neutral">{status}</Badge>;
}

function Card({ children, className = '' }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-lg shadow-xs ${className}`}>
      {children}
    </div>
  );
}

function Input({ label, error, hint, required, className = '', id, ...props }) {
  const inputId = id || `input-${label?.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-slate-200'
        }`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Select({ label, error, hint, required, options = [], className = '', id, ...props }) {
  const selectId = id || `select-${label?.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-slate-200'
        }`}
        {...props}
      >
        {options.map((opt) =>
          typeof opt === 'string' ? (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          )
        )}
      </select>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Textarea({ label, error, hint, required, className = '', id, rows = 3, ...props }) {
  const textareaId = id || `textarea-${label?.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-slate-200'
        }`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 shrink-0">
            <div>
              <h3 className="text-base font-semibold text-slate-900">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm bg-white ${
            toast.type === 'error'
              ? 'border-rose-200 text-rose-900'
              : toast.type === 'warning'
              ? 'border-amber-200 text-amber-900'
              : 'border-emerald-200 text-slate-900'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : toast.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium leading-snug">{toast.message}</p>
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-slate-200 rounded-lg">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Stylized CSS gradient + SVG pattern + category icon banner (zero broken URLs) */
function EventBanner({ type, department, heightClass = 'h-36', children }) {
  const style = EVENT_TYPE_STYLES[type] || EVENT_TYPE_STYLES['Technical Fest'];

  const CategoryIcon = useMemo(() => {
    switch (type) {
      case 'Technical Fest':
        return Cpu;
      case 'Cultural Fest':
        return Music;
      case 'Sports':
        return Trophy;
      case 'Seminar':
        return Briefcase;
      case 'Workshop':
        return Wrench;
      default:
        return BookOpen;
    }
  }, [type]);

  return (
    <div
      className={`relative w-full ${heightClass} bg-gradient-to-br ${style.bannerGradient} overflow-hidden select-none`}
    >
      {/* Crisp geometric SVG overlay */}
      <svg
        className="absolute inset-0 w-full h-full opacity-15"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id={`grid-${type.replace(/\s+/g, '')}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="white"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${type.replace(/\s+/g, '')})`} />
        <circle cx="88%" cy="22%" r="72" fill="white" fillOpacity="0.12" />
        <circle cx="95%" cy="85%" r="48" fill="white" fillOpacity="0.08" />
      </svg>

      {/* Watermark Icon */}
      <CategoryIcon className="absolute right-4 bottom-3 w-16 h-16 text-white/15" strokeWidth={1.5} />

      {/* Top Labels */}
      <div className="relative z-10 h-full p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/15 text-white backdrop-blur-xs border border-white/20">
            <CategoryIcon className="w-3.5 h-3.5" />
            {type}
          </span>
          {department && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-900/40 text-slate-100 border border-white/10">
              {department}
            </span>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// 4. SHARED LAYOUT SHELL (AppLayout)
// ============================================================================

function AppLayout({
  role,
  onRoleChange,
  activePage,
  onNavigate,
  pageTitle,
  conflictCount,
  pendingCount,
  studentRegCount,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profile = ROLE_PROFILES[role];

  const navItems = useMemo(() => {
    if (role === ROLES.STUDENT) {
      return [
        { id: 'student-events', label: 'Browse Events', icon: Calendar },
        {
          id: 'student-registrations',
          label: 'My Registrations',
          icon: Ticket,
          badge: studentRegCount > 0 ? studentRegCount : null,
        },
        { id: 'calendar', label: 'Campus Calendar', icon: Layers },
      ];
    }
    if (role === ROLES.MANAGER) {
      return [
        { id: 'manager-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'manager-create', label: 'Create Event', icon: Plus },
        { id: 'manager-registrations', label: 'Registrations', icon: ClipboardList },
        { id: 'calendar', label: 'Campus Calendar', icon: Calendar },
        {
          id: 'venue-timeline',
          label: 'Venue Timeline',
          icon: Clock,
          alertBadge: conflictCount > 0 ? conflictCount : null,
        },
      ];
    }
    // Admin
    return [
      {
        id: 'admin-dashboard',
        label: 'Admin Dashboard',
        icon: Shield,
        badge: pendingCount > 0 ? pendingCount : null,
      },
      { id: 'admin-venues', label: 'Venue Management', icon: Building2 },
      { id: 'admin-users', label: 'User Management', icon: Users },
      { id: 'calendar', label: 'Campus Calendar', icon: Calendar },
      {
        id: 'venue-timeline',
        label: 'Venue Timeline',
        icon: Clock,
        alertBadge: conflictCount > 0 ? conflictCount : null,
      },
    ];
  }, [role, conflictCount, pendingCount, studentRegCount]);

  const handleNavClick = (id) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 tracking-tight text-base block leading-none">
              CampusEMS
            </span>
            <span className="text-[11px] font-medium text-slate-500">Phase 1 Portal</span>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Role Context Pill */}
      <div className="px-4 pt-4 pb-2">
        <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
            Workspace
          </span>
          <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
            {profile.roleLabel}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activePage === item.id ||
            (item.id === 'student-events' && activePage === 'student-detail') ||
            (item.id === 'manager-create' && activePage === 'manager-edit');
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}
                />
                {item.label}
              </span>
              {item.alertBadge ? (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-100 text-rose-700">
                  {item.alertBadge}
                </span>
              ) : item.badge ? (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-100 text-indigo-700">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Mock Profile Footer */}
      <div className="p-4 border-t border-slate-200 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {profile.initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{profile.name}</p>
            <p className="text-xs text-slate-500 truncate">{profile.department}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-50">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Left: Mobile menu toggle + Page Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                  {pageTitle}
                </h1>
              </div>
            </div>

            {/* Right: Role Switcher + User Badge */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Role Switcher Segmented Control */}
              <div
                className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200"
                role="group"
                aria-label="Switch demo role"
              >
                {[
                  { id: ROLES.STUDENT, label: 'Student', short: 'Student' },
                  { id: ROLES.MANAGER, label: 'Event Manager', short: 'Manager' },
                  { id: ROLES.ADMIN, label: 'Admin', short: 'Admin' },
                ].map((r) => {
                  const active = role === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => onRoleChange(r.id)}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span className="hidden sm:inline">{r.label}</span>
                      <span className="sm:hidden">{r.short}</span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop User Badge */}
              <div className="hidden xl:flex items-center gap-2 pl-3 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center justify-center">
                  {profile.initials}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-900">{profile.name}</p>
                  <p className="text-[11px] text-slate-500">{profile.roleLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Main Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

// ============================================================================
// 5. STUDENT ROLE SCREENS
// ============================================================================

function StudentEventsPage({
  events,
  venuesMap,
  registrations,
  currentStudentId,
  initialTab = 'browse',
  onSelectEvent,
  onRegister,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Students see Approved campus events
  const approvedEvents = useMemo(
    () =>
      events
        .filter((e) => e.status === 'Approved')
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [events]
  );

  // Student's own registrations map: eventId -> registration record
  const myRegMap = useMemo(() => {
    const map = {};
    registrations
      .filter((r) => r.studentId === currentStudentId)
      .forEach((r) => {
        map[r.eventId] = r;
      });
    return map;
  }, [registrations, currentStudentId]);

  const regCountByEvent = useMemo(() => {
    const counts = {};
    registrations.forEach((r) => {
      counts[r.eventId] = (counts[r.eventId] || 0) + 1;
    });
    return counts;
  }, [registrations]);

  const hasFilters = search || deptFilter !== 'All' || typeFilter !== 'All' || dateFilter;

  const clearFilters = () => {
    setSearch('');
    setDeptFilter('All');
    setTypeFilter('All');
    setDateFilter('');
  };

  const displayedEvents = useMemo(() => {
    const baseList =
      activeTab === 'my-registrations'
        ? approvedEvents.filter((e) => Boolean(myRegMap[e.id]))
        : approvedEvents;

    return baseList.filter((ev) => {
      if (deptFilter !== 'All' && ev.department !== deptFilter) return false;
      if (typeFilter !== 'All' && ev.type !== typeFilter) return false;
      if (dateFilter && ev.date !== dateFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const venueName = venuesMap[ev.venueId]?.name?.toLowerCase() || '';
        const match =
          ev.name.toLowerCase().includes(q) ||
          ev.department.toLowerCase().includes(q) ||
          ev.type.toLowerCase().includes(q) ||
          venueName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [approvedEvents, activeTab, myRegMap, deptFilter, typeFilter, dateFilter, search, venuesMap]);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {activeTab === 'my-registrations' ? 'My Registered Events' : 'Campus Events & Fests'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Discover workshops, TechNova competitions, seminars, and Utsav cultural nights.
          </p>
        </div>

        <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg self-start">
          <button
            onClick={() => setActiveTab('browse')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'browse'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Events ({approvedEvents.length})
          </button>
          <button
            onClick={() => setActiveTab('my-registrations')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'my-registrations'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Registrations ({Object.keys(myRegMap).length})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, venues, clubs..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by event type"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="All">All Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="lg:col-span-1 flex items-center">
            <Button
              variant="secondary"
              size="md"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="w-full"
              title="Clear all filters"
            >
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Event Cards Grid */}
      {displayedEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={
            activeTab === 'my-registrations'
              ? 'No registrations found'
              : 'No events match your filters'
          }
          description={
            activeTab === 'my-registrations'
              ? 'Browse upcoming fests and workshops to reserve your spot.'
              : 'Try adjusting your department, event type, or date filter.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={() => setActiveTab('browse')}>Browse All Events</Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {displayedEvents.map((ev) => {
            const venue = venuesMap[ev.venueId];
            const isRegistered = Boolean(myRegMap[ev.id]);
            const passId = myRegMap[ev.id]?.passId;
            const regCount = regCountByEvent[ev.id] || 0;
            const seatsLeft = Math.max(0, (ev.capacity || 100) - regCount);
            const isFull = seatsLeft === 0;

            return (
              <Card
                key={ev.id}
                className="overflow-hidden flex flex-col hover:border-indigo-300 hover:shadow-md transition-all group"
              >
                {/* Banner Header */}
                <div
                  onClick={() => onSelectEvent(ev.id)}
                  className="cursor-pointer"
                >
                  <EventBanner type={ev.type} department={ev.department} heightClass="h-36">
                    <div className="flex items-end justify-between">
                      <span className="text-xs font-medium text-indigo-100 bg-slate-900/35 px-2 py-0.5 rounded">
                        {formatDateReadable(ev.date, true)}
                      </span>
                      {isRegistered && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500 text-white shadow-xs">
                          <Check className="w-3 h-3" /> Registered
                        </span>
                      )}
                    </div>
                  </EventBanner>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col">
                  <h3
                    onClick={() => onSelectEvent(ev.id)}
                    className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors cursor-pointer line-clamp-1"
                  >
                    {ev.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 flex-1">
                    {ev.description}
                  </p>

                  {/* Metadata */}
                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{venue?.name || 'TBA'}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {isFull ? (
                          <span className="text-rose-600 font-medium">Event Full</span>
                        ) : (
                          <span>
                            <strong className="text-slate-700">{seatsLeft}</strong> seats left
                          </span>
                        )}
                      </span>
                      {passId && (
                        <span className="font-mono text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {passId}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectEvent(ev.id)}
                      className="flex-1"
                    >
                      Details
                    </Button>
                    {isRegistered ? (
                      <Button
                        variant="successOutline"
                        size="sm"
                        onClick={() => onSelectEvent(ev.id)}
                        className="flex-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Registered
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={isFull}
                        onClick={() => onRegister(ev)}
                        className="flex-1"
                      >
                        {isFull ? 'Full' : 'Register'}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StudentEventDetailPage({
  event,
  venue,
  registrationCount,
  studentRegistration,
  onBack,
  onRegister,
  onCancelRegistration,
}) {
  if (!event) {
    return (
      <EmptyState
        icon={Info}
        title="Event not found"
        description="This event may have been removed or is no longer available."
        action={<Button onClick={onBack}>Back to Events</Button>}
      />
    );
  }

  const capacity = event.capacity || venue?.capacity || 100;
  const fillPct = Math.min(100, Math.round((registrationCount / capacity) * 100));
  const seatsLeft = Math.max(0, capacity - registrationCount);
  const isFull = seatsLeft === 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Events
      </button>

      <Card className="overflow-hidden">
        {/* Hero Banner */}
        <EventBanner type={event.type} department={event.department} heightClass="h-52 sm:h-60">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {event.name}
            </h2>
            <p className="text-sm text-indigo-100">
              Organized by {event.department} · Coordinator: {event.organizerName}
            </p>
          </div>
        </EventBanner>

        {/* Body */}
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Description & Notes */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">
                About This Event
              </h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {event.description}
              </p>
            </div>

            {event.notes && (
              <div className="p-4 rounded-lg bg-indigo-50/70 border border-indigo-100 flex items-start gap-3">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-indigo-900 uppercase tracking-wide">
                    Attendee Instructions
                  </h4>
                  <p className="text-sm text-indigo-900/80 mt-1">{event.notes}</p>
                </div>
              </div>
            )}

            {/* Venue Details */}
            {venue && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  Venue Information
                </div>
                <div className="text-sm text-slate-700">
                  <p className="font-medium">{venue.name}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{venue.location}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {venue.amenities.map((a) => (
                    <span
                      key={a}
                      className="px-2 py-0.5 text-xs bg-white border border-slate-200 rounded text-slate-600"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Action & Schedule Summary */}
          <div className="space-y-5">
            <div className="p-5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateReadable(event.date, true)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Time</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Venue</p>
                  <p className="text-sm font-semibold text-slate-900">{venue?.name || 'TBA'}</p>
                </div>
              </div>

              {/* Capacity Progress Bar */}
              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Seat Availability</span>
                  <span className="text-slate-600">
                    {registrationCount} / {capacity} filled
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      fillPct >= 90 ? 'bg-rose-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  {isFull ? 'All seats have been claimed.' : `${seatsLeft} seats remaining`}
                </p>
              </div>

              {/* CTA */}
              {studentRegistration ? (
                <div className="pt-2 space-y-3">
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-center">
                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      You are registered!
                    </div>
                    <p className="text-xs text-emerald-700 mt-1">
                      Pass ID:{' '}
                      <span className="font-mono font-semibold">{studentRegistration.passId}</span>
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => onCancelRegistration(studentRegistration.id)}
                  >
                    Cancel Registration
                  </Button>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={isFull}
                  onClick={() => onRegister(event)}
                  className="w-full"
                >
                  {isFull ? 'Registration Closed' : 'Register for Event'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function RegistrationConfirmationModal({ confirmation, venuesMap, onClose, onViewRegistrations }) {
  if (!confirmation) return null;
  const { event, registration } = confirmation;
  const venue = venuesMap[event.venueId];

  return (
    <Modal isOpen={Boolean(confirmation)} onClose={onClose} maxWidth="max-w-md">
      <div className="text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900">Registration Confirmed!</h3>
          <p className="text-sm text-slate-600 mt-1">
            Your seat has been reserved. Keep your pass ID ready at the venue check-in desk.
          </p>
        </div>

        {/* Digital Pass Box */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-300">
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">
              Event Pass ID
            </span>
            <span className="font-mono text-sm font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
              {registration.passId}
            </span>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">{event.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {event.type} · {event.department}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div>
              <span className="text-slate-500 block">Date</span>
              <span className="font-medium text-slate-800">
                {formatDateReadable(event.date, true)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Time</span>
              <span className="font-medium text-slate-800">
                {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500 block">Venue</span>
              <span className="font-medium text-slate-800">
                {venue?.name || 'TBA'} ({venue?.location})
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Return to Events
          </Button>
          <Button variant="primary" className="flex-1" onClick={onViewRegistrations}>
            View My Registrations
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================================
// 6. EVENT MANAGER ROLE SCREENS
// ============================================================================

function ManagerDashboardPage({
  events,
  venuesMap,
  registrations,
  conflictingEventIds,
  managerId,
  onCreateClick,
  onEditEvent,
  onViewRegistrations,
  onDeleteEvent,
  onOpenTimeline,
}) {
  const [scope, setScope] = useState('mine'); // 'mine' | 'all'
  const [deleteTarget, setDeleteTarget] = useState(null);

  const myEvents = useMemo(
    () =>
      events
        .filter((e) => e.managerId === managerId)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [events, managerId]
  );

  const listedEvents = scope === 'mine' ? myEvents : events;

  const regCountByEvent = useMemo(() => {
    const counts = {};
    registrations.forEach((r) => {
      counts[r.eventId] = (counts[r.eventId] || 0) + 1;
    });
    return counts;
  }, [registrations]);

  const kpis = useMemo(() => {
    const totalRegs = myEvents.reduce((sum, ev) => sum + (regCountByEvent[ev.id] || 0), 0);
    const pendingCount = myEvents.filter((e) => e.status === 'Pending').length;
    const conflictCount = myEvents.filter((e) => conflictingEventIds.has(e.id)).length;
    return {
      totalEvents: myEvents.length,
      totalRegs,
      pendingCount,
      conflictCount,
    };
  }, [myEvents, regCountByEvent, conflictingEventIds]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Event Manager Dashboard</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Track venue approval status, resolve scheduling overlaps, and manage student sign-ups.
          </p>
        </div>
        <Button variant="primary" onClick={onCreateClick}>
          <Plus className="w-4 h-4" />
          Create Event
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">My Events</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{kpis.totalEvents}</p>
          <p className="text-xs text-slate-500 mt-1">Across upcoming fests</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Registrations</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{kpis.totalRegs}</p>
          <p className="text-xs text-slate-500 mt-1">Confirmed student passes</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Pending Approvals</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{kpis.pendingCount}</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting Admin review</p>
        </Card>
        <Card
          className={`p-4 sm:p-5 ${
            kpis.conflictCount > 0 ? 'border-rose-300 bg-rose-50/40' : ''
          }`}
        >
          <p className="text-xs font-medium text-slate-500">Active Conflicts</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              kpis.conflictCount > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {kpis.conflictCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {kpis.conflictCount > 0 ? 'Action needed on venue slot' : 'All bookings clear'}
          </p>
        </Card>
      </div>

      {/* Manager Conflict Callout */}
      {kpis.conflictCount > 0 && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                {kpis.conflictCount} of your events have a venue-time overlap
              </p>
              <p className="text-xs text-rose-700 mt-0.5">
                Edit the conflicting event to pick another slot or inspect availability on the Venue Timeline.
              </p>
            </div>
          </div>
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={() => onOpenTimeline('2026-12-04')}
            className="shrink-0"
          >
            Check Venue Timeline
          </Button>
        </div>
      )}

      {/* Managed Events Table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Scheduled Events</h3>
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 self-start">
            <button
              onClick={() => setScope('mine')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                scope === 'mine' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              My Events ({myEvents.length})
            </button>
            <button
              onClick={() => setScope('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                scope === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Campus ({events.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Date & Time</th>
                <th className="px-5 py-3">Venue</th>
                <th className="px-5 py-3">Registrations</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {listedEvents.map((ev) => {
                const venue = venuesMap[ev.venueId];
                const isConflict = conflictingEventIds.has(ev.id);
                const regCount = regCountByEvent[ev.id] || 0;

                return (
                  <tr
                    key={ev.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isConflict ? 'bg-rose-50/30' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ev.type} · {ev.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="text-slate-900 font-medium">{formatDateReadable(ev.date)}</p>
                      <p className="text-xs text-slate-500">
                        {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800">{venue?.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-500">{formatINR(ev.budget)}</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{regCount}</span>
                      <span className="text-slate-400"> / {ev.capacity}</span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={ev.status} />
                        {isConflict && (
                          <Badge variant="conflict">
                            <AlertTriangle className="w-3 h-3" />
                            Conflict
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => onViewRegistrations(ev.id)}
                          title="View Registrations"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">Registrations</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => onEditEvent(ev)}
                          title="Edit Event"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setDeleteTarget(ev)}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          title="Delete Event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Delete Confirmation Modal (Never using window.confirm) */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Event"
        subtitle="This action removes the event and releases its venue booking."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete{' '}
            <strong className="text-slate-900">{deleteTarget?.name}</strong>? Any associated
            venue conflicts will be recalculated automatically.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onDeleteEvent(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete Event
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function EventFormPage({
  mode = 'create',
  initialEvent = null,
  venues,
  allEvents,
  onSave,
  onCancel,
}) {
  const defaultVenue = venues.find((v) => v.status === 'Active') || venues[0];

  const [form, setForm] = useState(() =>
    initialEvent
      ? {
          name: initialEvent.name,
          date: initialEvent.date,
          startTime: initialEvent.startTime,
          endTime: initialEvent.endTime,
          venueId: initialEvent.venueId,
          type: initialEvent.type,
          department: initialEvent.department,
          description: initialEvent.description,
          capacity: String(initialEvent.capacity ?? ''),
          budget: String(initialEvent.budget ?? ''),
          notes: initialEvent.notes || '',
        }
      : {
          name: '',
          date: '2026-12-05',
          startTime: '10:00',
          endTime: '12:00',
          venueId: defaultVenue?.id || '',
          type: 'Technical Fest',
          department: 'Computer Science',
          description: '',
          capacity: String(Math.min(100, defaultVenue?.capacity || 100)),
          budget: '15000',
          notes: '',
        }
  );

  const [errors, setErrors] = useState({});

  const selectedVenue = useMemo(
    () => venues.find((v) => v.id === form.venueId),
    [venues, form.venueId]
  );

  // Live conflict check while filling out the form
  const liveConflicts = useMemo(
    () => checkCandidateConflicts(form, allEvents, initialEvent?.id || null),
    [form, allEvents, initialEvent]
  );

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // Sensibly adjust default capacity if user switches venue in Create mode and hasn't exceeded or cleared it
      if (key === 'venueId' && mode === 'create') {
        const nextVenue = venues.find((v) => v.id === value);
        if (nextVenue && Number(prev.capacity) > nextVenue.capacity) {
          next.capacity = String(nextVenue.capacity);
        }
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Event name is required.';
    else if (form.name.trim().length < 3) errs.name = 'Event name must be at least 3 characters.';

    if (!form.date) errs.date = 'Event date is required.';
    if (!form.startTime) errs.startTime = 'Start time is required.';
    if (!form.endTime) errs.endTime = 'End time is required.';

    if (form.startTime && form.endTime) {
      if (timeToMinutes(form.endTime) <= timeToMinutes(form.startTime)) {
        errs.endTime = 'End time must be after start time.';
      }
    }

    if (!form.venueId) {
      errs.venueId = 'Please select a venue.';
    } else if (selectedVenue?.status === 'Maintenance') {
      errs.venueId = 'This venue is currently under maintenance. Please choose an active venue.';
    }

    if (!form.description.trim()) {
      errs.description = 'Please provide a brief event description.';
    } else if (form.description.trim().length < 15) {
      errs.description = 'Description should be at least 15 characters for students.';
    }

    if (form.capacity !== '') {
      const cap = Number(form.capacity);
      if (Number.isNaN(cap) || cap <= 0) {
        errs.capacity = 'Capacity must be a positive number.';
      } else if (selectedVenue && cap > selectedVenue.capacity) {
        errs.capacity = `Capacity cannot exceed ${selectedVenue.name}'s limit of ${selectedVenue.capacity}.`;
      }
    }

    if (form.budget !== '') {
      const bud = Number(form.budget);
      if (Number.isNaN(bud) || bud < 0) {
        errs.budget = 'Budget must be zero or a positive amount.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      venueId: form.venueId,
      type: form.type,
      department: form.department,
      description: form.description.trim(),
      capacity: form.capacity ? Number(form.capacity) : selectedVenue?.capacity || 100,
      budget: form.budget ? Number(form.budget) : 0,
      notes: form.notes.trim(),
    };

    onSave(payload, initialEvent?.id || null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h2 className="text-xl font-semibold text-slate-900">
            {mode === 'edit' ? `Edit Event: ${initialEvent?.name}` : 'Create New Campus Event'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Fill in essential scheduling details first. New bookings are sent to Admin for venue approval.
          </p>
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-8" noValidate>
          {/* SECTION 1: ESSENTIAL FIELDS FIRST */}
          <div className="space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">1. Essential Event Details</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Required information used for scheduling, venue allocation, and student discovery.
              </p>
            </div>

            <Input
              label="Event Name"
              required
              placeholder="e.g., Cloud Native Hands-on Workshop"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              error={errors.name}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Date"
                type="date"
                required
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                error={errors.date}
              />
              <Input
                label="Start Time"
                type="time"
                required
                value={form.startTime}
                onChange={(e) => updateField('startTime', e.target.value)}
                error={errors.startTime}
              />
              <Input
                label="End Time"
                type="time"
                required
                value={form.endTime}
                onChange={(e) => updateField('endTime', e.target.value)}
                error={errors.endTime}
              />
            </div>

            <Select
              label="Venue"
              required
              value={form.venueId}
              onChange={(e) => updateField('venueId', e.target.value)}
              error={errors.venueId}
              hint={
                selectedVenue
                  ? `${selectedVenue.location} · Max capacity: ${selectedVenue.capacity} seats`
                  : undefined
              }
              options={venues.map((v) => ({
                value: v.id,
                label: `${v.name} (Capacity: ${v.capacity})${
                  v.status === 'Maintenance' ? ' — [Maintenance]' : ''
                }`,
              }))}
            />

            {/* Live Inline Conflict Warning */}
            {liveConflicts.length > 0 && (
              <div className="p-4 rounded-lg bg-rose-50 border border-rose-300 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-sm text-rose-900">
                  <p className="font-semibold">Venue Scheduling Conflict Detected</p>
                  <p className="text-xs text-rose-800 mt-1">
                    {selectedVenue?.name} already has{' '}
                    {liveConflicts.length === 1 ? 'a booking' : `${liveConflicts.length} bookings`}{' '}
                    overlapping this time slot on {formatDateReadable(form.date)}:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs font-medium text-rose-800 list-disc list-inside">
                    {liveConflicts.map((c) => (
                      <li key={c.id}>
                        {c.name} ({formatTime12h(c.startTime)} – {formatTime12h(c.endTime)}) ·{' '}
                        {c.status}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-rose-700 mt-2">
                    You may still submit for Admin review, or choose a different time/venue to avoid rejection.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Event Type"
                required
                value={form.type}
                onChange={(e) => updateField('type', e.target.value)}
                options={EVENT_TYPES}
              />
              <Select
                label="Department / Club"
                required
                value={form.department}
                onChange={(e) => updateField('department', e.target.value)}
                options={DEPARTMENTS}
              />
            </div>

            <Textarea
              label="Description"
              required
              rows={4}
              placeholder="Summarize the agenda, speakers, prerequisites, and why students should attend..."
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              error={errors.description}
            />
          </div>

          {/* SECTION DIVIDER */}
          <hr className="border-slate-200" />

          {/* SECTION 2: OPTIONAL FIELDS BELOW */}
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Optional Planning & Logistics
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sensible defaults are pre-filled. Adjust seat caps, budget estimates, or attendee notes as needed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Registration Capacity"
                type="number"
                min="1"
                max={selectedVenue?.capacity || 1000}
                value={form.capacity}
                onChange={(e) => updateField('capacity', e.target.value)}
                error={errors.capacity}
                hint={
                  selectedVenue
                    ? `Defaults to venue limit (max ${selectedVenue.capacity})`
                    : 'Maximum student registrations allowed'
                }
              />
              <Input
                label="Estimated Budget (INR)"
                type="number"
                min="0"
                step="500"
                value={form.budget}
                onChange={(e) => updateField('budget', e.target.value)}
                error={errors.budget}
                hint="Used for Admin fest budget tracking (₹)"
              />
            </div>

            <Textarea
              label="Registration Notes (Optional)"
              rows={2}
              placeholder="e.g., Bring laptops, college ID required at entrance, team size limits..."
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
            />
          </div>

          {/* Form Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {mode === 'edit' ? 'Save Changes' : 'Submit Event Request'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function EventRegistrationsPage({
  events,
  venuesMap,
  registrations,
  selectedEventId,
  onSelectEventId,
  onNotify,
}) {
  const [search, setSearch] = useState('');

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0],
    [events, selectedEventId]
  );

  const eventRegs = useMemo(() => {
    if (!activeEvent) return [];
    return registrations.filter((r) => r.eventId === activeEvent.id);
  }, [registrations, activeEvent]);

  const filteredRegs = useMemo(() => {
    if (!search.trim()) return eventRegs;
    const q = search.toLowerCase();
    return eventRegs.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.rollNo.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.passId.toLowerCase().includes(q)
    );
  }, [eventRegs, search]);

  const capacity = activeEvent?.capacity || 100;
  const fillPct = Math.min(100, Math.round((eventRegs.length / capacity) * 100));

  const handleExportCSV = () => {
    if (!activeEvent) return;
    const headers = [
      'Pass ID',
      'Student Name',
      'Roll Number',
      'Department',
      'Email',
      'Registered On',
      'Status',
    ];
    const rows = filteredRegs.map((r) => [
      r.passId,
      r.studentName,
      r.rollNo,
      r.department,
      r.email,
      r.registeredAt,
      r.status,
    ]);
    const safeName = activeEvent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ok = exportRowsToCSV(`${safeName}-registrations.csv`, headers, rows);
    if (ok) {
      onNotify(`Exported ${rows.length} registration records to CSV.`);
    } else {
      onNotify('Failed to export CSV file.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Event Registrations</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Inspect confirmed attendees, monitor seat fill rates, and export check-in rosters.
          </p>
        </div>

        <div className="w-full md:w-80">
          <Select
            label="Select Event"
            value={activeEvent?.id || ''}
            onChange={(e) => onSelectEventId(e.target.value)}
            options={events.map((ev) => ({
              value: ev.id,
              label: `${ev.name} (${formatDateReadable(ev.date)})`,
            }))}
          />
        </div>
      </div>

      {/* Selected Event Fill Summary */}
      {activeEvent && (
        <Card className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-slate-900">{activeEvent.name}</h3>
                <StatusBadge status={activeEvent.status} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {formatDateReadable(activeEvent.date, true)} · {formatTime12h(activeEvent.startTime)}{' '}
                – {formatTime12h(activeEvent.endTime)} ·{' '}
                {venuesMap[activeEvent.venueId]?.name || 'TBA'}
              </p>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">Registered</span>
                <span className="font-bold text-slate-900">
                  {eventRegs.length} / {capacity}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Fill Rate</span>
                <span className="font-bold text-indigo-600">{fillPct}%</span>
              </div>
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </Card>
      )}

      {/* Search & Export Toolbar + Roster Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, roll no, dept..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredRegs.length === 0}
          >
            <Download className="w-4 h-4" />
            Export CSV ({filteredRegs.length})
          </Button>
        </div>

        {filteredRegs.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">No registrations yet</p>
            <p className="text-xs text-slate-500 mt-1">
              {search
                ? 'No attendees match your search term.'
                : 'Registrations will appear here as students sign up.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Student Name</th>
                  <th className="px-5 py-3">Roll Number</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Registered On</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredRegs.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{reg.studentName}</p>
                      <p className="text-[11px] font-mono text-slate-400">{reg.passId}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{reg.rollNo}</td>
                    <td className="px-5 py-3.5 text-slate-700">{reg.department}</td>
                    <td className="px-5 py-3.5 text-slate-600">{reg.email}</td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatDateReadable(reg.registeredAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={reg.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================================================
// 7. ADMIN ROLE SCREENS
// ============================================================================

function AdminDashboardPage({
  events,
  venues,
  venuesMap,
  users,
  conflicts,
  conflictingEventIds,
  onUpdateEventStatus,
  onViewTimelineDate,
}) {
  const [approvalTab, setApprovalTab] = useState('Pending');

  const counts = useMemo(() => {
    return {
      pending: events.filter((e) => e.status === 'Pending').length,
      approved: events.filter((e) => e.status === 'Approved').length,
      rejected: events.filter((e) => e.status === 'Rejected').length,
      activeVenues: venues.filter((v) => v.status === 'Active').length,
      totalUsers: users.length,
    };
  }, [events, venues, users]);

  const filteredBookings = useMemo(() => {
    const list =
      approvalTab === 'All' ? events : events.filter((e) => e.status === approvalTab);
    return [...list].sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
    );
  }, [events, approvalTab]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Administration Overview</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Approve venue bookings, resolve scheduling overlaps, and oversee campus resources.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Pending Approvals</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{counts.pending}</p>
          <p className="text-xs text-slate-500 mt-1">Venue requests in queue</p>
        </Card>
        <Card
          className={`p-4 sm:p-5 ${
            conflicts.length > 0 ? 'border-rose-300 bg-rose-50/40' : ''
          }`}
        >
          <p className="text-xs font-medium text-slate-500">Active Conflicts</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              conflicts.length > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {conflicts.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {conflicts.length > 0 ? 'Overlapping venue pairs' : 'Zero scheduling overlaps'}
          </p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Active Venues</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {counts.activeVenues}{' '}
            <span className="text-sm font-normal text-slate-400">/ {venues.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Available for fest booking</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Users</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{counts.totalUsers}</p>
          <p className="text-xs text-slate-500 mt-1">Students, managers & staff</p>
        </Card>
      </div>

      {/* CONFLICT WARNING PANEL */}
      {conflicts.length > 0 ? (
        <div className="rounded-lg border-2 border-rose-300 bg-rose-50/70 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 bg-rose-100/80 border-b border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-rose-950">
                  Venue Conflict Warning Panel ({conflicts.length} Active{' '}
                  {conflicts.length === 1 ? 'Overlap' : 'Overlaps'})
                </h3>
                <p className="text-xs text-rose-800">
                  Two or more non-rejected bookings occupy the same venue at overlapping times.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-rose-200/80">
            {conflicts.map((conflict) => {
              const venue = venuesMap[conflict.venueId];
              // Choose the Pending event as the default conflict reject target if one is Pending
              const targetToReject =
                conflict.eventB.status === 'Pending'
                  ? conflict.eventB
                  : conflict.eventA.status === 'Pending'
                  ? conflict.eventA
                  : conflict.eventB;

              return (
                <div
                  key={conflict.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/75"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                        <MapPin className="w-3 h-3" />
                        {venue?.name}
                      </span>
                      <span className="font-medium text-slate-700">
                        {formatDateReadable(conflict.date, true)}
                      </span>
                      <span className="font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                        Overlap: {formatTime12h(conflict.overlapStart)} –{' '}
                        {formatTime12h(conflict.overlapEnd)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[conflict.eventA, conflict.eventB].map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2.5 rounded-lg bg-white border border-rose-200 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {ev.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)} ·{' '}
                              {ev.department}
                            </p>
                          </div>
                          <StatusBadge status={ev.status} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onViewTimelineDate(conflict.date)}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      View on Timeline
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onUpdateEventStatus(targetToReject.id, 'Rejected')}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject "{targetToReject.name.slice(0, 18)}
                      {targetToReject.name.length > 18 ? '…' : ''}"
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              No Venue Scheduling Conflicts
            </p>
            <p className="text-xs text-emerald-700">
              All approved and pending campus venue bookings have clean, non-overlapping time slots.
            </p>
          </div>
        </div>
      )}

      {/* VENUE BOOKING APPROVAL LIST */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Venue Booking Approval List</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review organizer requests and approve or reject venue allocations.
            </p>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 self-start overflow-x-auto max-w-full">
            {[
              { id: 'Pending', label: `Pending (${counts.pending})` },
              { id: 'All', label: `All (${events.length})` },
              { id: 'Approved', label: `Approved (${counts.approved})` },
              { id: 'Rejected', label: `Rejected (${counts.rejected})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setApprovalTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  approvalTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">No bookings in this view</p>
            <p className="text-xs text-slate-500 mt-1">
              Switch tabs to inspect other booking requests.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Event & Organizer</th>
                  <th className="px-5 py-3">Venue</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Budget</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredBookings.map((ev) => {
                  const venue = venuesMap[ev.venueId];
                  const isConflict = conflictingEventIds.has(ev.id);

                  return (
                    <tr
                      key={ev.id}
                      className={`hover:bg-slate-50/70 ${isConflict ? 'bg-rose-50/25' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{ev.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.organizerName} · {ev.department}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800 font-medium">{venue?.name || 'TBA'}</p>
                        <p className="text-xs text-slate-500">Cap: {ev.capacity}</p>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="text-slate-900">{formatDateReadable(ev.date)}</p>
                        <p className="text-xs text-slate-500">
                          {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-700 font-medium">
                        {formatINR(ev.budget)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={ev.status} />
                          {isConflict && (
                            <Badge variant="conflict">
                              <AlertTriangle className="w-3 h-3" />
                              Conflict
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="successOutline"
                            size="xs"
                            disabled={ev.status === 'Approved'}
                            onClick={() => onUpdateEventStatus(ev.id, 'Approved')}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </Button>
                          <Button
                            variant="dangerOutline"
                            size="xs"
                            disabled={ev.status === 'Rejected'}
                            onClick={() => onUpdateEventStatus(ev.id, 'Rejected')}
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function VenueManagementPage({ venues, events, onAddVenue, onUpdateVenue, onToggleVenueStatus }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [form, setForm] = useState({
    name: '',
    location: '',
    capacity: '100',
    amenities: '',
    status: 'Active',
  });
  const [errors, setErrors] = useState({});

  const bookingCountByVenue = useMemo(() => {
    const map = {};
    events
      .filter((e) => e.status !== 'Rejected')
      .forEach((e) => {
        map[e.venueId] = (map[e.venueId] || 0) + 1;
      });
    return map;
  }, [events]);

  const openAdd = () => {
    setEditingVenue(null);
    setForm({ name: '', location: '', capacity: '120', amenities: 'Projector, AC, Audio System', status: 'Active' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (venue) => {
    setEditingVenue(venue);
    setForm({
      name: venue.name,
      location: venue.location,
      capacity: String(venue.capacity),
      amenities: venue.amenities.join(', '),
      status: venue.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Venue name is required.';
    if (!form.location.trim()) errs.location = 'Building or location is required.';
    const cap = Number(form.capacity);
    if (!cap || cap <= 0) errs.capacity = 'Capacity must be a positive number.';
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    const payload = {
      name: form.name.trim(),
      location: form.location.trim(),
      capacity: cap,
      amenities: form.amenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: form.status,
    };

    if (editingVenue) {
      onUpdateVenue(editingVenue.id, payload);
    } else {
      onAddVenue(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Venue Management</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage auditoriums, seminar halls, labs, and outdoor campus spaces.
          </p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus className="w-4 h-4" />
          Add Venue
        </Button>
      </div>

      {/* Venues Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {venues.map((venue) => {
          const bookings = bookingCountByVenue[venue.id] || 0;
          const isMaint = venue.status === 'Maintenance';
          return (
            <Card
              key={venue.id}
              className={`p-5 flex flex-col justify-between ${
                isMaint ? 'bg-slate-50/70 border-amber-200' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        isMaint
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{venue.name}</h3>
                      <p className="text-xs text-slate-500">{venue.location}</p>
                    </div>
                  </div>
                  <StatusBadge status={venue.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Seating Capacity</span>
                    <span className="font-semibold text-slate-900 text-sm">
                      {venue.capacity} seats
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Active Bookings</span>
                    <span className="font-semibold text-indigo-600 text-sm">
                      {bookings} {bookings === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium text-slate-500 mb-1.5">Amenities</p>
                  <div className="flex flex-wrap gap-1.5">
                    {venue.amenities.length > 0 ? (
                      venue.amenities.map((am) => (
                        <span
                          key={am}
                          className="px-2 py-0.5 text-xs bg-white border border-slate-200 rounded text-slate-600"
                        >
                          {am}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">Standard setup</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => openEdit(venue)}
                  className="flex-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Details
                </Button>
                <Button
                  variant={isMaint ? 'successOutline' : 'secondary'}
                  size="xs"
                  onClick={() => onToggleVenueStatus(venue.id)}
                  className="flex-1"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {isMaint ? 'Mark Active' : 'Maintenance'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add/Edit Venue Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVenue ? 'Edit Venue' : 'Add Campus Venue'}
        subtitle="Configure capacity, location, and available facilities."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Venue Name"
            required
            placeholder="e.g., Seminar Hall B"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
          />
          <Input
            label="Building & Floor"
            required
            placeholder="e.g., Science Block, 1st Floor"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            error={errors.location}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Capacity"
              type="number"
              required
              min="1"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              error={errors.capacity}
            />
            <Select
              label="Operational Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={['Active', 'Maintenance']}
            />
          </div>
          <Input
            label="Amenities (comma-separated)"
            placeholder="Projector, AC, Stage Lighting, Podium"
            value={form.amenities}
            onChange={(e) => setForm({ ...form, amenities: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingVenue ? 'Save Venue' : 'Add Venue'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function UserManagementPage({ users, onAddUser, onChangeUserRole, onToggleUserStatus }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    department: 'Computer Science',
    role: ROLES.STUDENT,
  });
  const [errors, setErrors] = useState({});

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, roleFilter, search]);

  const handleAdd = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Full name is required.';
    if (!form.email.trim() || !form.email.includes('@'))
      errs.email = 'A valid campus email is required.';
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onAddUser({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      department: form.department,
      role: form.role,
    });
    setForm({ name: '', email: '', department: 'Computer Science', role: ROLES.STUDENT });
    setErrors({});
    setAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">User Management</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Assign event manager privileges, audit campus accounts, and manage user status.
          </p>
        </div>
        <Button variant="primary" onClick={() => setAddOpen(true)}>
          <UserPlus className="w-4 h-4" />
          Add User
        </Button>
      </div>

      <Card className="overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or department..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter users by role"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          >
            <option value="All">All Roles ({users.length})</option>
            <option value={ROLES.STUDENT}>Students</option>
            <option value={ROLES.MANAGER}>Event Managers</option>
            <option value={ROLES.ADMIN}>Admins</option>
          </select>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Assigned Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredUsers.map((user) => {
                const initials = user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{user.name}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{user.department}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={user.role}
                        onChange={(e) => onChangeUserRole(user.id, e.target.value)}
                        aria-label={`Change role for ${user.name}`}
                        className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                      >
                        <option value={ROLES.STUDENT}>Student</option>
                        <option value={ROLES.MANAGER}>Event Manager</option>
                        <option value={ROLES.ADMIN}>Admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={user.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant={user.status === 'Active' ? 'dangerOutline' : 'successOutline'}
                        size="xs"
                        onClick={() => onToggleUserStatus(user.id)}
                      >
                        {user.status === 'Active' ? 'Suspend' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add User Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Campus User"
        subtitle="Create a mock user record for Phase 1 testing."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <Input
            label="Full Name"
            required
            placeholder="e.g., Meera Krishnan"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
          />
          <Input
            label="Campus Email"
            type="email"
            required
            placeholder="meera.k@campus.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={errors.email}
          />
          <Select
            label="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            options={[...DEPARTMENTS, 'Administration']}
          />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={[
              { value: ROLES.STUDENT, label: 'Student' },
              { value: ROLES.MANAGER, label: 'Event Manager' },
              { value: ROLES.ADMIN, label: 'Admin' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add User
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 8. SHARED SCHEDULING & VENUES SCREENS
// ============================================================================

function EventQuickViewModal({
  event,
  venue,
  isConflict,
  role,
  onClose,
  onStudentOpenDetail,
  onAdminUpdateStatus,
  onOpenTimeline,
}) {
  if (!event) return null;

  return (
    <Modal isOpen={Boolean(event)} onClose={onClose} maxWidth="max-w-lg">
      <div className="-m-6 mb-5">
        <EventBanner type={event.type} department={event.department} heightClass="h-32">
          <div className="flex items-end justify-between gap-2">
            <h3 className="text-lg font-bold text-white leading-tight">{event.name}</h3>
            <StatusBadge status={event.status} />
          </div>
        </EventBanner>
      </div>

      <div className="space-y-4">
        {isConflict && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-900">Venue Conflict Active</p>
              <p className="mt-0.5">
                This booking overlaps with another event in {venue?.name} on{' '}
                {formatDateReadable(event.date)}.
              </p>
            </div>
          </div>
        )}

        <p className="text-sm text-slate-600 leading-relaxed">{event.description}</p>

        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">Date</span>
            <span className="font-semibold text-slate-900">
              {formatDateReadable(event.date, true)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Time</span>
            <span className="font-semibold text-slate-900">
              {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Venue</span>
            <span className="font-semibold text-slate-900">{venue?.name || 'TBA'}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Coordinator</span>
            <span className="font-semibold text-slate-900">{event.organizerName}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
          {role === ROLES.STUDENT && event.status === 'Approved' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                onStudentOpenDetail(event.id);
              }}
            >
              Open Event & Register
            </Button>
          )}
          {role !== ROLES.STUDENT && onOpenTimeline && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onOpenTimeline(event.date);
              }}
            >
              <Clock className="w-3.5 h-3.5" />
              View on Timeline
            </Button>
          )}
          {role === ROLES.ADMIN && (
            <>
              <Button
                variant="successOutline"
                size="sm"
                disabled={event.status === 'Approved'}
                onClick={() => {
                  onAdminUpdateStatus(event.id, 'Approved');
                  onClose();
                }}
              >
                <Check className="w-3.5 h-3.5" />
                Approve
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                disabled={event.status === 'Rejected'}
                onClick={() => {
                  onAdminUpdateStatus(event.id, 'Rejected');
                  onClose();
                }}
              >
                <X className="w-3.5 h-3.5" />
                Reject
              </Button>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CalendarViewPage({
  events,
  venuesMap,
  conflictingEventIds,
  role,
  onSelectEventModal,
}) {
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week'
  // Default focus to Dec 4, 2026 so seeded TechNova & Utsav fest events are immediately visible
  const [anchorDate, setAnchorDate] = useState(() => new Date(2026, 11, 4));

  // Students only see Approved events; Managers & Admins see Approved + Pending
  const visibleEvents = useMemo(() => {
    return events.filter((e) =>
      role === ROLES.STUDENT ? e.status === 'Approved' : e.status !== 'Rejected'
    );
  }, [events, role]);

  const eventsByDate = useMemo(() => {
    const map = {};
    visibleEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return map;
  }, [visibleEvents]);

  const toISODate = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(
      2,
      '0'
    )}`;

  const navigatePrev = () => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'month') next.setMonth(next.getMonth() - 1);
      else next.setDate(next.getDate() - 7);
      return next;
    });
  };

  const navigateNext = () => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'month') next.setMonth(next.getMonth() + 1);
      else next.setDate(next.getDate() + 7);
      return next;
    });
  };

  const goToFestWeek = () => setAnchorDate(new Date(2026, 11, 4));

  // Build Month Grid cells (35 or 42 days starting on Sunday)
  const monthDays = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      cells.push({
        date: d,
        iso: toISODate(d),
        inCurrentMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [anchorDate]);

  // Build Week Grid days (Sun -> Sat around anchorDate)
  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push({ date: d, iso: toISODate(d) });
    }
    return days;
  }, [anchorDate]);

  const headerLabel = useMemo(() => {
    if (viewMode === 'month') {
      return anchorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    }
    const start = weekDays[0].date;
    const end = weekDays[6].date;
    return `${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString(
      'en-IN',
      { day: 'numeric', month: 'short', year: 'numeric' }
    )}`;
  }, [viewMode, anchorDate, weekDays]);

  return (
    <div className="space-y-5">
      {/* Calendar Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Campus Events Calendar</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Color-coded schedule across all departments. Click any event for details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
            <button
              onClick={navigatePrev}
              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={goToFestWeek}
              className="px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              Fest Week
            </button>
            <button
              onClick={navigateNext}
              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'month' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'week' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Week
            </button>
          </div>
        </div>
      </div>

      {/* Period Title + Color Legend */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-900">{headerLabel}</h3>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {EVENT_TYPES.map((t) => (
            <span
              key={t}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${EVENT_TYPE_STYLES[t].pill}`}
            >
              <span className={`w-2 h-2 rounded-full ${EVENT_TYPE_STYLES[t].dot}`} />
              {t}
            </span>
          ))}
          {role !== ROLES.STUDENT && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
              <AlertTriangle className="w-3 h-3 text-rose-600" />
              Conflict
            </span>
          )}
        </div>
      </Card>

      {/* MONTH MODE */}
      {viewMode === 'month' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                {monthDays.map((cell) => {
                  const dayEvents = eventsByDate[cell.iso] || [];
                  const isToday = cell.iso === '2026-11-30';
                  const hasDayConflict =
                    role !== ROLES.STUDENT &&
                    dayEvents.some((ev) => conflictingEventIds.has(ev.id));

                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[118px] p-2 flex flex-col gap-1 ${
                        cell.inCurrentMonth ? 'bg-white' : 'bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span
                          className={`text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                            isToday
                              ? 'bg-indigo-600 text-white'
                              : cell.inCurrentMonth
                              ? 'text-slate-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        {hasDayConflict && (
                          <span
                            className="w-2 h-2 rounded-full bg-rose-600"
                            title="Venue conflict on this date"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        {dayEvents.map((ev) => {
                          const style = EVENT_TYPE_STYLES[ev.type] || EVENT_TYPE_STYLES.Seminar;
                          const isConf =
                            role !== ROLES.STUDENT && conflictingEventIds.has(ev.id);

                          return (
                            <button
                              key={ev.id}
                              onClick={() => onSelectEventModal(ev)}
                              className={`w-full text-left px-1.5 py-1 rounded border text-[11px] leading-tight transition-opacity hover:opacity-85 cursor-pointer flex items-center gap-1 ${
                                isConf
                                  ? 'bg-rose-50 text-rose-900 border-rose-400 font-semibold'
                                  : style.pill
                              }`}
                              title={`${ev.name} (${formatTime12h(ev.startTime)})`}
                            >
                              {isConf && (
                                <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                              )}
                              <span className="truncate flex-1">
                                <span className="font-semibold">{ev.startTime}</span> {ev.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      ) : (
        /* WEEK MODE */
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const dayEvents = eventsByDate[day.iso] || [];
            const isToday = day.iso === '2026-11-30';

            return (
              <Card key={day.iso} className="flex flex-col overflow-hidden min-h-[240px]">
                <div
                  className={`px-3 py-2.5 border-b border-slate-200 flex items-center justify-between ${
                    isToday ? 'bg-indigo-50' : 'bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-[11px] uppercase font-semibold text-slate-500">
                      {day.date.toLocaleDateString('en-IN', { weekday: 'short' })}
                    </p>
                    <p
                      className={`text-sm font-bold ${
                        isToday ? 'text-indigo-700' : 'text-slate-900'
                      }`}
                    >
                      {day.date.getDate()}{' '}
                      {day.date.toLocaleDateString('en-IN', { month: 'short' })}
                    </p>
                  </div>
                  {dayEvents.length > 0 && (
                    <span className="text-[11px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {dayEvents.length}
                    </span>
                  )}
                </div>

                <div className="p-2 space-y-2 flex-1 bg-white">
                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No events</p>
                  ) : (
                    dayEvents.map((ev) => {
                      const style = EVENT_TYPE_STYLES[ev.type] || EVENT_TYPE_STYLES.Seminar;
                      const isConf = role !== ROLES.STUDENT && conflictingEventIds.has(ev.id);

                      return (
                        <button
                          key={ev.id}
                          onClick={() => onSelectEventModal(ev)}
                          className={`w-full text-left p-2 rounded-lg border border-l-4 transition-all hover:shadow-xs cursor-pointer ${
                            isConf
                              ? 'bg-rose-50 border-rose-300 border-l-rose-600'
                              : `bg-white border-slate-200 ${style.accent} hover:border-indigo-300`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold text-slate-500">
                              {formatTime12h(ev.startTime)}
                            </span>
                            {isConf && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-700">
                                <AlertTriangle className="w-3 h-3" />
                                Conflict
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-900 mt-0.5 line-clamp-2">
                            {ev.name}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 truncate">
                            {venuesMap[ev.venueId]?.name}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VenueTimelinePage({
  venues,
  events,
  conflicts,
  conflictingEventIds,
  selectedDate,
  onDateChange,
  onSelectEventModal,
}) {
  const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const START_MIN = 8 * 60; // 08:00
  const END_MIN = 20 * 60; // 20:00
  const TOTAL_MIN = END_MIN - START_MIN; // 720 mins

  const FEST_DATES = [
    { iso: '2026-12-03', label: 'Dec 3' },
    { iso: '2026-12-04', label: 'Dec 4' },
    { iso: '2026-12-05', label: 'Dec 5' },
    { iso: '2026-12-06', label: 'Dec 6' },
    { iso: '2026-12-07', label: 'Dec 7' },
  ];

  // Track which dates have active conflicts for quick-select date pills
  const conflictDates = useMemo(() => {
    const set = new Set();
    conflicts.forEach((c) => set.add(c.date));
    return set;
  }, [conflicts]);

  const dayConflicts = useMemo(
    () => conflicts.filter((c) => c.date === selectedDate),
    [conflicts, selectedDate]
  );

  // Build stacked lane layout per venue so overlapping bookings NEVER obscure one another
  const venueRows = useMemo(() => {
    return venues.map((venue) => {
      const venueEvents = events
        .filter((e) => e.venueId === venue.id && e.date === selectedDate && e.status !== 'Rejected')
        .sort((a, b) => {
          const sDiff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
          if (sDiff !== 0) return sDiff;
          return timeToMinutes(b.endTime) - timeToMinutes(a.endTime);
        });

      const laneEnds = [];
      const positionedEvents = venueEvents.map((ev) => {
        const s = Math.max(START_MIN, Math.min(END_MIN, timeToMinutes(ev.startTime)));
        const e = Math.max(s + 15, Math.min(END_MIN, timeToMinutes(ev.endTime)));

        let lane = laneEnds.findIndex((endMin) => endMin <= s);
        if (lane === -1) {
          lane = laneEnds.length;
          laneEnds.push(e);
        } else {
          laneEnds[lane] = e;
        }

        return {
          ...ev,
          lane,
          leftPct: ((s - START_MIN) / TOTAL_MIN) * 100,
          widthPct: ((e - s) / TOTAL_MIN) * 100,
          isConflict: conflictingEventIds.has(ev.id),
        };
      });

      const venueConflicts = dayConflicts.filter((c) => c.venueId === venue.id);
      const overlapBands = venueConflicts.map((c) => {
        const s = Math.max(START_MIN, timeToMinutes(c.overlapStart));
        const e = Math.min(END_MIN, timeToMinutes(c.overlapEnd));
        return {
          id: c.id,
          leftPct: ((s - START_MIN) / TOTAL_MIN) * 100,
          widthPct: ((e - s) / TOTAL_MIN) * 100,
          label: `${formatTime12h(c.overlapStart)} – ${formatTime12h(c.overlapEnd)}`,
        };
      });

      return {
        venue,
        events: positionedEvents,
        laneCount: Math.max(1, laneEnds.length),
        overlapBands,
        hasConflict: venueConflicts.length > 0,
      };
    });
  }, [venues, events, selectedDate, conflictingEventIds, dayConflicts, START_MIN, END_MIN, TOTAL_MIN]);

  return (
    <div className="space-y-5">
      {/* Header & Date Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Venue Allocation Timeline</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Visual hourly schedule (08:00 – 20:00) per venue with automatic overlap highlighting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick-Select Fest Dates */}
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
            {FEST_DATES.map((d) => {
              const active = selectedDate === d.iso;
              const hasConf = conflictDates.has(d.iso);
              return (
                <button
                  key={d.iso}
                  onClick={() => onDateChange(d.iso)}
                  className={`relative px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {d.label}
                  {hasConf && (
                    <span
                      className={`w-2 h-2 rounded-full ${active ? 'bg-rose-300' : 'bg-rose-500'}`}
                      title="Conflicts on this date"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            aria-label="Select timeline date"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Prominent Conflict Banner for Selected Date */}
      {dayConflicts.length > 0 && (
        <div className="p-4 rounded-lg bg-rose-50 border-2 border-rose-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-rose-950">
              {dayConflicts.length} Scheduling {dayConflicts.length === 1 ? 'Conflict' : 'Conflicts'}{' '}
              Detected on {formatDateReadable(selectedDate, true)}
            </p>
            <p className="text-xs text-rose-800 mt-0.5">
              Overlapping bookings are stacked in bold red lanes with shaded overlap zones below. Click any conflicting block to inspect or resolve.
            </p>
          </div>
        </div>
      )}

      {/* Timeline Grid Card */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[860px]">
            {/* Time Axis Header */}
            <div className="flex border-b border-slate-200 bg-slate-50">
              <div className="w-56 shrink-0 sticky left-0 z-20 bg-slate-50 px-4 py-3 border-r border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Campus Venue
              </div>
              <div className="flex-1 relative h-10">
                {HOURS.map((hour, idx) => {
                  const pct = (idx / (HOURS.length - 1)) * 100;
                  return (
                    <div
                      key={hour}
                      className="absolute top-0 bottom-0 flex items-center"
                      style={{ left: `${pct}%` }}
                    >
                      <span
                        className={`text-[11px] font-medium text-slate-500 ${
                          idx === 0
                            ? 'translate-x-1'
                            : idx === HOURS.length - 1
                            ? '-translate-x-full pr-1'
                            : '-translate-x-1/2'
                        }`}
                      >
                        {String(hour).padStart(2, '0')}:00
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Venue Rows */}
            <div className="divide-y divide-slate-200">
              {venueRows.map(({ venue, events: vEvents, laneCount, overlapBands, hasConflict }) => {
                const LANE_H = 58;
                const rowHeight = laneCount * LANE_H + 16;

                return (
                  <div
                    key={venue.id}
                    className={`flex ${hasConflict ? 'bg-rose-50/20' : 'bg-white'}`}
                  >
                    {/* Left Sticky Venue Info Cell */}
                    <div
                      className={`w-56 shrink-0 sticky left-0 z-10 px-4 py-3 border-r border-slate-200 flex flex-col justify-center ${
                        hasConflict ? 'bg-rose-50/90' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {venue.name}
                        </p>
                        {hasConflict && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white shrink-0">
                            CONFLICT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Cap: {venue.capacity} ·{' '}
                        <span
                          className={
                            venue.status === 'Maintenance'
                              ? 'text-amber-600 font-medium'
                              : 'text-slate-500'
                          }
                        >
                          {venue.status}
                        </span>
                      </p>
                    </div>

                    {/* Right Timeline Track */}
                    <div className="flex-1 relative" style={{ height: `${rowHeight}px` }}>
                      {/* Vertical Hourly Gridlines */}
                      {HOURS.map((hour, idx) => {
                        const pct = (idx / (HOURS.length - 1)) * 100;
                        return (
                          <div
                            key={hour}
                            className="absolute top-0 bottom-0 border-l border-slate-100 pointer-events-none"
                            style={{ left: `${pct}%` }}
                          />
                        );
                      })}

                      {/* Shaded Red Overlap Bands */}
                      {overlapBands.map((band) => (
                        <div
                          key={band.id}
                          className="absolute top-0 bottom-0 bg-rose-500/15 border-x border-dashed border-rose-500/70 pointer-events-none z-0"
                          style={{
                            left: `${band.leftPct}%`,
                            width: `${band.widthPct}%`,
                          }}
                          title={`Overlap window: ${band.label}`}
                        />
                      ))}

                      {/* Event Blocks */}
                      {vEvents.map((ev) => {
                        const topPx = 8 + ev.lane * LANE_H;
                        const style = EVENT_TYPE_STYLES[ev.type] || EVENT_TYPE_STYLES.Seminar;

                        return (
                          <button
                            key={ev.id}
                            onClick={() => onSelectEventModal(ev)}
                            style={{
                              left: `${ev.leftPct}%`,
                              width: `${Math.max(ev.widthPct, 6)}%`,
                              top: `${topPx}px`,
                              height: `${LANE_H - 8}px`,
                            }}
                            className={`absolute z-10 px-2.5 py-1.5 rounded-lg text-left transition-all hover:shadow-md overflow-hidden flex flex-col justify-center cursor-pointer ${
                              ev.isConflict
                                ? 'bg-rose-50 border-2 border-rose-500 text-rose-900 shadow-xs'
                                : ev.status === 'Pending'
                                ? 'bg-amber-50 border border-dashed border-amber-400 text-amber-950'
                                : `bg-indigo-50 border border-indigo-200 border-l-4 ${style.accent} text-slate-900`
                            }`}
                            title={`${ev.name} (${formatTime12h(ev.startTime)} – ${formatTime12h(
                              ev.endTime
                            )})`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-semibold truncate">{ev.name}</span>
                              {ev.isConflict ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-600 text-white shrink-0 uppercase">
                                  Conflict
                                </span>
                              ) : ev.status === 'Pending' ? (
                                <span className="text-[10px] font-semibold text-amber-700 shrink-0">
                                  Pending
                                </span>
                              ) : null}
                            </div>
                            <span
                              className={`text-[11px] truncate ${
                                ev.isConflict ? 'text-rose-700 font-medium' : 'text-slate-600'
                              }`}
                            >
                              {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)} ·{' '}
                              {ev.department}
                            </span>
                          </button>
                        );
                      })}

                      {/* Empty Venue Track Hint */}
                      {vEvents.length === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="text-xs text-slate-300">
                            {venue.status === 'Maintenance'
                              ? 'Unavailable — Under Maintenance'
                              : 'Open all day'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Timeline Legend Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-indigo-50 border border-indigo-300 border-l-4 border-l-indigo-600" />
            Approved Booking
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-amber-50 border border-dashed border-amber-400" />
            Pending Approval
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
            <span className="w-3.5 h-3.5 rounded bg-rose-50 border-2 border-rose-500" />
            Conflicting Overlap
          </span>
        </div>
      </Card>
    </div>
  );
}

// ============================================================================
// 9. MAIN APPLICATION ROOT (State + View Routing)
// ============================================================================

export default function App() {
  // Global Mock State
  const [role, setRole] = useState(ROLES.STUDENT);
  const [activePage, setActivePage] = useState('student-events');

  const [venues, setVenues] = useState(INITIAL_VENUES);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [registrations, setRegistrations] = useState(INITIAL_REGISTRATIONS);

  // Page Context State
  const [selectedStudentEventId, setSelectedStudentEventId] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [registrationsEventId, setRegistrationsEventId] = useState('e1');
  const [timelineDate, setTimelineDate] = useState('2026-12-04');

  // Modals & Toasts
  const [regConfirmation, setRegConfirmation] = useState(null);
  const [quickViewEvent, setQuickViewEvent] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Derived Lookup Maps & Live Conflict Engine
  const venuesMap = useMemo(() => {
    const map = {};
    venues.forEach((v) => {
      map[v.id] = v;
    });
    return map;
  }, [venues]);

  const { conflicts, conflictingEventIds } = useMemo(
    () => detectVenueConflicts(events),
    [events]
  );

  const pendingApprovalsCount = useMemo(
    () => events.filter((e) => e.status === 'Pending').length,
    [events]
  );

  const studentRegCount = useMemo(
    () => registrations.filter((r) => r.studentId === ROLE_PROFILES[ROLES.STUDENT].id).length,
    [registrations]
  );

  // Toast helper
  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Role Switching Handler
  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setEditingEvent(null);
    setQuickViewEvent(null);
    if (nextRole === ROLES.STUDENT) setActivePage('student-events');
    else if (nextRole === ROLES.MANAGER) setActivePage('manager-dashboard');
    else setActivePage('admin-dashboard');
  };

  // Student Actions
  const handleStudentRegister = (event) => {
    const student = ROLE_PROFILES[ROLES.STUDENT];
    const already = registrations.find(
      (r) => r.eventId === event.id && r.studentId === student.id
    );
    if (already) {
      notify('You are already registered for this event.', 'warning');
      return;
    }

    const newReg = {
      id: `r-${Date.now()}`,
      eventId: event.id,
      studentId: student.id,
      studentName: student.name,
      rollNo: student.rollNo,
      department: student.department,
      email: student.email,
      registeredAt: '2026-11-30',
      passId: generatePassId(),
      status: 'Confirmed',
    };

    setRegistrations((prev) => [newReg, ...prev]);
    setRegConfirmation({ event, registration: newReg });
  };

  const handleCancelStudentRegistration = (regId) => {
    setRegistrations((prev) => prev.filter((r) => r.id !== regId));
    notify('Registration cancelled. Your seat has been released.');
  };

  // Manager Actions
  const handleSaveEvent = (payload, existingId) => {
    if (existingId) {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === existingId
            ? {
                ...ev,
                ...payload,
              }
            : ev
        )
      );
      notify(`Updated "${payload.name}" successfully.`);
    } else {
      const manager = ROLE_PROFILES[ROLES.MANAGER];
      const newEvent = {
        id: `e-${Date.now()}`,
        ...payload,
        status: 'Pending',
        managerId: manager.id,
        organizerName: manager.name,
      };
      setEvents((prev) => [newEvent, ...prev]);
      notify(`Created "${payload.name}" and submitted for Admin venue approval.`);
    }
    setEditingEvent(null);
    setActivePage('manager-dashboard');
  };

  const handleDeleteEvent = (eventId) => {
    const target = events.find((e) => e.id === eventId);
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setRegistrations((prev) => prev.filter((r) => r.eventId !== eventId));
    notify(`Deleted "${target?.name || 'event'}".`);
  };

  // Admin Actions
  const handleUpdateEventStatus = (eventId, nextStatus) => {
    const target = events.find((e) => e.id === eventId);
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, status: nextStatus } : ev))
    );
    notify(
      `"${target?.name || 'Booking'}" marked as ${nextStatus}.`,
      nextStatus === 'Rejected' ? 'warning' : 'success'
    );
  };

  const handleAddVenue = (payload) => {
    const newVenue = { id: `v-${Date.now()}`, ...payload };
    setVenues((prev) => [...prev, newVenue]);
    notify(`Added venue "${payload.name}".`);
  };

  const handleUpdateVenue = (venueId, payload) => {
    setVenues((prev) => prev.map((v) => (v.id === venueId ? { ...v, ...payload } : v)));
    notify(`Updated venue "${payload.name}".`);
  };

  const handleToggleVenueStatus = (venueId) => {
    const target = venues.find((v) => v.id === venueId);
    const nextStatus = target?.status === 'Active' ? 'Maintenance' : 'Active';
    setVenues((prev) =>
      prev.map((v) => (v.id === venueId ? { ...v, status: nextStatus } : v))
    );
    notify(`${target?.name} set to ${nextStatus}.`, nextStatus === 'Maintenance' ? 'warning' : 'success');
  };

  const handleAddUser = (payload) => {
    const newUser = {
      id: `u-${Date.now()}`,
      ...payload,
      rollNo: `2026NEW${Math.floor(100 + Math.random() * 900)}`,
      status: 'Active',
    };
    setUsers((prev) => [newUser, ...prev]);
    notify(`Added ${payload.name} to CampusEMS.`);
  };

  const handleChangeUserRole = (userId, nextRole) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u)));
    notify(`Updated ${target?.name}'s role to ${ROLE_PROFILES[nextRole]?.roleLabel}.`);
  };

  const handleToggleUserStatus = (userId) => {
    const target = users.find((u) => u.id === userId);
    const nextStatus = target?.status === 'Active' ? 'Suspended' : 'Active';
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)));
    notify(`${target?.name} is now ${nextStatus}.`, nextStatus === 'Suspended' ? 'warning' : 'success');
  };

  const jumpToTimelineDate = (dateIso) => {
    if (dateIso) setTimelineDate(dateIso);
    setActivePage('venue-timeline');
  };

  // Compute Contextual Header Title
  const pageTitle = useMemo(() => {
    switch (activePage) {
      case 'student-events':
        return 'Campus Events';
      case 'student-registrations':
        return 'My Registrations';
      case 'student-detail':
        return 'Event Details';
      case 'manager-dashboard':
        return 'Manager Dashboard';
      case 'manager-create':
        return 'Create Event';
      case 'manager-edit':
        return 'Edit Event';
      case 'manager-registrations':
        return 'Event Registrations';
      case 'admin-dashboard':
        return 'Admin Dashboard';
      case 'admin-venues':
        return 'Venue Management';
      case 'admin-users':
        return 'User Management';
      case 'calendar':
        return 'Campus Calendar';
      case 'venue-timeline':
        return 'Venue Timeline';
      default:
        return 'CampusEMS';
    }
  }, [activePage]);

  // Render Active Screen via Clean Switch-Case Router
  const renderPage = () => {
    switch (activePage) {
      case 'student-events':
      case 'student-registrations':
        return (
          <StudentEventsPage
            events={events}
            venuesMap={venuesMap}
            registrations={registrations}
            currentStudentId={ROLE_PROFILES[ROLES.STUDENT].id}
            initialTab={activePage === 'student-registrations' ? 'my-registrations' : 'browse'}
            onSelectEvent={(id) => {
              setSelectedStudentEventId(id);
              setActivePage('student-detail');
            }}
            onRegister={handleStudentRegister}
          />
        );

      case 'student-detail': {
        const detailEvent = events.find((e) => e.id === selectedStudentEventId);
        const eventRegCount = registrations.filter((r) => r.eventId === selectedStudentEventId).length;
        const myReg = registrations.find(
          (r) =>
            r.eventId === selectedStudentEventId &&
            r.studentId === ROLE_PROFILES[ROLES.STUDENT].id
        );
        return (
          <StudentEventDetailPage
            event={detailEvent}
            venue={detailEvent ? venuesMap[detailEvent.venueId] : null}
            registrationCount={eventRegCount}
            studentRegistration={myReg}
            onBack={() => setActivePage('student-events')}
            onRegister={handleStudentRegister}
            onCancelRegistration={handleCancelStudentRegistration}
          />
        );
      }

      case 'manager-dashboard':
        return (
          <ManagerDashboardPage
            events={events}
            venuesMap={venuesMap}
            registrations={registrations}
            conflictingEventIds={conflictingEventIds}
            managerId={ROLE_PROFILES[ROLES.MANAGER].id}
            onCreateClick={() => {
              setEditingEvent(null);
              setActivePage('manager-create');
            }}
            onEditEvent={(ev) => {
              setEditingEvent(ev);
              setActivePage('manager-edit');
            }}
            onViewRegistrations={(eventId) => {
              setRegistrationsEventId(eventId);
              setActivePage('manager-registrations');
            }}
            onDeleteEvent={handleDeleteEvent}
            onOpenTimeline={jumpToTimelineDate}
          />
        );

      case 'manager-create':
      case 'manager-edit':
        return (
          <EventFormPage
            key={editingEvent ? `edit-${editingEvent.id}` : 'create-new'}
            mode={activePage === 'manager-edit' ? 'edit' : 'create'}
            initialEvent={activePage === 'manager-edit' ? editingEvent : null}
            venues={venues}
            allEvents={events}
            onSave={handleSaveEvent}
            onCancel={() => {
              setEditingEvent(null);
              setActivePage('manager-dashboard');
            }}
          />
        );

      case 'manager-registrations':
        return (
          <EventRegistrationsPage
            events={events}
            venuesMap={venuesMap}
            registrations={registrations}
            selectedEventId={registrationsEventId}
            onSelectEventId={setRegistrationsEventId}
            onNotify={notify}
          />
        );

      case 'admin-dashboard':
        return (
          <AdminDashboardPage
            events={events}
            venues={venues}
            venuesMap={venuesMap}
            users={users}
            conflicts={conflicts}
            conflictingEventIds={conflictingEventIds}
            onUpdateEventStatus={handleUpdateEventStatus}
            onViewTimelineDate={jumpToTimelineDate}
          />
        );

      case 'admin-venues':
        return (
          <VenueManagementPage
            venues={venues}
            events={events}
            onAddVenue={handleAddVenue}
            onUpdateVenue={handleUpdateVenue}
            onToggleVenueStatus={handleToggleVenueStatus}
          />
        );

      case 'admin-users':
        return (
          <UserManagementPage
            users={users}
            onAddUser={handleAddUser}
            onChangeUserRole={handleChangeUserRole}
            onToggleUserStatus={handleToggleUserStatus}
          />
        );

      case 'calendar':
        return (
          <CalendarViewPage
            events={events}
            venuesMap={venuesMap}
            conflictingEventIds={conflictingEventIds}
            role={role}
            onSelectEventModal={setQuickViewEvent}
          />
        );

      case 'venue-timeline':
        return (
          <VenueTimelinePage
            venues={venues}
            events={events}
            conflicts={conflicts}
            conflictingEventIds={conflictingEventIds}
            selectedDate={timelineDate}
            onDateChange={setTimelineDate}
            onSelectEventModal={setQuickViewEvent}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      <AppLayout
        role={role}
        onRoleChange={handleRoleChange}
        activePage={activePage}
        onNavigate={(nextPage) => {
          if (nextPage === 'manager-create') setEditingEvent(null);
          setActivePage(nextPage);
        }}
        pageTitle={pageTitle}
        conflictCount={conflicts.length}
        pendingCount={pendingApprovalsCount}
        studentRegCount={studentRegCount}
      >
        {renderPage()}
      </AppLayout>

      {/* Registration Confirmation Modal (Student) */}
      <RegistrationConfirmationModal
        confirmation={regConfirmation}
        venuesMap={venuesMap}
        onClose={() => setRegConfirmation(null)}
        onViewRegistrations={() => {
          setRegConfirmation(null);
          setActivePage('student-registrations');
        }}
      />

      {/* Quick-View Modal (Calendar & Venue Timeline) */}
      <EventQuickViewModal
        event={quickViewEvent}
        venue={quickViewEvent ? venuesMap[quickViewEvent.venueId] : null}
        isConflict={quickViewEvent ? conflictingEventIds.has(quickViewEvent.id) : false}
        role={role}
        onClose={() => setQuickViewEvent(null)}
        onStudentOpenDetail={(eventId) => {
          setSelectedStudentEventId(eventId);
          setActivePage('student-detail');
        }}
        onAdminUpdateStatus={handleUpdateEventStatus}
        onOpenTimeline={role !== ROLES.STUDENT ? jumpToTimelineDate : null}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}