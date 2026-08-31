import { describe, it, expect, beforeAll } from 'vitest'
import { dnd2024Species } from './races'
import { dnd2024TraitDescriptions } from './traits'
import { getTraitDescription, preloadVariantData } from '@/data'
import { testoTratto } from '@/data/srdText'

const BOILERPLATE = [
  /(System )?Reference Document/i,
  /Not for resale/i,
  /Permission granted/i,
]

const ids = [...new Set(dnd2024Species.flatMap(r => [
  ...r.traits,
  ...r.subraces.flatMap(s => s.traits),
]))]

describe('tratti delle specie 2024', () => {
  it('copre ogni id usato dalle specie SRD', () => {
    const missing = ids.filter(id => !dnd2024TraitDescriptions[id])
    expect(missing).toEqual([])
  })

  it('non ha chiavi orfane', () => {
    const known = new Set(ids)
    const orphans = Object.keys(dnd2024TraitDescriptions).filter(id => !known.has(id))
    expect(orphans).toEqual([])
  })

  describe.each(ids.map(id => [id, dnd2024TraitDescriptions[id] ?? ''] as const))('%s', (_id, testo) => {
    it('comincia da capo e chiude la frase', () => {
      expect(testo.trim()).toMatch(/^[A-Z“"']/)
      expect(testo.trim()).toMatch(/[.!?”"')]$/)
    })

    it.each(BOILERPLATE)('non si porta dentro il piè di pagina (%s)', pezzo => {
      expect(testo).not.toMatch(pezzo)
    })
  })
})

describe('getTraitDescription 2024', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd2024')
  })

  it('in inglese è presente, in italiano dichiara che è solo inglese', () => {
    expect(getTraitDescription('dnd2024', 'stonecunning', 'en')).toMatch(/Tremorsense/)
    expect(testoTratto('dnd2024', 'stonecunning', 'en').stato).toBe('presente')
    expect(testoTratto('dnd2024', 'stonecunning', 'it').stato).toBe('soloInglese')
  })

  it('non ricade sugli id del 2014', () => {
    expect(getTraitDescription('dnd2024', 'darkvision', 'en')).toBe('')
    expect(getTraitDescription('dnd2024', 'darkvision-120', 'en')).toMatch(/120 feet/)
  })
})
