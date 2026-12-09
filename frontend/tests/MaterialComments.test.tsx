// @vitest-environment jsdom

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MaterialComments } from '../src/components/materials/MaterialComments'
import { apiFetch } from '../src/lib/api'

vi.mock('../src/lib/api', () => ({ apiFetch: vi.fn() }))
vi.mock('../src/stores/authStore', () => ({
  useAuthStore: (select: (state: { tokens: { accessToken: string } }) => unknown) =>
    select({ tokens: { accessToken: 'test-token' } }),
}))

const path = '/api/courses/8/materials/42/comments'
const request = vi.mocked(apiFetch)
const first = { id: 1, text: 'Prvi komentar', authorName: 'Ana', createdAt: '2026-01-01T10:00:00Z', canDelete: false }
const own = { id: 2, text: 'Moj komentar', authorName: 'Jan', createdAt: '2026-01-01T11:00:00Z', canDelete: true }
let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  request.mockReset()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

async function render(comments = [first, own]) {
  request.mockResolvedValueOnce(Response.json(comments))
  await act(async () => root.render(<MaterialComments courseId={8} materialId={42} />))
}

function enter(text: string) {
  const field = container.querySelector('textarea')!
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
  act(() => {
    setter.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

async function submit() {
  await act(async () => container.querySelector<HTMLButtonElement>('button[type="submit"]')!.click())
}

const rows = () => [...container.querySelectorAll('li p')].map(row => row.textContent)
const deleteButtons = () => [...container.querySelectorAll<HTMLButtonElement>('li button')]

it('po oddaji osveži komentarje istega gradiva in ohrani vrstni red API-ja', async () => {
  await render([first])
  enter(own.text)
  request.mockResolvedValueOnce(Response.json(own, { status: 201 }))
  request.mockResolvedValueOnce(Response.json([first, own]))

  await submit()

  expect(request).toHaveBeenNthCalledWith(2, path, expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ text: own.text }),
  }))
  expect(request).toHaveBeenNthCalledWith(3, path, expect.objectContaining({
    headers: { Authorization: 'Bearer test-token' },
  }))
  expect(rows()).toEqual([first.text, own.text])
  expect(container.querySelector('textarea')?.value).toBe('')
})

it('ob zavrnjeni oddaji ohrani vnos in prikaže sporočilo API-ja', async () => {
  await render([])
  const tooLong = 'č'.repeat(513)
  enter(tooLong)
  request.mockResolvedValueOnce(Response.json({ message: 'Komentar lahko vsebuje največ 512 znakov.' }, { status: 400 }))

  await submit()

  expect(container.querySelector('textarea')?.value).toBe(tooLong)
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('512')
})

it.each(['', ' \t\n', '\u0085'])('ne pošlje praznega vnosa %j', async text => {
  await render([])
  enter(text)
  await submit()

  expect(request).toHaveBeenCalledTimes(1)
  expect(container.querySelector('[role="alert"]')?.textContent).toBe('Vnesite besedilo komentarja.')
})

it('prikaže brisanje po pravici iz API-ja in po uspehu odstrani samo izbrani komentar', async () => {
  await render()
  expect(deleteButtons()).toHaveLength(1)
  expect(deleteButtons()[0].closest('li')?.textContent).toContain(own.text)
  request.mockResolvedValueOnce(new Response(null, { status: 204 }))

  await act(async () => deleteButtons()[0].click())

  expect(request).toHaveBeenLastCalledWith(`${path}/2`, expect.objectContaining({ method: 'DELETE' }))
  expect(rows()).toEqual([first.text])
})

it('omogoči brisanje tujega komentarja s pravico iz API-ja in ga ob zavrnitvi ohrani', async () => {
  await render([{ ...first, canDelete: true }])
  request.mockResolvedValueOnce(new Response(null, { status: 403 }))

  await act(async () => deleteButtons()[0].click())

  expect(request).toHaveBeenLastCalledWith(`${path}/1`, expect.objectContaining({ method: 'DELETE' }))
  expect(rows()).toEqual([first.text])
  expect(container.querySelector('[role="alert"]')?.textContent).toBe('Komentarja ni bilo mogoče izbrisati.')
})
