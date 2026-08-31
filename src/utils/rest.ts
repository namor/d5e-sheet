import type { CharacterData } from '@/stores/character'
import { modifier } from '@/utils/calculations'
import { applyRestToResources, songOfRestDie } from '@/utils/classResources'

/**
 * Riposo breve, riposo lungo e dadi vita — PHB 2014 / SRD 5.1, con la
 * differenza del 2024 sul recupero dei dadi (tutti, non la metà).
 *
 * I privilegi con un numero di usi (Ira, Ki, Incanalare divinità, …) stanno
 * in `classResources.ts` e si azzerano qui insieme a slot e dadi vita.
 */

export type RestCharacter = Pick<
  CharacterData,
  | 'level'
  | 'classes'
  | 'className'
  | 'subclass'
  | 'race'
  | 'subrace'
  | 'hitDie'
  | 'abilityScores'
  | 'racialBonuses'
  | 'currentHp'
  | 'maxHp'
  | 'tempHp'
  | 'variant'
> & {
  hitDiceSpent?: number
  spellSlotsExpended?: Record<number, number>
  pactSlotsExpended?: number
  featureUsesSpent?: Record<string, number>
}

export function totalHitDice(char: Pick<CharacterData, 'level' | 'classes'>): number {
  const classes = char.classes ?? []
  if (classes.length >= 2) {
    return classes.reduce((n, c) => n + Math.max(0, c.level), 0)
  }
  return Math.max(0, char.level)
}

export function hitDiceRemaining(char: Pick<CharacterData, 'level' | 'classes'> & { hitDiceSpent?: number }): number {
  return Math.max(0, totalHitDice(char) - (char.hitDiceSpent ?? 0))
}

/** Media del dado vita usata anche per i PF al salire di livello: floor(dado/2)+1. */
export function averageHitDieRoll(die: number): number {
  return Math.floor(die / 2) + 1
}

export function hitDieHealing(die: number, conMod: number, roll?: number): number {
  const face = roll == null
    ? averageHitDieRoll(die)
    : Math.min(die, Math.max(1, Math.trunc(roll)))
  return Math.max(0, face + conMod)
}

export function hitDiceRecoveredOnLongRest(total: number, variant: CharacterData['variant']): number {
  if (total <= 0) return 0
  // 2024: si recuperano tutti i dadi vita. 2014 e i telai che lo riusano: metà, minimo 1.
  if (variant === 'dnd2024') return total
  return Math.max(1, Math.floor(total / 2))
}

export function clampHitDiceSpent(char: RestCharacter): void {
  const spent = char.hitDiceSpent ?? 0
  char.hitDiceSpent = Math.min(Math.max(0, spent), totalHitDice(char))
}

function conMod(char: RestCharacter): number {
  return modifier(char.abilityScores.con + (char.racialBonuses.con || 0))
}

/**
 * Spende un dado vita (a fine riposo breve, o quando il tavolo lo chiede).
 * Senza `roll` usa la media del dado, la stessa del salire di livello.
 */
export function spendHitDie(
  char: RestCharacter,
  opts?: { roll?: number; die?: number },
): { healed: number } | null {
  clampHitDiceSpent(char)
  if (hitDiceRemaining(char) <= 0) return null
  const die = opts?.die ?? char.hitDie
  const song = songOfRestDie(char)
  // ponytail: il Canto di riposo PHB vale solo a fine riposo breve, per il
  // gruppo. Qui si applica a ogni dado vita speso dal bardo sulla sua scheda.
  const healed = hitDieHealing(die, conMod(char), opts?.roll)
    + (song > 0 ? averageHitDieRoll(song) : 0)
  char.hitDiceSpent = (char.hitDiceSpent ?? 0) + 1
  char.currentHp = Math.min(char.maxHp, char.currentHp + healed)
  return { healed }
}

/** Il Patto Magico e i privilegi a ricarica breve tornano con un riposo breve. */
export function shortRest(char: RestCharacter): void {
  char.pactSlotsExpended = 0
  applyRestToResources(char, 'short')
}

/**
 * Riposo lungo. Serve almeno 1 PF all'inizio, come sul PHB: a 0 PF non si
 * beneficia del riposo (si è morti o in punto di morte, non a letto).
 */
export function longRest(char: RestCharacter): boolean {
  if (char.currentHp < 1) return false
  char.currentHp = char.maxHp
  char.tempHp = 0
  const total = totalHitDice(char)
  const recovered = hitDiceRecoveredOnLongRest(total, char.variant)
  char.hitDiceSpent = Math.max(0, (char.hitDiceSpent ?? 0) - recovered)
  char.spellSlotsExpended = {}
  char.pactSlotsExpended = 0
  applyRestToResources(char, 'long')
  return true
}

export function expendedAtLevel(expended: Record<number, number> | undefined, level: number): number {
  return expended?.[level] ?? 0
}

export function expendSpellSlot(
  char: RestCharacter,
  level: number,
  maxAtLevel: number,
): boolean {
  if (level < 1 || level > 9 || maxAtLevel <= 0) return false
  const used = expendedAtLevel(char.spellSlotsExpended, level)
  if (used >= maxAtLevel) return false
  char.spellSlotsExpended = { ...(char.spellSlotsExpended ?? {}), [level]: used + 1 }
  return true
}

export function restoreSpellSlot(char: RestCharacter, level: number): boolean {
  const used = expendedAtLevel(char.spellSlotsExpended, level)
  if (used <= 0) return false
  const next = { ...(char.spellSlotsExpended ?? {}) }
  if (used === 1) delete next[level]
  else next[level] = used - 1
  char.spellSlotsExpended = next
  return true
}

export function expendPactSlot(char: RestCharacter, maxSlots: number): boolean {
  const used = char.pactSlotsExpended ?? 0
  if (maxSlots <= 0 || used >= maxSlots) return false
  char.pactSlotsExpended = used + 1
  return true
}

export function restorePactSlot(char: RestCharacter): boolean {
  const used = char.pactSlotsExpended ?? 0
  if (used <= 0) return false
  char.pactSlotsExpended = used - 1
  return true
}

export function hasPactMagic(char: Pick<CharacterData, 'className' | 'classes'>): boolean {
  if (char.className === 'warlock') return true
  return (char.classes ?? []).some(c => c.classId === 'warlock')
}
