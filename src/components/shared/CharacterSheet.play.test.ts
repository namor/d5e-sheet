import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { useCharacterStore, type CharacterData } from '@/stores/character'
import { preloadVariantData } from '@/data'
import CharacterSheet from './CharacterSheet.vue'
import RestControls from './RestControls.vue'
import { samiraAlNadim } from '@/data/campaign/samira'
import messaggiIt from '@/i18n/locales/it.json'
import messaggiEn from '@/i18n/locales/en.json'

const i18n = createI18n({
  legacy: false,
  locale: 'it',
  fallbackLocale: 'en',
  messages: { it: messaggiIt, en: messaggiEn },
})

function mountSheet(char: CharacterData, interactive = false) {
  return mount(CharacterSheet, {
    props: { char, interactive },
    global: { plugins: [i18n, createPinia()] },
  })
}

function text(w: ReturnType<typeof mount>) {
  return w.text().replace(/\s+/g, ' ')
}

function overlay(patch: Partial<CharacterData>, sync = false): CharacterData {
  const store = useCharacterStore()
  store.resetCharacter()
  Object.assign(store.character, patch)
  if (sync) {
    store.syncClassAndLevel()
    Object.assign(store.character, patch)
  }
  return store.character
}

function detailsNamed(wrapper: ReturnType<typeof mount>, name: string) {
  return wrapper.findAll('details').find(d => d.find('summary').text().includes(name))
}

function badge(wrapper: ReturnType<typeof mount>, name: string) {
  return detailsNamed(wrapper, name)!.find('span').text()
}

beforeAll(async () => {
  await preloadVariantData('dnd5e')
})

beforeEach(() => setActivePinia(createPinia()))

describe('English play sheet, Italian UI locale', () => {
  it('dwarf cleric 6: darkvision, speed, poison, Channel Divinity, English chrome', () => {
    const wrapper = mountSheet(overlay({
      race: 'dwarf',
      subrace: 'hill-dwarf',
      className: 'cleric',
      subclass: 'life',
      level: 6,
      speed: 25,
      spellcastingClass: 'cleric',
      spellcastingAbility: 'wis',
      featuresTraits: ['Channel Divinity', 'Darkvision', 'Dwarven Resilience'],
    }, true))
    const t = text(wrapper)
    expect(t).toContain('Darkvision 60 ft')
    expect(t).toContain('25 ft')
    expect(t).toContain('Resistances: poison')
    expect(badge(wrapper, 'Channel Divinity')).toBe('2/2')
    expect(t).toContain('Armor Class')
    expect(t).not.toContain('Classe Armatura')
    expect(t).toContain('Saving Throws')
    expect(t).not.toContain('Tiri Salvezza')
  })

  it('wood elf ranger 5: 35 ft and Darkvision 60 ft, no poison resistance', () => {
    const t = text(mountSheet(overlay({
      race: 'elf',
      subrace: 'wood-elf',
      className: 'ranger',
      level: 5,
      speed: 35,
    }, true)))
    expect(t).toContain('35 ft')
    expect(t).toContain('Darkvision 60 ft')
    expect(t).not.toContain('Resistances: poison')
  })

  it('drow fighter 5: Darkvision 120 ft and Second Wind 1/1', () => {
    const wrapper = mountSheet(overlay({
      race: 'elf',
      subrace: 'dark-elf',
      className: 'fighter',
      level: 5,
      speed: 30,
      featuresTraits: ['Second Wind', 'Superior Darkvision'],
    }, true))
    expect(text(wrapper)).toContain('Darkvision 120 ft')
    expect(badge(wrapper, 'Second Wind')).toBe('1/1')
  })

  it('human fighter 1: no darkvision, Second Wind 1/1', () => {
    const wrapper = mountSheet(overlay({
      race: 'human',
      className: 'fighter',
      level: 1,
      featuresTraits: ['Second Wind'],
    }, true))
    expect(text(wrapper)).not.toMatch(/Darkvision/)
    expect(badge(wrapper, 'Second Wind')).toBe('1/1')
  })

  it('scale mail shows stealth disadvantage; leather does not', () => {
    expect(text(mountSheet(overlay({ armor: 'Scale Mail' })))).toContain('Stealth: disadvantage')
    expect(text(mountSheet(overlay({ armor: 'Leather' })))).not.toContain('Stealth: disadvantage')
  })

  it('samira: English sheet, resources, Clarity, no rest controls when static', () => {
    const wrapper = mountSheet(samiraAlNadim, false)
    const t = text(wrapper)
    expect(t).toContain('30 ft')
    expect(t).toContain('Darkvision 60 ft')
    expect(badge(wrapper, 'Channel Divinity')).toBe('2/2')
    expect(badge(wrapper, 'Fey Step')).toBe('3/3')
    const insight = detailsNamed(wrapper, 'Luminous Insight')
    expect(insight).toBeDefined()
    insight!.element.setAttribute('open', '')
    expect(insight!.text()).toMatch(/insight|perception/i)
    expect(t).toContain('Eladrin')
    expect(t).toContain('Keen Senses')
    expect(t).toContain('Harness Divine Power')
    expect(t).not.toContain('Classe Armatura')
    expect(wrapper.findComponent(RestControls).exists()).toBe(false)
  })

  it('temp HP overlay prints Temporary HP 4', () => {
    expect(text(mountSheet(overlay({ tempHp: 4 })))).toContain('Temporary HP 4')
  })

  it('Passive Perception appears with a digit', () => {
    expect(text(mountSheet(samiraAlNadim))).toMatch(/Passive Perception \d+/)
  })
})
