import { describe, it, expect } from 'vitest'
import type { CharacterData } from '@/stores/character'
import {
  averageHitDieRoll,
  clampHitDiceSpent,
  expendPactSlot,
  expendSpellSlot,
  hasPactMagic,
  hitDiceRecoveredOnLongRest,
  hitDiceRemaining,
  hitDieHealing,
  longRest,
  shortRest,
  spendHitDie,
  totalHitDice,
} from './rest'

function fighter(over: Partial<CharacterData> = {}): CharacterData {
  return {
    id: 't',
    variant: 'dnd5e',
    name: 'Test',
    playerName: '',
    race: 'human',
    subrace: '',
    className: 'fighter',
    subclass: 'champion',
    level: 5,
    background: 'soldier',
    alignment: 'ln',
    experiencePoints: 0,
    abilityScores: { str: 16, dex: 14, con: 16, int: 10, wis: 12, cha: 8 },
    racialBonuses: {},
    skillProficiencies: [],
    skillExpertise: [],
    savingThrowProficiencies: ['str', 'con'],
    languages: [],
    proficienciesOther: [],
    weapons: [],
    armor: '',
    shield: false,
    equipment: [],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    personalityTraits: '',
    ideals: '',
    bonds: '',
    flaws: '',
    featuresTraits: [],
    backstory: '',
    age: '',
    height: '',
    weight: '',
    eyes: '',
    hair: '',
    skin: '',
    allies: '',
    treasure: '',
    spellcastingClass: '',
    spellcastingAbility: '',
    cantrips: [],
    spellsKnown: [],
    spellsPrepared: [],
    hitDie: 10,
    maxHp: 44,
    currentHp: 20,
    tempHp: 5,
    speed: 30,
    brawlingMoves: [],
    misdeeds: '',
    size: 'Medium',
    whacksLevel: 0,
    mark: '',
    markSpirit: '',
    virtue: '',
    sin: '',
    humanity: 10,
    sessionNotes: '',
    classes: [],
    hitDiceSpent: 0,
    spellSlotsExpended: {},
    pactSlotsExpended: 0,
    ...over,
  }
}

describe('dadi vita', () => {
  it('conta un dado per livello, e la somma delle classi sul multiclasse', () => {
    expect(totalHitDice(fighter())).toBe(5)
    expect(totalHitDice(fighter({
      level: 6,
      classes: [
        { classId: 'fighter', subclass: '', level: 5, hitDie: 10 },
        { classId: 'wizard', subclass: '', level: 1, hitDie: 6 },
      ],
    }))).toBe(6)
  })

  it('la media del d10 è 6, come i PF al salire di livello', () => {
    expect(averageHitDieRoll(10)).toBe(6)
    expect(averageHitDieRoll(8)).toBe(5)
    expect(averageHitDieRoll(6)).toBe(4)
  })

  it('la guarigione è dado + COS, minimo 0', () => {
    expect(hitDieHealing(10, 3)).toBe(9)
    expect(hitDieHealing(10, 3, 1)).toBe(4)
    expect(hitDieHealing(8, -2, 1)).toBe(0)
  })

  it('spendere un dado vita cura e consuma il dado', () => {
    const c = fighter({ currentHp: 20, maxHp: 44, hitDiceSpent: 0 })
    const result = spendHitDie(c)
    expect(result).toEqual({ healed: 9 })
    expect(c.currentHp).toBe(29)
    expect(c.hitDiceSpent).toBe(1)
    expect(hitDiceRemaining(c)).toBe(4)
  })

  it('un tiro dichiarato vince sulla media', () => {
    const c = fighter({ currentHp: 10 })
    expect(spendHitDie(c, { roll: 10 })?.healed).toBe(13)
    expect(c.currentHp).toBe(23)
  })

  it('non si spende oltre il massimo, e non si supera il massimo di PF', () => {
    const vuoto = fighter({ hitDiceSpent: 5, currentHp: 10 })
    expect(spendHitDie(vuoto)).toBeNull()
    expect(vuoto.currentHp).toBe(10)

    const quasiPieno = fighter({ currentHp: 40, maxHp: 44 })
    expect(spendHitDie(quasiPieno)?.healed).toBe(9)
    expect(quasiPieno.currentHp).toBe(44)
  })

  it('scendendo di livello i dadi spesi non restano oltre il nuovo totale', () => {
    const c = fighter({ level: 3, hitDiceSpent: 5 })
    clampHitDiceSpent(c)
    expect(c.hitDiceSpent).toBe(3)
  })
})

