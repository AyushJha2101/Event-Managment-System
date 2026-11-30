import { Link, useParams } from 'react-router-dom'

export default function EventDetail() {
  const { eventId } = useParams()
  return (
    <section>
      <Link to="/events" className="text-blue-600 underline text-sm">← Back to events</Link>
      <h1 className="text-2xl font-bold mt-2 mb-2">Event {eventId}</h1>
      <p className="text-gray-600">Event detail placeholder.</p>
    </section>
  )
}
