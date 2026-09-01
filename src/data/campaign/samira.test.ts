import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { useCharacterStore } from '@/stores/character'
import { getClasses, getRaces, getSpells, preloadVariantData } from '../index'
import { bonusAbilita } from '@/domain/scheda'
import { samiraAlNadim } from './samira'
import { samiraSpec } from './pack'
import CharacterSheet from '@/components/shared/CharacterSheet.vue'
import messaggiEn from '@/i18n/locales/en.json'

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

  it('matches the live D&D Beyond sheet: XP, alignment, coins, prepared list', () => {
    expect(samiraAlNadim.experiencePoints).toBe(900)
    expect(samiraAlNadim.alignment).toBe('ln')
    expect(samiraAlNadim.playerName).toBe('princenamor')
    expect(samiraAlNadim.coins).toEqual({ cp: 57, sp: 11, ep: 0, gp: 115, pp: 30 })
    expect(samiraAlNadim.spellsPrepared).toEqual([
      'Command',
      'Cure Wounds',
      'Guiding Bolt',
      'Inflict Wounds',
      'Locate Object',
      'Spiritual Weapon',
      'Warding Bond',
      'Magic Circle',
      'Revivify',
      'Spirit Guardians',
    ])
    expect(samiraAlNadim.spellsPrepared).not.toContain('Detect Magic')
    expect(samiraAlNadim.equipment).toContain('Yklwa')
    expect(samiraAlNadim.equipment).toContain('Potion of Healing ×2')
    expect(samiraAlNadim.equipment).toContain('Flail Snail Potion ×3')
    expect(samiraAlNadim.equipment).toContain('Diamond ×2')
    expect(samiraAlNadim.equipment).toContain('Starlight Thistle ×2')
    expect(samiraAlNadim.treasure).toMatch(/Flail Snail Potion/)
    expect(samiraAlNadim.featuresTraits).toContain('Harness Divine Power')
    expect(samiraAlNadim.skillProficiencies).toContain('insight')
    expect(samiraAlNadim.skillExpertise).toContain('insight')
    expect(bonusAbilita(samiraAlNadim, 'insight', 'wis')).toBe(9)
    expect(samiraAlNadim.speed).toBe(30)
    expect(samiraAlNadim.size).toBe('Medium')
    expect(samiraAlNadim.featuresTraits).toContain('Keen Senses')
    expect(samiraAlNadim.featuresTraits).toContain('Fey Step')
  })

  it('shows 30 ft on the sheet, not only the metric conversion', () => {
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: messaggiEn } })
    const t = mount(CharacterSheet, {
      props: { char: samiraAlNadim },
      global: { plugins: [i18n] },
    }).text().replace(/\s+/g, ' ')
    expect(t).toMatch(/30 ft/)
    expect(t).toContain('9m')
    expect(t).toContain('Eladrin')
    expect(t).toContain('Keen Senses')
    expect(t).toContain('Flail Snail Potion')
    expect(t).toContain('Harness Divine Power')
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

  it('keeps the extracted spec complete: every feature and custom item has its text', () => {
    expect(samiraSpec.build.speed.walk).toBe(30)
    expect(samiraSpec.build.race.ddbIsSubRace).toBe(false)
    expect(samiraSpec.combat.maxHp).toBe(33)
    expect(samiraSpec.customItems).toHaveLength(13)
    expect(samiraSpec.inventory).toHaveLength(24)
    expect(samiraSpec.spells.known).toHaveLength(14)
    const flail = samiraSpec.customItems.find(i => i.name === 'Flail Snail Potion')
    expect(flail?.description).toMatch(/Extra 30ft move speed/)
    expect(samiraSpec.clarityDomain.features.map(f => f.name)).toEqual([
      'Luminous Insight',
      'Arcane Abjuration',
      'Tear the Veil',
      'Radiant Reveal',
      'Potent Spellcasting',
      'Supreme Understanding',
    ])
    for (const f of samiraSpec.features) {
      expect(f.description.length, f.name).toBeGreaterThan(10)
    }
    const tear = samiraSpec.clarityDomain.features.find(f => f.id === 'tear-the-veil')
    expect(tear?.description).toMatch(/shapeshifting/)
    const supreme = samiraSpec.clarityDomain.features.find(f => f.id === 'supreme-understanding')
    expect(supreme?.description).toMatch(/true seeing/)
  })
})
