import { NotebookPen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ListSkeleton } from '../../../shared/ui'
import { formatDateTime } from '../../../shared/utils/dates'
import type { ConsultationNote } from '../types/clinicalRecords.types'

interface ConsultationNoteListTableProps {
  notes: ConsultationNote[]
  isLoading: boolean
}

/** The patient's consultation-notes history, most recently created first - a divided list of
 * free-text entries rather than a table, since a note is one long text block. There are no row
 * actions: this resource is append-only, so no update/delete/deactivate action ever applies. */
export function ConsultationNoteListTable({ notes, isLoading }: ConsultationNoteListTableProps) {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return <ListSkeleton label={t('clinicalRecords.consultationNotes.list.loading')} />
  }

  if (notes.length === 0) {
    return <EmptyState icon={NotebookPen} title={t('clinicalRecords.consultationNotes.list.empty')} />
  }

  return (
    <ul className="divide-y divide-border">
      {notes.map((note) => (
        <li key={note.id} className="flex flex-col gap-2 px-4 py-4 sm:px-5">
          <p className="text-xs font-medium text-text-muted">
            <time dateTime={note.createdAt}>{formatDateTime(note.createdAt, i18n.language)}</time>
          </p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-text">{note.content}</p>
        </li>
      ))}
    </ul>
  )
}
