import { describe, it, expect } from 'vitest'
import type { ResourceCharacter } from './classResources'
import {
  applyRestToResources,
  classLevel,
  expendResource,
  recoverSpellSlotLevels,
  resourceKey,
  resourcesFor,
  songOfRestDie,
} from './classResources'

function sheet(over: Partial<ResourceCharacter> = {}): ResourceCharacter {
  return {
    variant: 'dnd5e',
    className: 'fighter',
    subclass: 'champion',
    level: 5,
    classes: [],
    abilityScores: { str: 16, dex: 14, con: 16, int: 10, wis: 12, cha: 8 },
    race: 'human',
    subrace: '',
    racialBonuses: {},
    currentHp: 20,
    maxHp: 44,
    tempHp: 0,
    featureUsesSpent: {},
    spellSlotsExpended: {},
    pactSlotsExpended: 0,
    ...over,
  }
}

function named(id: string, char: ResourceCharacter) {
  return resourcesFor(char).find(r => r.id === id)
}

describe('privilegi di classe 2014', () => {
  it('l\'Ira segue la tabella, e al 20° non si traccia', () => {
    expect(named('rage', sheet({ className: 'barbarian', level: 1 }))?.max).toBe(2)
    expect(named('rage', sheet({ className: 'barbarian', level: 5 }))?.max).toBe(3)
    expect(named('rage', sheet({ className: 'barbarian', level: 12 }))?.max).toBe(5)
    expect(named('rage', sheet({ className: 'barbarian', level: 20 }))).toBeUndefined()
  })

  it('Incanalare divinità del chierico cresce a 2 e 6 e a 3 al 18°', () => {
    expect(named('channel-divinity', sheet({ className: 'cleric', level: 2 }))?.max).toBe(1)
    expect(named('channel-divinity', sheet({ className: 'cleric', subclass: 'clarity', level: 6 }))?.max).toBe(2)
    expect(named('channel-divinity', sheet({ className: 'cleric', level: 18 }))?.max).toBe(3)
  })

  it('Clarity Domain ha Radiant Reveal 1/riposo lungo dal 6°', () => {
    const c = sheet({ className: 'cleric', subclass: 'clarity', level: 6 })
    expect(named('radiant-reveal', c)?.max).toBe(1)
    expect(named('radiant-reveal', sheet({ className: 'cleric', subclass: 'life', level: 6 }))).toBeUndefined()
  })

  it('Ki è pari al livello da monaco; Imposizione delle mani è livello × 5', () => {
    expect(named('ki', sheet({ className: 'monk', level: 5 }))?.max).toBe(5)
    expect(named('lay-on-hands', sheet({ className: 'paladin', level: 6 }))?.max).toBe(30)
  })

  it('l\'Ispirazione bardica si ricarica col lungo fino al 4°, col breve dal 5°', () => {
    expect(named('bardic-inspiration', sheet({ className: 'bard', level: 4, abilityScores: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } }))?.recharge).toBe('long')
    expect(named('bardic-inspiration', sheet({ className: 'bard', level: 5, abilityScores: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } }))?.recharge).toBe('short')
    expect(named('bardic-inspiration', sheet({ className: 'bard', level: 1, abilityScores: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 16 } }))?.max).toBe(3)
  })

  it('il 2024 non ha i contatori di classe del 2014', () => {
    expect(named('rage', sheet({ variant: 'dnd2024', className: 'barbarian' }))).toBeUndefined()
    expect(named('second-wind', sheet({ variant: 'dnd2024' }))).toBeUndefined()
    expect(resourcesFor(sheet({ variant: 'dnd2024' }))).toEqual([])
  })

  it('Eladrin ha Passo fatato pari al bonus di competenza, 1/riposo lungo', () => {
    const eladrin = { race: 'elf' as const, subrace: 'eladrin' }
    expect(named('fey-step', sheet({ ...eladrin, level: 1 }))?.max).toBe(2)
    expect(named('fey-step', sheet({ ...eladrin, className: 'cleric', subclass: 'clarity', level: 6 }))?.max).toBe(3)
    expect(named('fey-step', sheet({ ...eladrin, level: 6 }))?.recharge).toBe('long')
    expect(named('fey-step', sheet({ race: 'elf', subrace: 'high-elf', level: 6 }))).toBeUndefined()
    expect(named('fey-step', sheet({ race: 'human', subrace: '', level: 6 }))).toBeUndefined()
  })

  it('il riposo breve non restituisce Passo fatato', () => {
    const key = resourceKey('elf', 'fey-step')
    const c = sheet({
      race: 'elf',
      subrace: 'eladrin',
      className: 'cleric',
      subclass: 'clarity',
      level: 6,
      featureUsesSpent: { [key]: 1 },
    })
    applyRestToResources(c, 'short')
    expect(c.featureUsesSpent?.[key]).toBe(1)
    applyRestToResources(c, 'long')
    expect(c.featureUsesSpent).toEqual({})
  })

  it('il Dragonide 2014 ha il soffio 1/riposo breve; il Mezzorco ha Resistenza implacabile 1/lungo', () => {
    const breath = sheet({ race: 'dragonborn', className: 'fighter', level: 1 })
    expect(named('breath-weapon', breath)?.max).toBe(1)
    expect(named('breath-weapon', breath)?.recharge).toBe('short')
    expect(named('breath-weapon', sheet({ variant: 'dnd2024', race: 'dragonborn', level: 1 }))?.recharge).toBe('long')
    expect(named('relentless-endurance', sheet({ race: 'half-orc', level: 1 }))?.max).toBe(1)
    expect(named('relentless-endurance', sheet({ race: 'half-orc', level: 1 }))?.key).toBe('half-orc:relentless-endurance')
    expect(named('relentless-endurance', sheet({ variant: 'dnd2024', race: 'orc', level: 1 }))?.key).toBe('orc:relentless-endurance')
    expect(named('relentless-endurance', sheet({ race: 'human', level: 1 }))).toBeUndefined()
    expect(named('stonecunning', sheet({ race: 'dwarf', subrace: 'hill-dwarf', level: 1 }))).toBeUndefined()
  })

  it('Integrità del corpo del monaco Open Hand cura 3 × livello e si ricarica col lungo', () => {
    const key = resourceKey('monk', 'wholeness-of-body')
    const c = sheet({
      className: 'monk', subclass: 'open-hand', level: 6, currentHp: 10, maxHp: 40,
    })
    expect(named('wholeness-of-body', c)?.max).toBe(1)
    expect(expendResource(c, key)).toEqual({ ok: true, healed: 18 })
    expect(c.currentHp).toBe(28)
    expect(named('wholeness-of-body', sheet({ className: 'monk', subclass: 'open-hand', level: 5 }))).toBeUndefined()
  })

  it('i privilegi SRD a tetto di usi seguono sottoclasse e ricarica', () => {
    expect(named('dark-ones-own-luck', sheet({
      className: 'warlock', subclass: 'fiend', level: 6,
    }))?.recharge).toBe('short')
    expect(named('hurl-through-hell', sheet({
      className: 'warlock', subclass: 'fiend', level: 14,
    }))?.max).toBe(1)
    expect(named('holy-nimbus', sheet({
      className: 'paladin', subclass: 'devotion', level: 20,
    }))?.max).toBe(1)
    expect(named('draconic-presence', sheet({
      className: 'sorcerer', subclass: 'draconic', level: 18,
    }))?.max).toBe(1)
    expect(named('signature-spells', sheet({
      className: 'wizard', subclass: 'evocation', level: 20,
    }))?.max).toBe(2)
    expect(named('signature-spells', sheet({
      className: 'wizard', subclass: 'evocation', level: 20,
    }))?.recharge).toBe('short')
    expect(named('dark-ones-own-luck', sheet({
      className: 'warlock', subclass: 'fiend', level: 5,
    }))).toBeUndefined()
  })

  it('il livello di classe sul multiclasse è quello della classe, non il totale', () => {
    const c = sheet({
      className: 'fighter',
      level: 7,
      classes: [
        { classId: 'fighter', subclass: 'champion', level: 5, hitDie: 10 },
        { classId: 'wizard', subclass: '', level: 2, hitDie: 6 },
      ],
    })
    expect(classLevel(c, 'fighter')).toBe(5)
    expect(classLevel(c, 'wizard')).toBe(2)
    expect(named('second-wind', c)?.max).toBe(1)
    expect(named('arcane-recovery', c)?.max).toBe(1)
    expect(named('action-surge', c)).toBeDefined()
    expect(named('indomitable', c)).toBeUndefined()
  })
})

