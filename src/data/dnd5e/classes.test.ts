import { describe, it, expect } from 'vitest'
import { classes } from './classes'
import { featureNamesIt } from '@/i18n/gameTerms'

describe('dnd5e class features', () => {
  it('carries features all the way to 20th level', () => {
    for (const cls of classes) {
      const levels = cls.features.map(f => f.level)
      expect(Math.max(...levels), `${cls.id} tops out too early`).toBe(20)
      expect(Math.min(...levels), cls.id).toBe(1)
    }
  })

  it('grants Ability Score Improvement at every level the PHB tables give it', () => {
    // Fighter gains extra improvements at 6th and 14th, rogue at 10th.
    const EXPECTED: Record<string, number[]> = {
      fighter: [4, 6, 8, 12, 14, 16, 19],
      rogue: [4, 8, 10, 12, 16, 19],
    }
    for (const cls of classes) {
      const asi = cls.features.filter(f => f.name === 'Ability Score Improvement').map(f => f.level).sort((a, b) => a - b)
      expect(asi, cls.id).toEqual(EXPECTED[cls.id] ?? [4, 8, 12, 16, 19])
    }
  })

  it('keeps feature ids unique and levels ascending within a class', () => {
    for (const cls of classes) {
      const ids = cls.features.map(f => f.id)
      expect(new Set(ids).size, cls.id).toBe(ids.length)
      const levels = cls.features.map(f => f.level)
      expect([...levels].sort((a, b) => a - b), cls.id).toEqual(levels)
    }
  })

  it('describes and translates every feature', () => {
    for (const cls of classes) {
      for (const f of cls.features) {
        expect(f.description, `${cls.id}/${f.id}`).toBeTruthy()
        expect(featureNamesIt[f.name], f.name).toBeTruthy()
      }
      for (const sub of cls.subclasses) {
        for (const f of sub.features) {
          expect(f.description, `${sub.id}/${f.id}`).toBeTruthy()
          expect(featureNamesIt[f.name], f.name).toBeTruthy()
        }
      }
    }
  })

  it('fills the SRD subclass features that the class table only names as placeholders', () => {
    const EXPECTED: Record<string, number[]> = {
      berserker: [3, 6, 10, 14],
      lore: [3, 6, 14],
      life: [1, 2, 6, 8, 17],
      land: [2, 3, 6, 10, 14],
      champion: [3, 7, 10, 15, 18],
      'open-hand': [3, 6, 11, 17],
      devotion: [3, 7, 15, 20],
      hunter: [3, 7, 11, 15],
      thief: [3, 9, 13, 17],
      draconic: [1, 6, 14, 18],
      fiend: [1, 6, 10, 14],
      evocation: [2, 6, 10, 14],
    }
    for (const cls of classes) {
      for (const sub of cls.subclasses) {
        const levels = [...new Set(sub.features.map(f => f.level))].sort((a, b) => a - b)
        expect(levels, sub.id).toEqual(EXPECTED[sub.id])
      }
    }
  })
})
