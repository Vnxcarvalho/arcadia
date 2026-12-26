import { cleanup, fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EMPTY_PROJECTS_FILE } from '../lib/types'
import { useProjectsStore } from '../stores/projectsStore'
import { useUiStore } from '../stores/uiStore'
import { useKeybindings } from './useKeybindings'

const terminal = (id: string) => ({ id, name: id, tabs: [], createdAt: 0 })
const restart = vi.fn()

beforeEach(() => {
  restart.mockReset()
  useProjectsStore.setState({
    ...structuredClone(EMPTY_PROJECTS_FILE),
    projects: [{ id: 'p', name: 'p', terminals: [terminal('a'), terminal('b')] }] as never,
    activeProjectId: 'p',
    workspace: {
      ...structuredClone(EMPTY_PROJECTS_FILE.workspace),
      containers: [{ projectId: 'p', paneIds: ['a', 'b'] }] as never,
    },
  })
  useUiStore.setState({ openModal: null, activeTerminal: { projectId: 'p', terminalId: 'b' } })
  window.addEventListener('alethe:terminal-restart-request', restart)
  renderHook(() => useKeybindings())
})
afterEach(() => {
  window.removeEventListener('alethe:terminal-restart-request', restart)
  cleanup()
  vi.restoreAllMocks()
})

describe('useKeybindings', () => {
  it('restarts the agent with Ctrl+Shift+R and not with a bare R', () => {
    fireEvent.keyDown(document.body, { key: 'r' })
    expect(restart).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'R', ctrlKey: true, shiftKey: true })
    expect(restart).toHaveBeenCalledTimes(1)
  })

  it('closes the focused pane with Ctrl+W, not the first one', () => {
    const closePane = vi.fn()
    useProjectsStore.setState({ closePane })
    fireEvent.keyDown(document.body, { key: 'w', ctrlKey: true })
    expect(closePane).toHaveBeenCalledWith('p', 'b')
  })

  it('keeps shortcuts out of an open dialog', () => {
    useUiStore.setState({ openModal: 'preferences' as never })
    fireEvent.keyDown(document.body, { key: 'p', ctrlKey: true })
    expect(useUiStore.getState().openModal).toBe('preferences')
  })

  it('leaves Shift+Tab to the browser', () => {
    expect(fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true })).toBe(true)
  })
})
