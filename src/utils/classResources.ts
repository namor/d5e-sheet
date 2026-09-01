import type { AbilityScores, CharacterData } from '@/stores/character'
import { modifier, proficiencyBonus } from '@/utils/calculations'

/**
 * Contatori dei privilegi che si ricaricano col riposo.
 *
 * Classe: tabella PHB 2014. Il 2024 ha tetti e ricariche diversi — quei
 * privilegi di classe restano testo. Specie 2024: usi da SRD 5.2.1 (soffio,
 * percettività della pietra, slancio, ecc.). I privilegi senza un numero di
 * usi restano testo. Unlimited (Ira 20, Archidruido) non si traccia. Il
 * lockout di 7 giorni dell'Intervento divino conta come 1/riposo lungo.
 *
 * ponytail: un chierico/paladino multiclasse ha due pozze distinte, non la
 * regola PHB che somma gli usi. Chi vuole la somma le spende a mano.
 * Incantesimi di stirpe/retaggio (elfo, tiefling) senza slot non si tracciano:
 * sono preparazione, non un tetto di usi.
 */

export type ResourceRecharge = 'short' | 'long'

export type ResourceCharacter = Pick<
  CharacterData,
  | 'level'
  | 'classes'
  | 'className'
  | 'subclass'
  | 'race'
  | 'subrace'
  | 'variant'
  | 'abilityScores'
  | 'racialBonuses'
  | 'currentHp'
  | 'maxHp'
  | 'tempHp'
> & {
  spellSlotsExpended?: Record<number, number>
  pactSlotsExpended?: number
  featureUsesSpent?: Record<string, number>
}

export type ResourceEffect =
  | 'second-wind'
  | 'wholeness-of-body'
  | 'arcane-recovery'
  | 'natural-recovery'
  | 'eldritch-master'

interface ResourceDef {
  id: string
  classId: string
  name: string
  minLevel: number
  subclassId?: string
  recharge: ResourceRecharge
  /** Da questo livello di classe la ricarica diventa breve (Ispirazione bardica 5). */
  shortFromLevel?: number
  max: (classLevel: number, char: ResourceCharacter) => number
  effect?: ResourceEffect
}

export interface GrantedResource {
  key: string
  id: string
  classId: string
  name: string
  remaining: number
  max: number
  recharge: ResourceRecharge
  effect?: ResourceEffect
}

export interface ExpendResult {
  ok: boolean
  healed?: number
  recoveredLevels?: number
}

const UNLIMITED = 99

function abilityMod(char: ResourceCharacter, ability: keyof AbilityScores): number {
  return modifier(char.abilityScores[ability] + (char.racialBonuses[ability] || 0))
}

function atLeast(n: number, min: number): number {
  return Math.max(min, n)
}

/** Ira 2014: 2 / 3 / 4 / 5 / 6 / illimitata al 20°. */
function rageUses(level: number): number {
  if (level >= 20) return UNLIMITED
  if (level >= 17) return 6
  if (level >= 12) return 5
  if (level >= 6) return 4
  if (level >= 3) return 3
  return 2
}

function clericChannel(level: number): number {
  if (level >= 18) return 3
  if (level >= 6) return 2
  return 1
}

interface RacialResourceDef {
  id: string
  raceId: string
  subraceId?: string
  name: string
  edition: 'dnd5e' | 'dnd2024'
  recharge: ResourceRecharge
  minLevel?: number
  max: (char: ResourceCharacter) => number
}

