// @vitest-environment jsdom

import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AcademicTree } from '../src/components/academic/AcademicTree'
import type { Course } from '../src/models/academic'
import { useAcademicStore } from '../src/stores/academicStore'

const course: Course = { id: 8, name: 'Programiranje' }
const newerCourse: Course = { id: 9, name: 'Matematika' }
const facultyName = 'Testna fakulteta'
const searchCourses = vi.fn<(query: string) => Promise<Course[]>>()
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  searchCourses.mockReset().mockResolvedValue([course])
  useAcademicStore.setState({
    faculties: [{ id: 1, name: facultyName }],
    fetchFaculties: vi.fn(),
    fetchPrograms: vi.fn(),
    searchCourses,
  })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  useAcademicStore.setState(useAcademicStore.getInitialState(), true)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function Location() {
  return <output>{useLocation().pathname}</output>
}

function render(mode: 'browse' | 'select' = 'browse', onSelectionChange = vi.fn()) {
  function Tree() {
    const [ids, setIds] = useState([course.id])
    return <AcademicTree mode={mode} preselectedCourseIds={ids} onSelectionChange={next => {
      setIds(next)
      onSelectionChange(next)
    }} />
  }

  act(() => root.render(
    <MemoryRouter>
      <Tree />
      <Location />
    </MemoryRouter>,
  ))
}

const input = () => container.querySelector<HTMLInputElement>('input[type="text"]')!
const clearButton = () => container.querySelector<HTMLButtonElement>('button[aria-label="Počisti iskanje"]')
const text = () => container.textContent

function type(query: string) {
  act(() => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    setValue.call(input(), query)
    input().dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function clear() {
  const button = clearButton()!
  button.focus()
  act(() => button.click())
}

async function advance(ms = 400) {
  await act(async () => vi.advanceTimersByTimeAsync(ms))
}

function deferSearch() {
  let resolve!: (courses: Course[]) => void
  searchCourses.mockReturnValueOnce(new Promise<Course[]>(done => { resolve = done }))
  return async (courses: Course[]) => {
    await act(async () => resolve(courses))
  }
}

it('prikaže dostopen gumb samo ob nepraznem vnosu', async () => {
  render()
  expect(clearButton()).toBeNull()
  for (const query of ['p', 'pr', '   ']) {
    type(query)
    expect(clearButton()?.type).toBe('button')
    await advance()
    clear()
    expect(input().value).toBe('')
    expect(clearButton()).toBeNull()
    expect(document.activeElement).toBe(input())
  }
  expect(searchCourses).not.toHaveBeenCalled()
})

it('iz rezultatov vrne katalog na fakultete in fokus v vnos', async () => {
  render()
  act(() => container.querySelector('h4')!.click())
  type('pro')
  await advance()
  expect(text()).toContain(course.name)
  clear()
  expect(text()).toContain(facultyName)
  expect(text()).not.toContain('Rezultati iskanja')
  expect(text()).not.toContain(course.name)
  expect(container.querySelectorAll('button')).toHaveLength(1)
  expect(input().value).toBe('')
  expect(document.activeElement).toBe(input())
})

it('ob brisanju pred iztekom zakasnitve ne pošlje zahteve', async () => {
  render()
  type('pro')
  await advance(399)
  clear()
  await advance()
  expect(searchCourses).not.toHaveBeenCalled()
  expect(text()).toContain(facultyName)
})

it.each([[[]], [[course]]])('po brisanju prezre pozni odgovor %j', async (courses) => {
  const resolve = deferSearch()
  render()
  type('pro')
  await advance()
  expect(text()).toContain('Nalaganje...')
  clear()
  expect(text()).not.toContain('Nalaganje...')
  await resolve(courses)
  expect(text()).toContain(facultyName)
  expect(text()).not.toContain('Rezultati iskanja')
  expect(text()).not.toContain(course.name)
})

it.each([true, false])('ob ponovnem istem vnosu prezre star odgovor (prispe prvi: %s)', async (oldFirst) => {
  const resolveOld = deferSearch()
  const resolveNew = deferSearch()
  render()
  type('pro')
  await advance()
  clear()
  type('pro')
  await advance()
  expect(searchCourses.mock.calls).toEqual([['pro'], ['pro']])
  if (oldFirst) {
    await resolveOld([course])
    expect(text()).toContain('Nalaganje...')
  }
  await resolveNew([newerCourse])
  if (!oldFirst) await resolveOld([course])
  expect(text()).toContain(newerCourse.name)
  expect(text()).not.toContain(course.name)
})

it('pri treh znakih vrne zadetek in odpre stran predmeta', async () => {
  render()
  type('pro')
  await advance()
  await advance()
  expect(searchCourses.mock.calls).toEqual([['pro']])
  expect(container.querySelector('h4')?.textContent).toBe(course.name)
  act(() => container.querySelector('h4')!.click())
  expect(container.querySelector('output')?.textContent).toBe('/course/8')
})

it('prikaže obstoječe sporočilo, ko ni najdenih predmetov', async () => {
  searchCourses.mockResolvedValue([])
  render()
  type('xyz')
  await advance()
  expect(text()).toContain('Ni najdenih predmetov.')
})

it('v profilu ohrani iskanje in predizbiro ter posreduje spremembe izbora', async () => {
  const onSelectionChange = vi.fn()
  searchCourses.mockResolvedValue([course, newerCourse])
  render('select', onSelectionChange)
  type('pro')
  await advance()
  expect(clearButton()).toBeNull()
  const [selected, unselected] = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
  expect(selected.checked).toBe(true)
  expect(unselected.checked).toBe(false)
  act(() => unselected.click())
  act(() => selected.click())
  expect(onSelectionChange.mock.calls).toEqual([[[course.id, newerCourse.id]], [[newerCourse.id]]])
  type('pr')
  await advance()
  expect(text()).toContain(newerCourse.name)
  type('')
  await advance()
  expect(text()).toContain(facultyName)
  type('pro')
  await advance()
  const checkboxes = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
  expect(Array.from(checkboxes, checkbox => checkbox.checked)).toEqual([false, true])
})
