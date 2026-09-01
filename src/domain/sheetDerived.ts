import type { CharacterData } from '@/stores/character'
import type { CasterType } from '@/data/dnd5e/classes'
import { bonusAbilita } from '@/domain/scheda'
import { getClasses, getRaces, getMulticlassSpellSlots, getSpellSlots } from '@/data'
import { findArmorById, armorIdFromName, armorSlug } from '@/utils/calculations'
import { hasPactMagic } from '@/utils/rest'

const DV60 = new Set(['darkvision', 'darkvision-60', 'feline-darkvision'])
const DV120 = new Set(['superior-darkvision', 'darkvision-120', 'elf-drow'])

const RES: Record<string, string> = {
  'dwarven-resilience': 'poison',
  'stout-resilience': 'poison',
  'hellish-resistance': 'fire',
}

const DRAGON: Record<string, string> = {
  black: 'acid', copper: 'acid',
  blue: 'lightning', bronze: 'lightning',
  brass: 'fire', gold: 'fire', red: 'fire',
  green: 'poison',
  silver: 'cold', white: 'cold',
}

function traitIds(char: Pick<CharacterData, 'variant' | 'race' | 'subrace' | 'featuresTraits'>): Set<string> {
  const race = getRaces(char.variant).find(r => r.id === char.race)
  const sub = race?.subraces.find(s => s.id === char.subrace)
  return new Set([
    ...(race?.traits ?? []),
    ...(sub?.traits ?? []),
    ...(char.featuresTraits ?? []).map(armorSlug),
  ])
}

function sumSlots(slots: Record<number, number>): number {
  return Object.values(slots).reduce((n, v) => n + v, 0)
}

/** 0 if none. */
export function darkvisionRange(
  char: Pick<CharacterData, 'variant' | 'race' | 'subrace' | 'featuresTraits'>,
): number {
  const ids = traitIds(char)
  let n = 0
  for (const id of ids) {
    if (DV60.has(id)) n = Math.max(n, 60)
    if (DV120.has(id)) n = Math.max(n, 120)
  }
  return n
}

export function passives(char: CharacterData): { perception: number; investigation: number; insight: number } {
  return {
    perception: 10 + bonusAbilita(char, 'perception', 'wis'),
    investigation: 10 + bonusAbilita(char, 'investigation', 'int'),
    insight: 10 + bonusAbilita(char, 'insight', 'wis'),
  }
}

export function damageResistances(
  char: Pick<CharacterData, 'variant' | 'race' | 'subrace' | 'featuresTraits'>,
): string[] {
  const ids = traitIds(char)
  const out = new Set<string>()
  for (const id of ids) {
    const t = RES[id]
    if (t) out.add(t)
  }
  if (ids.has('damage-resistance') || ids.has('damage-resistance-draconic')) {
    for (const [color, t] of Object.entries(DRAGON)) {
      if (ids.has(`dragonborn-${color}`)) out.add(t)
    }
  }
  return [...out]
}

export function stealthDisadvantage(char: Pick<CharacterData, 'armor' | 'armorId'>): boolean {
  return !!findArmorById(char.armorId || armorIdFromName(char.armor) || armorSlug(char.armor))?.stealthDisadvantage
}

type CasterChar = Pick<CharacterData,
  'variant' | 'className' | 'subclass' | 'level' | 'classes' | 'hitDie'
  | 'spellcastingClass' | 'spellSlotsExpended' | 'pactSlotsExpended'>

function casterEntries(char: CasterChar) {
  const classes = getClasses(char.variant)
  const entries = (char.classes ?? []).length >= 2
    ? char.classes
    : [{ classId: char.className, level: char.level, subclass: char.subclass, hitDie: char.hitDie }]
  return entries.map(entry => {
    const raw = classes.find(c => c.id === entry.classId)?.spellcasting?.casterType ?? null
    const casterType: CasterType | null = raw === 'third' && !entry.subclass ? null : raw
    return { classId: entry.classId, level: entry.level, casterType }
  })
}

/** Prepared slot remaining/max plus pact magic. Warlock prepared slots stay empty. */
export function spellSlotGrid(char: CasterChar): {
  levels: { level: number; remaining: number; max: number }[]
  pactMax: number
  pactRemaining: number
} {
  const multi = (char.classes ?? []).length >= 2
  const packed = multi ? getMulticlassSpellSlots(casterEntries(char), char.variant) : null
  const prepared = packed
    ? packed.slots
    : char.className === 'warlock' || !char.spellcastingClass
      ? {}
      : getSpellSlots(char.spellcastingClass, char.level, char.variant)
  const pactMax = !hasPactMagic(char) ? 0
    : packed ? sumSlots(packed.pactSlots)
      : sumSlots(getSpellSlots('warlock', char.level, char.variant))
  return {
    levels: Object.keys(prepared).map(Number).sort((a, b) => a - b).map(level => {
      const max = prepared[level] ?? 0
      return { level, max, remaining: Math.max(0, max - (char.spellSlotsExpended?.[level] ?? 0)) }
    }),
    pactMax,
    pactRemaining: Math.max(0, pactMax - (char.pactSlotsExpended ?? 0)),
  }
}
