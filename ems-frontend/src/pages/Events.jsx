import { Link } from 'react-router-dom'

export default function Events() {
  return (
    <section>
      <h1 className="text-2xl font-bold mb-2">Events</h1>
      <p className="text-gray-600 mb-4">Event list placeholder.</p>
      <Link to="/events/sample" className="text-blue-600 underline">Open a sample event</Link>
    </section>
  )
}
