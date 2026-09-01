import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePdfExport } from './usePdfExport'
import type { CharacterData } from '@/stores/character'

describe('PDF export', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('rejects a missing template before asking pdf-lib to parse the response', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 })
    const alertMock = vi.fn()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('alert', alertMock)

    const { exportPdfFor, exporting } = usePdfExport()
    await exportPdfFor({ variant: 'dnd5e', name: 'Ada' } as CharacterData)

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(consoleError).toHaveBeenCalledWith(
      'PDF export failed:',
      expect.objectContaining({ message: 'PDF template request failed (404)' }),
    )
    expect(alertMock).toHaveBeenCalledOnce()
    expect(exporting.value).toBe(false)
  })
})
