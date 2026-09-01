import { describe, expect, it } from 'vitest'
import { applyCatalog, catalogKey } from './apply'

const official = [
  { id: 'fireball', name: 'Fireball', level: 3 },
  { id: 'magic-missile', name: 'Magic Missile', level: 1 },
  { id: 'shield', name: 'Shield', level: 1 },
]

describe('applyCatalog', () => {
  it('returns the official list when no overlay is given', () => {
    expect(applyCatalog(official)).toEqual(official)
    expect(applyCatalog(official, {})).toEqual(official)
  })

  it('adds homebrew extras without dropping official rows', () => {
    const list = applyCatalog(official, {
      extras: [{ id: 'snowspike', name: 'Snowspike', level: 0 }],
    })
    expect(list.map(s => s.id)).toEqual(['fireball', 'magic-missile', 'shield', 'snowspike'])
  })

  it('overrides an official row by id without mutating the source', () => {
    const list = applyCatalog(official, {
      overrides: { fireball: { name: 'Fireball (house)' } },
    })
    expect(list.find(s => s.id === 'fireball')?.name).toBe('Fireball (house)')
    expect(official.find(s => s.id === 'fireball')?.name).toBe('Fireball')
    expect(list).toHaveLength(3)
  })

  it('replaces an official row when an extra reuses its id', () => {
    const list = applyCatalog(official, {
      extras: [{ id: 'fireball', name: 'Fireball (homebrew)', level: 3 }],
    })
    expect(list.find(s => s.id === 'fireball')?.name).toBe('Fireball (homebrew)')
    expect(list).toHaveLength(3)
  })

  it('allow-lists by name or id and still keeps extras', () => {
    const list = applyCatalog(official, {
      allow: ['Magic Missile'],
      extras: [{ id: 'decompose', name: 'Decompose', level: 0 }],
    })
    expect(list.map(s => s.id).sort()).toEqual(['decompose', 'magic-missile'])
  })

  it('deny wins over allow and extras', () => {
    const list = applyCatalog(official, {
      allow: ['fireball', 'magic-missile'],
      deny: ['Fireball', 'Ursanin'],
      extras: [{ id: 'ursanin', name: 'Ursanin', level: 0 }],
    })
    expect(list.map(s => s.id)).toEqual(['magic-missile'])
  })

  it('empty allow/deny is a no-op', () => {
    expect(applyCatalog(official, { allow: [], deny: [] })).toEqual(official)
  })
})

describe('catalogKey', () => {
  it('ignores case, punctuation, and copyright marks', () => {
    expect(catalogKey("Edju's Electron")).toBe(catalogKey('edjus-electron'))
    expect(catalogKey('Detect Magic ©️')).toBe('detectmagic')
  })
})