describe('spendere e riposare', () => {
  it('Recuperare energie cura 1d10 medio + livello da guerriero', () => {
    const c = sheet({ currentHp: 20, maxHp: 44, level: 5 })
    const key = resourceKey('fighter', 'second-wind')
    const result = expendResource(c, key)
    expect(result).toEqual({ ok: true, healed: 11 })
    expect(c.currentHp).toBe(31)
    expect(c.featureUsesSpent?.[key]).toBe(1)
    expect(expendResource(c, key).ok).toBe(false)
  })

  it('il riposo breve restituisce Recuperare energie, non l\'Ira', () => {
    const c = sheet({
      className: 'barbarian',
      level: 3,
      classes: [
        { classId: 'barbarian', subclass: '', level: 3, hitDie: 12 },
        { classId: 'fighter', subclass: '', level: 1, hitDie: 10 },
      ],
      featureUsesSpent: {
        [resourceKey('barbarian', 'rage')]: 2,
        [resourceKey('fighter', 'second-wind')]: 1,
      },
    })
    applyRestToResources(c, 'short')
    expect(c.featureUsesSpent?.[resourceKey('fighter', 'second-wind')]).toBeUndefined()
    expect(c.featureUsesSpent?.[resourceKey('barbarian', 'rage')]).toBe(2)
    applyRestToResources(c, 'long')
    expect(c.featureUsesSpent).toEqual({})
  })

  it('Recupero arcano riprende gli slot bassi, senza toccare il 6°', () => {
    const c = sheet({
      className: 'wizard',
      level: 11,
      spellSlotsExpended: { 1: 2, 3: 1, 6: 1 },
    })
    const result = expendResource(c, resourceKey('wizard', 'arcane-recovery'))
    expect(result.ok).toBe(true)
    expect(result.recoveredLevels).toBe(5)
    expect(c.spellSlotsExpended).toEqual({ 6: 1 })
  })

  it('Maestro dell\'occulto rimette gli slot del Patto', () => {
    const c = sheet({ className: 'warlock', level: 20, pactSlotsExpended: 4 })
    expect(expendResource(c, resourceKey('warlock', 'eldritch-master')).ok).toBe(true)
    expect(c.pactSlotsExpended).toBe(0)
  })

  it('Ripristino stregonesco al 20° restituisce 4 punti al riposo breve', () => {
    const key = resourceKey('sorcerer', 'font-of-magic')
    const c = sheet({ className: 'sorcerer', level: 20, featureUsesSpent: { [key]: 10 } })
    applyRestToResources(c, 'short')
    expect(c.featureUsesSpent?.[key]).toBe(6)
  })
})

