import { useTranslation } from 'react-i18next'
import { formatDateTime } from '../../../shared/utils/dates'
import type { ConsultationNote } from '../types/clinicalRecords.types'

interface ConsultationNoteListTableProps {
  notes: ConsultationNote[]
  isLoading: boolean
}

/** The patient's consultation-notes history, most recently created first - a flat-bordered table,
 * not a card kit. There are no row actions: this resource is append-only, so no
 * update/delete/deactivate action ever applies. */
export function ConsultationNoteListTable({ notes, isLoading }: ConsultationNoteListTableProps) {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.consultationNotes.list.loading')}</p>
  }

  if (notes.length === 0) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.consultationNotes.list.empty')}</p>
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((note) => (
        <li key={note.id} className="rounded-lg border border-border p-3">
          <p className="whitespace-pre-wrap text-sm text-text">{note.content}</p>
          <p className="mt-2 text-xs text-text-muted">{formatDateTime(note.createdAt, i18n.language)}</p>
        </li>
      ))}
    </ul>
  )
}