/** Usi di specie. Eladrin 2014 dal foglio (non MotM); il resto da SRD 5.2.1. */
const RACIAL: readonly RacialResourceDef[] = [
  {
    id: 'fey-step', raceId: 'elf', subraceId: 'eladrin', name: 'Fey Step',
    edition: 'dnd5e', recharge: 'long', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'breath-weapon', raceId: 'dragonborn', name: 'Breath Weapon',
    edition: 'dnd5e', recharge: 'short', max: () => 1,
  },
  {
    id: 'relentless-endurance', raceId: 'half-orc', name: 'Relentless Endurance',
    edition: 'dnd5e', recharge: 'long', max: () => 1,
  },
  {
    id: 'breath-weapon', raceId: 'dragonborn', name: 'Breath Weapon',
    edition: 'dnd2024', recharge: 'long', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'draconic-flight', raceId: 'dragonborn', name: 'Draconic Flight',
    edition: 'dnd2024', minLevel: 5, recharge: 'long', max: () => 1,
  },
  {
    id: 'stonecunning', raceId: 'dwarf', name: 'Stonecunning',
    edition: 'dnd2024', recharge: 'long', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'speak-with-animals', raceId: 'gnome', subraceId: 'forest-gnome', name: 'Speak with Animals',
    edition: 'dnd2024', recharge: 'long', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'giant-ancestry', raceId: 'goliath', name: 'Giant Ancestry',
    edition: 'dnd2024', recharge: 'long', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'large-form', raceId: 'goliath', name: 'Large Form',
    edition: 'dnd2024', minLevel: 5, recharge: 'long', max: () => 1,
  },
  {
    id: 'adrenaline-rush', raceId: 'orc', name: 'Adrenaline Rush',
    edition: 'dnd2024', recharge: 'short', max: char => proficiencyBonus(char.level),
  },
  {
    id: 'relentless-endurance', raceId: 'orc', name: 'Relentless Endurance',
    edition: 'dnd2024', recharge: 'long', max: () => 1,
  },
]

const RESOURCES: readonly ResourceDef[] = [
  { id: 'rage', classId: 'barbarian', name: 'Rage', minLevel: 1, recharge: 'long', max: rageUses },
  {
    id: 'bardic-inspiration', classId: 'bard', name: 'Bardic Inspiration', minLevel: 1,
    recharge: 'long', shortFromLevel: 5,
    max: (_level, char) => atLeast(abilityMod(char, 'cha'), 1),
  },
  {
    id: 'channel-divinity', classId: 'cleric', name: 'Channel Divinity', minLevel: 2,
    recharge: 'short', max: clericChannel,
  },
  {
    id: 'divine-intervention', classId: 'cleric', name: 'Divine Intervention', minLevel: 10,
    recharge: 'long', max: () => 1,
  },
  {
    id: 'radiant-reveal', classId: 'cleric', subclassId: 'clarity', name: 'Radiant Reveal',
    minLevel: 6, recharge: 'long', max: () => 1,
  },
  {
    id: 'wild-shape', classId: 'druid', name: 'Wild Shape', minLevel: 2, recharge: 'short',
    max: level => (level >= 20 ? UNLIMITED : 2),
  },
  {
    id: 'natural-recovery', classId: 'druid', subclassId: 'land', name: 'Natural Recovery',
    minLevel: 2, recharge: 'long', max: () => 1, effect: 'natural-recovery',
  },
  {
    id: 'second-wind', classId: 'fighter', name: 'Second Wind', minLevel: 1,
    recharge: 'short', max: () => 1, effect: 'second-wind',
  },
  {
    id: 'action-surge', classId: 'fighter', name: 'Action Surge', minLevel: 2,
    recharge: 'short', max: level => (level >= 17 ? 2 : 1),
  },
  {
    id: 'indomitable', classId: 'fighter', name: 'Indomitable', minLevel: 9,
    recharge: 'long', max: level => (level >= 17 ? 3 : level >= 13 ? 2 : 1),
  },
  { id: 'ki', classId: 'monk', name: 'Ki', minLevel: 2, recharge: 'short', max: level => level },
  {
    id: 'wholeness-of-body', classId: 'monk', subclassId: 'open-hand', name: 'Wholeness of Body',
    minLevel: 6, recharge: 'long', max: () => 1, effect: 'wholeness-of-body',
  },
  {
    id: 'divine-sense', classId: 'paladin', name: 'Divine Sense', minLevel: 1,
    recharge: 'long', max: (_level, char) => Math.max(0, 1 + abilityMod(char, 'cha')),
  },
  {
    id: 'lay-on-hands', classId: 'paladin', name: 'Lay on Hands', minLevel: 1,
    recharge: 'long', max: level => level * 5,
  },
  {
    id: 'channel-divinity', classId: 'paladin', name: 'Channel Divinity', minLevel: 3,
    recharge: 'short', max: () => 1,
  },
  {
    id: 'cleansing-touch', classId: 'paladin', name: 'Cleansing Touch', minLevel: 14,
    recharge: 'long', max: (_level, char) => atLeast(abilityMod(char, 'cha'), 1),
  },
  {
    id: 'holy-nimbus', classId: 'paladin', subclassId: 'devotion', name: 'Holy Nimbus',
    minLevel: 20, recharge: 'long', max: () => 1,
  },
  {
    id: 'stroke-of-luck', classId: 'rogue', name: 'Stroke of Luck', minLevel: 20,
    recharge: 'short', max: () => 1,
  },
  {
    id: 'font-of-magic', classId: 'sorcerer', name: 'Font of Magic', minLevel: 2,
    recharge: 'long', max: level => level,
  },
  {
    id: 'draconic-presence', classId: 'sorcerer', subclassId: 'draconic', name: 'Draconic Presence',
    minLevel: 18, recharge: 'long', max: () => 1,
  },
  {
    id: 'mystic-arcanum-6', classId: 'warlock', name: 'Mystic Arcanum (6th level)',
    minLevel: 11, recharge: 'long', max: () => 1,
  },
  {
    id: 'mystic-arcanum-7', classId: 'warlock', name: 'Mystic Arcanum (7th level)',
    minLevel: 13, recharge: 'long', max: () => 1,
  },
  {
    id: 'mystic-arcanum-8', classId: 'warlock', name: 'Mystic Arcanum (8th level)',
    minLevel: 15, recharge: 'long', max: () => 1,
  },
  {
    id: 'mystic-arcanum-9', classId: 'warlock', name: 'Mystic Arcanum (9th level)',
    minLevel: 17, recharge: 'long', max: () => 1,
  },
  {
    id: 'eldritch-master', classId: 'warlock', name: 'Eldritch Master', minLevel: 20,
    recharge: 'long', max: () => 1, effect: 'eldritch-master',
  },
  {
    id: 'dark-ones-own-luck', classId: 'warlock', subclassId: 'fiend', name: 'Dark One\'s Own Luck',
    minLevel: 6, recharge: 'short', max: () => 1,
  },
  {
    id: 'hurl-through-hell', classId: 'warlock', subclassId: 'fiend', name: 'Hurl Through Hell',
    minLevel: 14, recharge: 'long', max: () => 1,
  },
  {
    id: 'arcane-recovery', classId: 'wizard', name: 'Arcane Recovery', minLevel: 1,
    recharge: 'long', max: () => 1, effect: 'arcane-recovery',
  },
  {
    id: 'signature-spells', classId: 'wizard', name: 'Signature Spells', minLevel: 20,
    recharge: 'short', max: () => 2,
  },
]