describe('Canto di riposo e recupero slot', () => {
  it('il dado extra cresce a 2 / 9 / 13 / 17', () => {
    expect(songOfRestDie(sheet({ className: 'fighter', level: 5 }))).toBe(0)
    expect(songOfRestDie(sheet({ className: 'bard', level: 2 }))).toBe(6)
    expect(songOfRestDie(sheet({ className: 'bard', level: 9 }))).toBe(8)
    expect(songOfRestDie(sheet({ className: 'bard', level: 13 }))).toBe(10)
    expect(songOfRestDie(sheet({ className: 'bard', level: 17 }))).toBe(12)
  })

  it('non recupera più del budget e ignora il 6°', () => {
    const c = { spellSlotsExpended: { 1: 1, 2: 1, 6: 1 } }
    expect(recoverSpellSlotLevels(c, 2)).toBe(1)
    expect(c.spellSlotsExpended).toEqual({ 2: 1, 6: 1 })
  })
})

describe('usi di specie 2024', () => {
  it('lo Nano ha Percettività della pietra pari al bonus di competenza, 1/riposo lungo', () => {
    const dwarf = sheet({ variant: 'dnd2024', race: 'dwarf', level: 1 })
    expect(named('stonecunning', dwarf)?.max).toBe(2)
    expect(named('stonecunning', sheet({ variant: 'dnd2024', race: 'dwarf', level: 5 }))?.max).toBe(3)
    expect(named('stonecunning', dwarf)?.recharge).toBe('long')
    expect(named('stonecunning', sheet({ race: 'dwarf', level: 5 }))).toBeUndefined()
  })

  it('il soffio del Dragonide è PB/lungo; il volo compare al 5°', () => {
    const lv1 = sheet({ variant: 'dnd2024', race: 'dragonborn', subrace: 'red', level: 1 })
    expect(named('breath-weapon', lv1)?.max).toBe(2)
    expect(named('draconic-flight', lv1)).toBeUndefined()
    expect(named('draconic-flight', sheet({ variant: 'dnd2024', race: 'dragonborn', level: 5 }))?.max).toBe(1)
  })

  it('Slancio dell\'orco si ricarica col breve e dà PF temporanei pari al PB', () => {
    const key = resourceKey('orc', 'adrenaline-rush')
    const c = sheet({ variant: 'dnd2024', race: 'orc', level: 5, tempHp: 0 })
    expect(named('adrenaline-rush', c)?.max).toBe(3)
    expect(named('adrenaline-rush', c)?.recharge).toBe('short')
    expect(named('relentless-endurance', c)?.max).toBe(1)
    expect(expendResource(c, key)).toEqual({ ok: true })
    expect(c.tempHp).toBe(3)
    expect(c.featureUsesSpent?.[key]).toBe(1)
    applyRestToResources(c, 'short')
    expect(c.featureUsesSpent?.[key]).toBeUndefined()
    expect(c.featureUsesSpent?.[resourceKey('orc', 'relentless-endurance')]).toBeUndefined()
  })

  it('il riposo breve non restituisce Percettività della pietra', () => {
    const key = resourceKey('dwarf', 'stonecunning')
    const c = sheet({
      variant: 'dnd2024',
      race: 'dwarf',
      level: 5,
      featureUsesSpent: { [key]: 1 },
    })
    applyRestToResources(c, 'short')
    expect(c.featureUsesSpent?.[key]).toBe(1)
    applyRestToResources(c, 'long')
    expect(c.featureUsesSpent).toEqual({})
  })

  it('Forma grande e Parlare con gli animali seguono stirpe e livello', () => {
    expect(named('large-form', sheet({ variant: 'dnd2024', race: 'goliath', level: 4 }))).toBeUndefined()
    expect(named('large-form', sheet({ variant: 'dnd2024', race: 'goliath', level: 5 }))?.max).toBe(1)
    expect(named('giant-ancestry', sheet({ variant: 'dnd2024', race: 'goliath', level: 1 }))?.max).toBe(2)
    expect(named('speak-with-animals', sheet({
      variant: 'dnd2024', race: 'gnome', subrace: 'forest-gnome', level: 5,
    }))?.max).toBe(3)
    expect(named('speak-with-animals', sheet({
      variant: 'dnd2024', race: 'gnome', subrace: 'rock-gnome', level: 5,
    }))).toBeUndefined()
  })
})
