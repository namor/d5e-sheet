import { beforeAll, describe, it, expect } from 'vitest'
import {
  darkvisionRange, passives, damageResistances, stealthDisadvantage, spellSlotGrid,
} from './sheetDerived'
import type { CharacterData } from '@/stores/character'
import { preloadVariantData } from '@/data'

beforeAll(async () => {
  await preloadVariantData('dnd5e')
  await preloadVariantData('dnd2024')
})

function c(p: object): CharacterData {
  return p as unknown as CharacterData
}

const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }

describe('valori derivati della scheda da gioco', () => {
  it('hill dwarf: scurovisione 60, veleno', () => {
    const d = c({ variant: 'dnd5e', race: 'dwarf', subrace: 'hill-dwarf', featuresTraits: [] })
    expect(darkvisionRange(d)).toBe(60)
    expect(damageResistances(d)).toContain('poison')
  })

  it('dark elf (drow): scurovisione 120', () => {
    expect(darkvisionRange(c({ variant: 'dnd5e', race: 'elf', subrace: 'dark-elf', featuresTraits: [] }))).toBe(120)
  })

  it('umano: niente scurovisione né resistenze', () => {
    const h = c({ variant: 'dnd5e', race: 'human', subrace: '', featuresTraits: [] })
    expect(darkvisionRange(h)).toBe(0)
    expect(damageResistances(h)).toEqual([])
  })

  it('scale mail dà svantaggio al Furtivo, leather e vuoto no', () => {
    expect(stealthDisadvantage(c({ armor: 'Scale Mail' }))).toBe(true)
    expect(stealthDisadvantage(c({ armor: '', armorId: 'scale-mail' }))).toBe(true)
    expect(stealthDisadvantage(c({ armor: 'Leather' }))).toBe(false)
    expect(stealthDisadvantage(c({ armor: '' }))).toBe(false)
  })

  it('passivi: Percezione competente lv1, Intuizione raddoppiata come Samira', () => {
    expect(passives(c({
      abilityScores: scores, racialBonuses: {}, level: 1,
      skillProficiencies: ['perception'], skillExpertise: [],
    })).perception).toBe(12)

    expect(passives(c({
      abilityScores: { ...scores, wis: 17 }, racialBonuses: {}, level: 6,
      skillProficiencies: ['insight'], skillExpertise: ['insight'],
    })).insight).toBe(19)
  })

  it('nano 2024: scurovisione 120 e veleno', () => {
    const d = c({ variant: 'dnd2024', race: 'dwarf', subrace: '', featuresTraits: [] })
    expect(darkvisionRange(d)).toBe(120)
    expect(damageResistances(d)).toContain('poison')
  })

  it('tiefling: fuoco e scurovisione 60', () => {
    const t = c({ variant: 'dnd5e', race: 'tiefling', subrace: '', featuresTraits: [] })
    expect(damageResistances(t)).toContain('fire')
    expect(darkvisionRange(t)).toBe(60)
  })

  it('stout halfling: veleno, niente scurovisione', () => {
    const h = c({ variant: 'dnd5e', race: 'halfling', subrace: 'stout-halfling', featuresTraits: [] })
    expect(damageResistances(h)).toContain('poison')
    expect(darkvisionRange(h)).toBe(0)
  })

  it('cleric 5: slot 4/3/2, un 1° speso resta 3', () => {
    const base = {
      variant: 'dnd5e' as const, className: 'cleric', subclass: 'life', level: 5,
      classes: [], spellcastingClass: 'cleric', hitDie: 8, spellSlotsExpended: {}, pactSlotsExpended: 0,
    }
    expect(spellSlotGrid(c(base)).levels.map(s => `${s.level}:${s.remaining}/${s.max}`)).toEqual(['1:4/4', '2:3/3', '3:2/2'])
    expect(spellSlotGrid(c({ ...base, spellSlotsExpended: { 1: 1 } })).levels[0]).toMatchObject({ remaining: 3, max: 4 })
  })

  it('warlock 2: solo patto, niente griglia da incantatore pieno', () => {
    const g = spellSlotGrid(c({
      variant: 'dnd5e', className: 'warlock', subclass: 'fiend', level: 2,
      classes: [], spellcastingClass: 'warlock', hitDie: 8, spellSlotsExpended: {}, pactSlotsExpended: 0,
    }))
    expect(g.levels).toEqual([])
    expect(g.pactMax).toBe(2)
    expect(g.pactRemaining).toBe(2)
  })
})
