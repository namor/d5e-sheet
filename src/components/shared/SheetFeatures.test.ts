import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { setActivePinia, createPinia } from 'pinia'
import { useCharacterStore, type CharacterData } from '@/stores/character'
import { preloadVariantData } from '@/data'
import SheetFeatures from './SheetFeatures.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en: {} },
  missingWarn: false,
  fallbackWarn: false,
})

function sheet(patch: Partial<CharacterData>): CharacterData {
  const store = useCharacterStore()
  store.resetCharacter()
  Object.assign(store.character, patch)
  return store.character
}

function mountSheet(char: CharacterData) {
  return mount(SheetFeatures, {
    props: { char },
    global: { plugins: [i18n] },
  })
}

function detailsNamed(wrapper: ReturnType<typeof mount>, name: string) {
  return wrapper.findAll('details').find(d => d.find('summary').text().includes(name))
}

describe('SheetFeatures', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd5e')
  })
  beforeEach(() => setActivePinia(createPinia()))

  it('cleric 6 Clarity: Luminous Insight text and Channel Divinity 2/2', () => {
    const wrapper = mountSheet(sheet({
      className: 'cleric',
      subclass: 'clarity',
      level: 6,
      featuresTraits: ['Channel Divinity', 'Luminous Insight'],
    }))
    const insight = detailsNamed(wrapper, 'Luminous Insight')
    expect(insight).toBeDefined()
    insight!.element.setAttribute('open', '')
    expect(insight!.text()).toMatch(/insight|perception|Investigation/i)
    expect(detailsNamed(wrapper, 'Channel Divinity')!.find('span').text()).toBe('2/2')
  })

  it('fighter 5 Second Wind badge is 1/1', () => {
    const wrapper = mountSheet(sheet({
      className: 'fighter',
      level: 5,
      featuresTraits: ['Second Wind'],
    }))
    expect(detailsNamed(wrapper, 'Second Wind')!.find('span').text()).toBe('1/1')
  })

  it('eladrin Fey Step badge is 3/3 and teleports', () => {
    const wrapper = mountSheet(sheet({
      race: 'elf',
      subrace: 'eladrin',
      level: 6,
      featuresTraits: ['Fey Step'],
    }))
    const row = detailsNamed(wrapper, 'Fey Step')
    expect(row).toBeDefined()
    row!.element.setAttribute('open', '')
    expect(row!.find('span').text()).toBe('3/3')
    expect(row!.text()).toMatch(/teleport/i)
  })

  it('use badges are display-only, not buttons', () => {
    const wrapper = mountSheet(sheet({
      className: 'fighter',
      level: 5,
      featuresTraits: ['Second Wind'],
    }))
    expect(wrapper.findAll('details').length).toBeGreaterThan(0)
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('empty featuresTraits renders nothing', () => {
    const wrapper = mountSheet(sheet({ featuresTraits: [] }))
    expect(wrapper.text().trim()).toBe('')
    expect(wrapper.find('h3').exists()).toBe(false)
  })
})
