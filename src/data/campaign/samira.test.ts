import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCharacterStore } from '@/stores/character'
import { getClasses, getRaces, getSpells, preloadVariantData } from '../index'
import { samiraAlNadim } from './samira'

const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
const FINALS = { str: 12, dex: 14, con: 12, int: 12, wis: 17, cha: 13 }

describe('Samira al-Nadim', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd5e')
  })

  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('resolves race, subrace, class, and Clarity via getters, not raw modules', () => {
    const race = getRaces('dnd5e').find(r => r.id === samiraAlNadim.race)
    const sub = race?.subraces.find(s => s.id === samiraAlNadim.subrace)
    const cls = getClasses('dnd5e').find(c => c.id === samiraAlNadim.className)
    const subcls = cls?.subclasses.find(s => s.id === samiraAlNadim.subclass)
    expect(race).toBeDefined()
    expect(sub?.id).toBe('eladrin')
    expect(cls).toBeDefined()
    expect(subcls?.id).toBe('clarity')
    expect(subcls?.features.some(f => f.name === 'Luminous Insight')).toBe(true)
  })

  it('totals 12/14/12/12/17/13 after racial bonuses', () => {
    for (const a of ABILITIES) {
      const total = samiraAlNadim.abilityScores[a] + (samiraAlNadim.racialBonuses[a] ?? 0)
      expect(total, a).toBe(FINALS[a])
    }
  })

  it('includes Toll the Dead in the campaign spell catalog', () => {
    expect(getSpells('dnd5e').some(s => s.name === 'Toll the Dead')).toBe(true)
    expect(samiraAlNadim.cantrips).toContain('Toll the Dead')
  })

  it('round-trips through importJson / exportJson', () => {
    const store = useCharacterStore()
    const json = JSON.stringify(samiraAlNadim)
    const { data } = store.importJson(json)
    expect(data.name).toBe('Samira al-Nadim')
    expect(data.race).toBe('elf')
    expect(data.subrace).toBe('eladrin')
    expect(data.className).toBe('cleric')
    expect(data.subclass).toBe('clarity')
    expect(data.maxHp).toBe(33)
    const again = store.exportJson()
    const parsed = JSON.parse(again) as { name: string; subclass: string }
    expect(parsed.name).toBe('Samira al-Nadim')
    expect(parsed.subclass).toBe('clarity')
  })
})