describe('riposo', () => {
  it('il 2014 recupera metà dei dadi (minimo 1); il 2024 li recupera tutti', () => {
    expect(hitDiceRecoveredOnLongRest(5, 'dnd5e')).toBe(2)
    expect(hitDiceRecoveredOnLongRest(1, 'dnd5e')).toBe(1)
    expect(hitDiceRecoveredOnLongRest(6, 'dnd2024')).toBe(6)
  })

  it('il riposo lungo rimette i PF, toglie i temporanei, recupera dadi e slot', () => {
    const c = fighter({
      currentHp: 12,
      tempHp: 8,
      hitDiceSpent: 4,
      spellSlotsExpended: { 1: 2, 2: 1 },
      pactSlotsExpended: 2,
    })
    expect(longRest(c)).toBe(true)
    expect(c.currentHp).toBe(44)
    expect(c.tempHp).toBe(0)
    expect(c.hitDiceSpent).toBe(2)
    expect(c.spellSlotsExpended).toEqual({})
    expect(c.pactSlotsExpended).toBe(0)
  })

  it('a 0 PF il riposo lungo non sortisce effetto', () => {
    const c = fighter({ currentHp: 0, hitDiceSpent: 3, tempHp: 2 })
    expect(longRest(c)).toBe(false)
    expect(c.currentHp).toBe(0)
    expect(c.hitDiceSpent).toBe(3)
    expect(c.tempHp).toBe(2)
  })

  it('il riposo breve restituisce solo gli slot del Patto', () => {
    const c = fighter({
      className: 'warlock',
      currentHp: 12,
      spellSlotsExpended: { 1: 2 },
      pactSlotsExpended: 2,
      hitDiceSpent: 3,
    })
    shortRest(c)
    expect(c.pactSlotsExpended).toBe(0)
    expect(c.spellSlotsExpended).toEqual({ 1: 2 })
    expect(c.hitDiceSpent).toBe(3)
    expect(c.currentHp).toBe(12)
  })

  it('il Canto di riposo aggiunge la media del dado extra quando il bardo spende un dado vita', () => {
    const c = fighter({
      className: 'bard',
      hitDie: 8,
      level: 2,
      currentHp: 10,
      maxHp: 40,
    })
    // d8 medio 5 + COS 3 + d6 del canto medio 4
    expect(spendHitDie(c)?.healed).toBe(12)
    expect(c.currentHp).toBe(22)
  })
})

describe('slot', () => {
  it('non si spendono slot oltre il massimo del livello', () => {
    const c = fighter({ spellSlotsExpended: {} })
    expect(expendSpellSlot(c, 1, 4)).toBe(true)
    expect(expendSpellSlot(c, 1, 4)).toBe(true)
    expect(c.spellSlotsExpended?.[1]).toBe(2)
    expect(expendSpellSlot(c, 1, 2)).toBe(false)
  })

  it('gli slot del Patto sono un contatore unico', () => {
    const c = fighter({ pactSlotsExpended: 0 })
    expect(expendPactSlot(c, 2)).toBe(true)
    expect(expendPactSlot(c, 2)).toBe(true)
    expect(expendPactSlot(c, 2)).toBe(false)
    expect(c.pactSlotsExpended).toBe(2)
  })

  it('riconosce il Patto Magico dalla classe o dal multiclasse', () => {
    expect(hasPactMagic(fighter())).toBe(false)
    expect(hasPactMagic(fighter({ className: 'warlock' }))).toBe(true)
    expect(hasPactMagic(fighter({
      className: 'fighter',
      classes: [
        { classId: 'fighter', subclass: '', level: 5, hitDie: 10 },
        { classId: 'warlock', subclass: '', level: 1, hitDie: 8 },
      ],
    }))).toBe(true)
  })
})