export function classEntries(
  char: Pick<CharacterData, 'className' | 'subclass' | 'level' | 'classes'>,
): { classId: string; level: number; subclass: string }[] {
  const multi = char.classes ?? []
  if (multi.length >= 2) {
    return multi.map(c => ({ classId: c.classId, level: c.level, subclass: c.subclass }))
  }
  if (!char.className) return []
  return [{ classId: char.className, level: char.level, subclass: char.subclass ?? '' }]
}

export function classLevel(
  char: Pick<CharacterData, 'className' | 'subclass' | 'level' | 'classes'>,
  classId: string,
): number {
  return classEntries(char).find(e => e.classId === classId)?.level ?? 0
}

export function resourceKey(classId: string, id: string): string {
  return `${classId}:${id}`
}

function rechargeOf(def: ResourceDef, classLevel: number): ResourceRecharge {
  if (def.shortFromLevel != null && classLevel >= def.shortFromLevel) return 'short'
  return def.recharge
}

/** Dado extra del Canto di riposo, o 0. */
export function songOfRestDie(
  char: Pick<CharacterData, 'className' | 'subclass' | 'level' | 'classes'>,
): number {
  const bard = classLevel(char, 'bard')
  if (bard < 2) return 0
  if (bard >= 17) return 12
  if (bard >= 13) return 10
  if (bard >= 9) return 8
  return 6
}

export function resourcesFor(char: ResourceCharacter): GrantedResource[] {
  const out: GrantedResource[] = []
  if (char.variant !== 'dnd2024') {
    const entries = classEntries(char)
    for (const def of RESOURCES) {
      const entry = entries.find(e => e.classId === def.classId)
      if (!entry || entry.level < def.minLevel) continue
      if (def.subclassId && entry.subclass !== def.subclassId) continue
      const max = def.max(entry.level, char)
      if (max <= 0 || max >= UNLIMITED) continue
      const key = resourceKey(def.classId, def.id)
      const spent = char.featureUsesSpent?.[key] ?? 0
      out.push({
        key,
        id: def.id,
        classId: def.classId,
        name: def.name,
        remaining: Math.max(0, max - spent),
        max,
        recharge: rechargeOf(def, entry.level),
        effect: def.effect,
      })
    }
  }
  for (const def of RACIAL) {
    if (char.variant !== def.edition) continue
    if (char.race !== def.raceId) continue
    if (def.subraceId && char.subrace !== def.subraceId) continue
    if (def.minLevel != null && char.level < def.minLevel) continue
    const max = def.max(char)
    if (max <= 0 || max >= UNLIMITED) continue
    const key = resourceKey(def.raceId, def.id)
    const spent = char.featureUsesSpent?.[key] ?? 0
    out.push({
      key,
      id: def.id,
      classId: def.raceId,
      name: def.name,
      remaining: Math.max(0, max - spent),
      max,
      recharge: def.recharge,
    })
  }
  return out
}

