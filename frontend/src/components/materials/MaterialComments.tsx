import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { apiFetch } from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import { Button } from '../ui/Button'

interface MaterialComment {
  id: number
  text: string
  authorName: string
  createdAt: string
  canDelete: boolean
}

interface MaterialCommentsProps {
  courseId: number
  materialId: number
}

const loadError = 'Komentarjev ni bilo mogoče naložiti.'

async function loadComments(path: string, token: string, signal?: AbortSignal): Promise<MaterialComment[]> {
  const response = await apiFetch(path, { headers: { Authorization: `Bearer ${token}` }, signal })
  if (!response.ok) throw new Error(loadError)
  return response.json()
}

export function MaterialComments({ courseId, materialId }: MaterialCommentsProps) {
  const token = useAuthStore(state => state.tokens?.accessToken)
  const path = `/api/courses/${courseId}/materials/${materialId}/comments`
  const inputId = useId()
  const [comments, setComments] = useState<MaterialComment[]>([])
  const [text, setText] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [listError, setListError] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!token) return
    const request = new AbortController()
    void loadComments(path, token, request.signal)
      .then(items => {
        if (request.signal.aborted) return
        setComments(items)
        setListError('')
      })
      .catch(() => {
        if (!request.signal.aborted) setListError(loadError)
      })
      .finally(() => {
        if (!request.signal.aborted) setIsLoading(false)
      })
    return () => request.abort()
  }, [path, token])

  if (!token) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading || isSaving || deletingId !== null || !token) return
    if (!/\P{White_Space}/u.test(text)) {
      setFormError('Vnesite besedilo komentarja.')
      return
    }

    setFormError('')
    setIsSaving(true)
    try {
      const response = await apiFetch(path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        setFormError(body?.message || 'Komentarja ni bilo mogoče dodati.')
        return
      }

      setText('')
      try {
        setComments(await loadComments(path, token))
        setListError('')
      } catch {
        setListError(loadError)
      }
    } catch {
      setFormError('Komentarja ni bilo mogoče dodati.')
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteComment(commentId: number) {
    if (isSaving || deletingId !== null || !token) return
    setDeletingId(commentId)
    setListError('')
    try {
      const response = await apiFetch(`${path}/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error()
      setComments(items => items.filter(comment => comment.id !== commentId))
    } catch {
      setListError('Komentarja ni bilo mogoče izbrisati.')
    } finally {
      setDeletingId(null)
    }
  }

  const isMutating = isSaving || deletingId !== null

  return (
    <section className="mt-4 space-y-3 border-t border-border pt-3">
      <h4 className="text-sm font-semibold">Komentarji</h4>
      {isLoading && <p role="status" className="text-sm text-text-muted">Nalaganje komentarjev …</p>}
      {listError && <p role="alert" className="text-sm text-red-700">{listError}</p>}
      {comments.length > 0 && (
        <ol className="space-y-2">
          {comments.map(comment => (
            <li key={comment.id} className="rounded-sm bg-gray-50 p-2 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-medium">{comment.authorName}</span>
                <time dateTime={comment.createdAt} className="text-xs text-text-muted">
                  {new Date(comment.createdAt).toLocaleString('sl-SI')}
                </time>
                {comment.canDelete && (
                  <button type="button" disabled={isMutating} onClick={() => void deleteComment(comment.id)}
                    className="text-xs text-red-700 hover:underline disabled:opacity-50">
                    Izbriši komentar
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{comment.text}</p>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={submit} className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium">Dodaj komentar</label>
        <textarea id={inputId} value={text} onChange={event => {
          setText(event.target.value)
          setFormError('')
        }} disabled={isSaving} aria-invalid={Boolean(formError)}
          aria-describedby={formError ? `${inputId}-error` : undefined} rows={2}
          className="block w-full rounded-sm border border-border p-2 text-sm" />
        {formError && <p id={`${inputId}-error`} role="alert" className="text-sm text-red-700">{formError}</p>}
        <Button type="submit" disabled={isLoading || isMutating}>Objavi komentar</Button>
      </form>
    </section>
  )
}
