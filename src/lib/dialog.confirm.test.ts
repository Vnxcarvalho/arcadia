import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => ({ confirm: vi.fn(), open: vi.fn(), save: vi.fn() }))
vi.mock('@tauri-apps/plugin-dialog', () => native)

import { confirmAction } from './dialog'

beforeEach(() => {
  vi.stubGlobal('__TAURI_INTERNALS__', {})
  native.confirm.mockReset()
})
afterEach(() => vi.unstubAllGlobals())

describe('confirmAction', () => {
  it('resolves to true only when the native dialog is accepted', async () => {
    native.confirm.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    expect(await confirmAction('Delete?')).toBe(true)
    expect(await confirmAction('Delete?')).toBe(false)
  })

  it('counts a dialog that could not be shown as "no"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    native.confirm.mockRejectedValueOnce(new Error('denied'))
    expect(await confirmAction('Delete?')).toBe(false)
  })

  it('refuses a second question while one is open', async () => {
    let answer = (_value: boolean) => {}
    native.confirm.mockReturnValueOnce(new Promise<boolean>((resolve) => (answer = resolve)))
    // eslint-disable-next-line no-restricted-syntax -- the pending answer is the point
    const first = confirmAction('Delete?')
    expect(await confirmAction('Delete?')).toBe(false)
    answer(true)
    expect(await first).toBe(true)
  })
})