function defByKey(key: string): ResourceDef | undefined {
  const sep = key.indexOf(':')
  if (sep < 1) return undefined
  const classId = key.slice(0, sep)
  const id = key.slice(sep + 1)
  return RESOURCES.find(d => d.classId === classId && d.id === id)
}

/**
 * Recupera slot spesi, dal livello più basso, senza toccare il 6°+.
 * Ritorna quanti livelli di slot sono tornati.
 */
export function recoverSpellSlotLevels(
  char: { spellSlotsExpended?: Record<number, number> },
  budget: number,
): number {
  let left = budget
  const expended = { ...(char.spellSlotsExpended ?? {}) }
  for (let lvl = 1; lvl <= 5 && left > 0; lvl++) {
    while ((expended[lvl] ?? 0) > 0 && left >= lvl) {
      expended[lvl]!--
      left -= lvl
      if (expended[lvl] === 0) delete expended[lvl]
    }
  }
  char.spellSlotsExpended = expended
  return budget - left
}

export function expendResource(
  char: ResourceCharacter,
  key: string,
  amount = 1,
): ExpendResult {
  if (amount < 1 || !Number.isInteger(amount)) return { ok: false }
  const granted = resourcesFor(char).find(r => r.key === key)
  if (!granted || granted.remaining < amount) return { ok: false }
  const spent = { ...(char.featureUsesSpent ?? {}) }
  spent[key] = (spent[key] ?? 0) + amount
  char.featureUsesSpent = spent

  const def = defByKey(key)
  if (def?.effect === 'second-wind') {
    const fighterLv = classLevel(char, 'fighter')
    const healed = Math.max(0, 6 + fighterLv)
    char.currentHp = Math.min(char.maxHp, char.currentHp + healed)
    return { ok: true, healed }
  }
  if (def?.effect === 'wholeness-of-body') {
    const monkLv = classLevel(char, 'monk')
    const healed = Math.max(0, 3 * monkLv)
    char.currentHp = Math.min(char.maxHp, char.currentHp + healed)
    return { ok: true, healed }
  }
  if (def?.effect === 'arcane-recovery') {
    const wizardLv = classLevel(char, 'wizard')
    const recoveredLevels = recoverSpellSlotLevels(char, Math.ceil(wizardLv / 2))
    return { ok: true, recoveredLevels }
  }
  if (def?.effect === 'natural-recovery') {
    const druidLv = classLevel(char, 'druid')
    const recoveredLevels = recoverSpellSlotLevels(char, Math.ceil(druidLv / 2))
    return { ok: true, recoveredLevels }
  }
  if (def?.effect === 'eldritch-master') {
    char.pactSlotsExpended = 0
    return { ok: true }
  }
  if (granted.id === 'adrenaline-rush') {
    const pb = proficiencyBonus(char.level)
    char.tempHp = Math.max(char.tempHp ?? 0, pb)
    return { ok: true }
  }
  return { ok: true }
}

export function applyRestToResources(char: ResourceCharacter, rest: ResourceRecharge): void {
  if (rest === 'long') {
    char.featureUsesSpent = {}
    return
  }
  const granted = resourcesFor(char)
  const spent = { ...(char.featureUsesSpent ?? {}) }
  for (const r of granted) {
    if (r.recharge === 'short') delete spent[r.key]
  }
  if (classLevel(char, 'sorcerer') >= 20) {
    const key = resourceKey('sorcerer', 'font-of-magic')
    const used = spent[key] ?? 0
    if (used > 0) {
      spent[key] = Math.max(0, used - 4)
      if (spent[key] === 0) delete spent[key]
    }
  }
  char.featureUsesSpent = spent
}
