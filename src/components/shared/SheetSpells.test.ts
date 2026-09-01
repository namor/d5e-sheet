import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { useCharacterStore } from '@/stores/character'
import { preloadVariantData, getSpells } from '@/data'
import { hasPactMagic } from '@/utils/rest'
import { proficiencyBonus, modifier, spellSaveDC, spellAttackBonus } from '@/utils/calculations'
import SheetSpells from './SheetSpells.vue'

beforeAll(async () => { await preloadVariantData('dnd5e') })
beforeEach(() => setActivePinia(createPinia()))

function overlay(patch: Record<string, unknown>) {
  const store = useCharacterStore()
  store.resetCharacter()
  Object.assign(store.character, { variant: 'dnd5e', ...patch })
  store.syncClassAndLevel()
  Object.assign(store.character, patch)
  return store
}

function mountChar(store: ReturnType<typeof useCharacterStore>) {
  return mount(SheetSpells, { props: { char: store.character } })
}

function cleric5(extra: Record<string, unknown> = {}) {
  return overlay({
    className: 'cleric',
    level: 5,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 16, cha: 10 },
    racialBonuses: {},
    spellcastingAbility: 'wis',
    spellcastingClass: 'cleric',
    cantrips: ['Guidance'],
    spellsPrepared: ['Guiding Bolt', 'Cure Wounds'],
    ...extra,
  })
}

describe('SheetSpells', () => {
  it('cleric 5: DC 14, +6 attack, 4/4 first-level slots, Guiding Bolt expands', () => {
    expect(proficiencyBonus(5)).toBe(3)
    expect(modifier(16)).toBe(3)
    expect(spellSaveDC(3, 3)).toBe(14)
    expect(spellAttackBonus(3, 3)).toBe(6)

    const wrapper = mountChar(cleric5())
    const text = wrapper.text()
    expect(text).toContain('Spells')
    expect(text).toContain('Spell Save DC: 14')
    expect(text).toContain('Spell Attack Bonus: +6')
    expect(text).toContain('Lv.1 4/4')
    expect(text).toContain('Guiding Bolt')

    const bolt = getSpells('dnd5e').find(s => s.name === 'Guiding Bolt' || s.id === '1-guiding-bolt')
    expect(bolt?.description).toMatch(/ray|ranged|radiant/i)
    const details = wrapper.findAll('details').find(d => d.find('summary').text() === 'Guiding Bolt')
    expect(details).toBeDefined()
    expect(details!.text()).toContain(bolt!.description)
    expect(details!.text()).toMatch(/ray|ranged|radiant/i)
  })

  it('expended level-1 slot shows 3/4 remaining', () => {
    const wrapper = mountChar(cleric5({ spellSlotsExpended: { 1: 1 } }))
    expect(wrapper.text()).toContain('Lv.1 3/4')
  })

  it('warlock 2 shows pact magic, not a full-caster Lv.1 grid', () => {
    const store = overlay({
      className: 'warlock',
      level: 2,
      spellcastingClass: 'warlock',
      spellcastingAbility: 'cha',
    })
    expect(hasPactMagic(store.character)).toBe(true)
    const wrapper = mountChar(store)
    expect(wrapper.text()).toMatch(/Pact Magic\s+2\/2/)
    expect(wrapper.text()).not.toContain('Lv.1')
  })

  it('non-caster fighter with empty spells renders nothing', () => {
    const wrapper = mountChar(overlay({ className: 'fighter', level: 5 }))
    expect(wrapper.text()).not.toContain('Spells')
    expect(wrapper.find('h3').exists()).toBe(false)
  })

  it('slot remaining/max is display-only', () => {
    const wrapper = mountChar(cleric5())
    expect(wrapper.findAll('button')).toHaveLength(0)
    expect(wrapper.text()).toContain('Lv.1 4/4')
    expect(wrapper.findAll('span').some(s => s.text().includes('Lv.1 4/4'))).toBe(true)
  })
})
