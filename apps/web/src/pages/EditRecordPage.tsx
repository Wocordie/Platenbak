import { useParams } from 'react-router-dom'

export default function EditRecordPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <section className="page">
      <h1>{id ? 'Edit record' : 'Add a record'}</h1>
      <p>{id ? `Editing ${id}` : 'The add form will appear here.'}</p>
    </section>
  )
}
