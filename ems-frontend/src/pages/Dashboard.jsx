import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ROLES } from '../config.js'

// Sample data until the backend exists. Replace these with API calls.
const SAMPLE_EVENTS = [
  { id: 'techfest-2026', title: 'TechFest 2026', date: 'Dec 12, 2026', time: '10:00 AM', venue: 'Main Auditorium', category: 'Technical', seats: 120, booked: 84 },
  { id: 'cultural-night', title: 'Cultural Night', date: 'Dec 14, 2026', time: '6:00 PM', venue: 'Open Air Theatre', category: 'Cultural', seats: 500, booked: 312 },
  { id: 'hackathon-24h', title: '24-Hour Hackathon', date: 'Dec 18, 2026', time: '9:00 AM', venue: 'CSE Lab Complex', category: 'Technical', seats: 80, booked: 80 },
  { id: 'sports-meet', title: 'Inter-Hostel Sports Meet', date: 'Dec 20, 2026', time: '7:30 AM', venue: 'Sports Ground', category: 'Sports', seats: 300, booked: 117 },
]

const SAMPLE_TODAY = [
  { time: '10:00 AM', title: 'Robotics Workshop', venue: 'Block C, Room 204' },
  { time: '2:00 PM', title: 'Paper Presentation Round', venue: 'Seminar Hall' },
  { time: '4:30 PM', title: 'Band Sound Check', venue: 'Open Air Theatre' },
]

const SAMPLE_PENDING = [
  { title: 'Venue request: Cultural Night', detail: 'Awaiting approval · 2 days ago' },
  { title: 'New event: AI Symposium', detail: 'Needs schedule review' },
]

const ROLE_COPY = {
  [ROLES.STUDENT]: 'Discover what is happening on campus and register for events.',
  [ROLES.MANAGER]: 'Track venues, schedules, and the events you run.',
  [ROLES.ADMIN]: 'Oversee every event, venue, and approval on campus.',
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

function SectionCard({ title, action, children }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  )
}

function EventRow({ event }) {
  const left = event.seats - event.booked
  const soldOut = left <= 0
  return (
    <Link
      to={`/events/${event.id}`}
      className="flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition hover:bg-slate-50"
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{event.title}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {event.date} · {event.time} · {event.venue}
        </p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
          soldOut ? 'bg-red-50 text-red-700' : 'bg-indigo-50 text-indigo-700'
        }`}
      >
        {soldOut ? 'Full' : `${left} seats left`}
      </span>
    </Link>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const isStudent = user.role === ROLES.STUDENT
  const isManager = user.role === ROLES.MANAGER
  const isAdmin = user.role === ROLES.ADMIN
  const firstName = user.name?.split(/[.\s_]/)[0] ?? 'there'
  const displayName = firstName.charAt(0).toUpperCase() + firstName.slice(1)

  const upcoming = SAMPLE_EVENTS.slice(0, 3)

  return (
    <section className="space-y-8">
      {/* Welcome */}
      <div>
        <p className="text-sm font-medium text-indigo-600">{greeting()}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Welcome back, {displayName}
        </h1>
        <p className="mt-2 text-slate-500">{ROLE_COPY[user.role]}</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {isStudent && (
          <>
            <StatCard label="Upcoming events" value={SAMPLE_EVENTS.length} hint="Happening this month" />
            <StatCard label="Your registrations" value="2" hint="Confirmed" />
            <StatCard label="Open seats" value="1,000+" hint="Across all events" />
          </>
        )}
        {isManager && (
          <>
            <StatCard label="Events today" value={SAMPLE_TODAY.length} hint="Across your venues" />
            <StatCard label="Venues in use" value="4" hint="Of 9 total" />
            <StatCard label="Pending requests" value={SAMPLE_PENDING.length} hint="Needs your action" />
          </>
        )}
        {isAdmin && (
          <>
            <StatCard label="Live events" value={SAMPLE_EVENTS.length} hint="This month" />
            <StatCard label="Pending approvals" value={SAMPLE_PENDING.length} hint="Needs review" />
            <StatCard label="Venues in use" value="4" hint="Of 9 total" />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2">
          <SectionCard
            title="Upcoming events"
            action={
              <Link to="/events" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                View all
              </Link>
            }
          >
            <div className="-mx-3 divide-y divide-slate-100">
              {upcoming.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          {(isManager || isAdmin) && (
            <SectionCard title="Today's schedule">
              <ul className="space-y-4">
                {SAMPLE_TODAY.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="w-16 shrink-0 pt-0.5 text-xs font-medium text-slate-500">
                      {item.time}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.venue}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {(isManager || isAdmin) && (
            <SectionCard title="Needs attention">
              <ul className="space-y-3">
                {SAMPLE_PENDING.map((item) => (
                  <li key={item.title} className="rounded-xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
                    <p className="text-sm font-medium text-amber-900">{item.title}</p>
                    <p className="text-xs text-amber-700">{item.detail}</p>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {isStudent && (
            <SectionCard title="Quick actions">
              <div className="flex flex-col gap-2">
                <Link
                  to="/events"
                  className="rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-medium text-white shadow-md shadow-indigo-600/30 transition hover:bg-indigo-500"
                >
                  Browse events
                </Link>
                <p className="text-center text-xs text-slate-500">
                  Register for events from the event page.
                </p>
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </section>
  )
}
