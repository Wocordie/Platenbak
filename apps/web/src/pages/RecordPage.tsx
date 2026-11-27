import { useParams } from 'react-router-dom'

export default function RecordPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <section className="page">
      <h1>Record</h1>
      <p>{id}</p>
    </section>
  )
}
