import { describe, it, expect, beforeAll } from 'vitest'
import { races } from './races'
import { dnd5eTraitDescriptions } from './traits'
import { getTraitDescription, preloadVariantData } from '@/data'
import { testoTratto } from '@/data/srdText'

const BOILERPLATE = [
  /(System )?Reference Document/i,
  /Not for resale/i,
  /Permission granted/i,
]

const ids = [...new Set(races.flatMap(r => [
  ...r.traits,
  ...r.subraces.flatMap(s => s.traits),
]))]

describe('tratti razziali 2014', () => {
  it('copre ogni id usato dalle razze SRD', () => {
    const missing = ids.filter(id => !dnd5eTraitDescriptions[id])
    expect(missing).toEqual([])
  })

  it('non ha chiavi orfane', () => {
    const known = new Set(ids)
    const orphans = Object.keys(dnd5eTraitDescriptions).filter(id => !known.has(id))
    expect(orphans).toEqual([])
  })

  describe.each(ids.map(id => [id, dnd5eTraitDescriptions[id] ?? ''] as const))('%s', (_id, testo) => {
    it('comincia da capo e chiude la frase', () => {
      expect(testo.trim()).toMatch(/^[A-Z“"']/)
      expect(testo.trim()).toMatch(/[.!?”"')]$/)
    })

    it.each(BOILERPLATE)('non si porta dentro il piè di pagina (%s)', pezzo => {
      expect(testo).not.toMatch(pezzo)
    })
  })
})

describe('getTraitDescription 2014', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd5e')
  })

  it('in inglese è presente, in italiano dichiara che è solo inglese', () => {
    expect(getTraitDescription('dnd5e', 'darkvision', 'en')).toMatch(/60 feet/)
    expect(testoTratto('dnd5e', 'darkvision', 'en').stato).toBe('presente')
    expect(testoTratto('dnd5e', 'darkvision', 'it').stato).toBe('soloInglese')
  })

  it('Passo fatato Eladrin viene dal foglio, non dall\'SRD', () => {
    expect(getTraitDescription('dnd5e', 'fey-step', 'en')).toMatch(/proficiency bonus/)
    expect(testoTratto('dnd5e', 'fey-step', 'en').stato).toBe('presente')
  })

  it('il 2024 non ricade sui testi del 2014', () => {
    expect(getTraitDescription('dnd2024', 'darkvision', 'en')).toBe('')
  })
})
