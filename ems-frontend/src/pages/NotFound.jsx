import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="text-center py-20">
      <h1 className="text-3xl font-bold mb-2">Page not found</h1>
      <Link to="/" className="text-blue-600 underline">Go to dashboard</Link>
    </section>
  )
}
