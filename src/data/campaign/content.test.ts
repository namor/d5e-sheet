import { describe, it, expect, beforeAll } from 'vitest'
import { getBackgrounds, getClasses, getEquipment, getRaces, getSpells, preloadVariantData } from '../index'
import { races as officialRaces } from '../dnd5e/races'
import { spells as officialSpells } from '../dnd5e/spells'
import { campaignAllow } from './pack'
import { catalogKey } from './apply'

describe('campaign overlay content', () => {
  beforeAll(async () => {
    await preloadVariantData('dnd5e')
  })

  it('spell allow-list has no empty junk names', () => {
    expect(campaignAllow.spells.filter(n => !catalogKey(n))).toEqual([])
  })

  it('keeps Fireball from the SRD and on the sheet allow-list', () => {
    expect(campaignAllow.spells.some(n => catalogKey(n) === 'fireball')).toBe(true)
    expect(getSpells('dnd5e').some(s => s.name === 'Fireball' || s.id === '3-fireball')).toBe(true)
  })

  it('adds homebrew snowspike', () => {
    expect(getSpells('dnd5e').some(s => s.id === 'snowspike' || s.name === 'Snowspike')).toBe(true)
  })

  it('adds Decompose', () => {
    expect(getSpells('dnd5e').some(s => s.name === 'Decompose')).toBe(true)
  })

  it('adds Eladrin on elf and Chitinoid, and denies Ursanin', () => {
    const races = getRaces('dnd5e')
    const elf = races.find(r => r.id === 'elf')
    expect(elf?.subraces.some(s => s.id === 'eladrin')).toBe(true)
    expect(races.some(r => r.id === 'chitinoid' || r.name === 'Chitinoid')).toBe(true)
    expect(races.some(r => catalogKey(r.id) === 'ursanin' || catalogKey(r.name) === 'ursanin')).toBe(false)
  })

  it('gives cleric the Clarity Domain with Luminous Insight', () => {
    const cleric = getClasses('dnd5e').find(c => c.id === 'cleric')
    const clarity = cleric?.subclasses.find(s => s.id === 'clarity')
    expect(clarity?.name).toBe('Clarity Domain')
    expect(clarity?.features.some(f => f.name === 'Luminous Insight')).toBe(true)
    expect(clarity?.features.some(f => f.name === 'Supreme Understanding')).toBe(true)
    expect(clarity?.features.find(f => f.name === 'Tear the Veil')?.description).toMatch(/shapeshifting/)
  })

  it('does not mutate official race or spell module exports', () => {
    const elfSubs = officialRaces.find(r => r.id === 'elf')?.subraces.map(s => s.id) ?? []
    expect(elfSubs).not.toContain('eladrin')
    expect(officialRaces.some(r => r.id === 'chitinoid')).toBe(false)
    expect(officialSpells.some(s => s.id === 'snowspike' || s.name === 'Snowspike')).toBe(false)
    expect(getRaces('dnd5e').find(r => r.id === 'elf')?.subraces.some(s => s.id === 'eladrin')).toBe(true)
  })

  it('adds the Yklwa to simple weapons', () => {
    expect(getEquipment('dnd5e').simpleWeapons.some(w => w.name === 'Yklwa')).toBe(true)
  })

  it('keeps sage on the background allow list', () => {
    expect(getBackgrounds('dnd5e').some(b => b.id === 'sage')).toBe(true)
  })

  it('still offers a full SRD fighter, not only campaign extras', () => {
    const races = getRaces('dnd5e')
    const cls = getClasses('dnd5e').find(c => c.id === 'fighter')
    expect(races.some(r => r.id === 'human')).toBe(true)
    expect(races.some(r => r.id === 'elf')).toBe(true)
    expect(cls?.subclasses.some(s => s.id === 'champion')).toBe(true)
    expect(getBackgrounds('dnd5e').some(b => b.id === 'soldier')).toBe(true)
    expect(getSpells('dnd5e').some(s => s.name === 'Fireball')).toBe(true)
  })
})
