import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { setActivePinia, createPinia } from 'pinia'
import { useCharacterStore } from '@/stores/character'
import { preloadVariantData } from '@/data'
import RestControls from './RestControls.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en: {} },
  missingWarn: false,
  fallbackWarn: false,
})

function mountFighter() {
  const store = useCharacterStore()
  store.resetCharacter()
  store.character.variant = 'dnd5e'
  store.character.className = 'fighter'
  store.character.abilityScores = { str: 16, dex: 14, con: 16, int: 10, wis: 12, cha: 8 }
  store.character.level = 5
  store.syncClassAndLevel()
  store.character.currentHp = 20
  const wrapper = mount(RestControls, { global: { plugins: [i18n] } })
  return { store, wrapper }
}

describe('riposo sulla scheda', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd5e')
  })
  beforeEach(() => setActivePinia(createPinia()))

  it('spendere un dado vita cura con la media del dado', async () => {
    const { store, wrapper } = mountFighter()
    const spend = wrapper.findAll('button').find(b => b.text().includes('rest.spendHitDie'))
    expect(spend).toBeDefined()
    await spend!.trigger('click')
    expect(store.character.currentHp).toBe(29)
    expect(store.character.hitDiceSpent).toBe(1)
  })

  it('il riposo lungo rimette i PF e recupera metà dei dadi', async () => {
    const { store, wrapper } = mountFighter()
    store.character.hitDiceSpent = 4
    store.character.currentHp = 12
    store.character.tempHp = 3
    await wrapper.vm.$nextTick()
    const longRest = wrapper.findAll('button').find(b => b.text().includes('rest.longRest'))
    await longRest!.trigger('click')
    expect(store.character.currentHp).toBe(store.character.maxHp)
    expect(store.character.tempHp).toBe(0)
    expect(store.character.hitDiceSpent).toBe(2)
  })

  it('Recuperare energie cura e consuma l\'uso', async () => {
    const { store, wrapper } = mountFighter()
    const secondWind = wrapper.findAll('button').find(b => b.text().includes('Second Wind'))
    expect(secondWind).toBeDefined()
    await secondWind!.trigger('click')
    expect(store.character.currentHp).toBe(31)
    expect(store.character.featureUsesSpent?.['fighter:second-wind']).toBe(1)
  })
})
