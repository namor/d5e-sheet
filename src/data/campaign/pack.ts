import type { Background } from '../dnd5e/backgrounds'
import type { CharacterClass, ClassFeature, Subclass } from '../dnd5e/classes'
import type { WeaponData } from '../dnd5e/equipment'
import type { Race, Subrace } from '../dnd5e/races'
import type { Spell } from '../dnd5e/spells'
import { applyCatalog, catalogKey, type CatalogOverlay } from './apply'
import packJson from './pack.json'

/** Official race ids — homebrew subraces nest here instead of replacing the parent. */
const NEST_RACE = new Set([
  'dragonborn', 'dwarf', 'elf', 'gnome', 'half-elf', 'half-orc',
  'halfling', 'human', 'tiefling', 'goliath', 'orc',
])

interface PackSpell {
  level: string
  name: string
  description: string
  school: string
  ritual: string
  castingTime: string
  range: string
  components: string
  duration: string
  classes: string[]
}

interface PackSpecies {
  race: string
  subrace: string
  restricted: boolean
}

interface PackBackground {
  name: string
  skills: string
  tools: string
  languages: string
  feature: string
  featureDescription: string
}

interface PackSubclass {
  class: string
  name: string
}

interface PackSamira {
  cantrips: string[]
  spellsPrepared: string[]
  features: { name: string }[]
  skillsProf: string[]
  skillsExpertise: string[]
  languages: string[]
  armor: string
  shield: boolean
  weapon: string
  hp: number
  xp: number
  speed: number
  size: string
  age: string
  height: string
  weight: string
  hair: string
}

interface PackFile {
  spellNamesAllow: string[]
  homebrewSpells: PackSpell[]
  speciesAllow: PackSpecies[]
  homebrewSpecies: PackSpecies[]
  backgroundsAllow: { name: string }[]
  homebrewBackgrounds: PackBackground[]
  homebrewSubclasses: PackSubclass[]
  classesAllow: string[]
  samira: PackSamira
}

const pack = packJson as PackFile

export interface CampaignOverlay {
  races: CatalogOverlay<Race>
  subraces: Record<string, CatalogOverlay<Subrace>>
  classes: CatalogOverlay<CharacterClass>
  subclasses: Record<string, CatalogOverlay<Subclass>>
  backgrounds: CatalogOverlay<Background>
  spells: CatalogOverlay<Spell>
  equipment: { simpleWeapons: WeaponData[] }
}

function slug(name: string): string {
  return name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function spellId(name: string, level: number): string {
  const id = slug(name)
  return level === 0 ? id : `${level}-${id}`
}

function skillId(raw: string): string {
  const s = raw.trim().toLowerCase()
  if (s === 'athretics') return 'athletics'
  return s.replace(/[^a-z0-9]+/g, '-')
}

function parentClassId(raw: string): string {
  return slug(raw.split('\n')[0] ?? '')
}

function uniq(names: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const name of names) {
    const key = catalogKey(name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  return out
}

function toSpell(row: PackSpell): Spell {
  const level = Number.parseInt(row.level, 10) || 0
  return {
    id: spellId(row.name, level),
    name: row.name,
    level,
    school: row.school,
    castingTime: row.castingTime,
    range: row.range,
    components: row.components,
    duration: row.duration,
    description: row.description,
    ritual: row.ritual === 'True' ? true : undefined,
    classes: row.classes.map(c => c.toLowerCase()),
  }
}

function stubSpell(name: string, level: number, classes: string[] = ['cleric']): Spell {
  return {
    id: spellId(name, level),
    name,
    level,
    school: 'Necromancy',
    castingTime: '1 action',
    range: '60 feet',
    components: 'V, S',
    duration: 'Instantaneous',
    description: 'Campaign-allowed spell (full text not in the SRD).',
    classes,
  }
}

function raceStub(id: string, name: string, subraces: Subrace[]): Race {
  return {
    id,
    name,
    description: 'Campaign homebrew ancestry.',
    abilityBonuses: {},
    speed: 30,
    size: 'Medium',
    traits: [],
    languages: ['Common'],
    subraces,
  }
}

function classStub(
  id: string,
  name: string,
  hitDie: number,
  armor: string[],
  subclassName: string,
): CharacterClass {
  return {
    id,
    name,
    description: 'Campaign-allowed class.',
    hitDie,
    primaryAbility: id === 'artificer' ? ['int'] : ['cha'],
    savingThrows: id === 'artificer' ? ['con', 'int'] : ['con', 'cha'],
    armorProficiencies: armor,
    weaponProficiencies: ['simple'],
    toolProficiencies: [],
    skillChoices: ['arcana', 'history', 'insight', 'perception'],
    numSkillChoices: 2,
    startingEquipment: [],
    subclassLevel: id === 'heartbound' ? 1 : 3,
    subclassName,
    features: [],
    subclasses: [],
    spellcasting: null,
  }
}

const CLARITY_FEATURES: ClassFeature[] = [
  {
    id: 'luminous-insight',
    name: 'Luminous Insight',
    level: 1,
    description:
      'Expertise in Insight. Advantage on Wisdom (Perception) checks to locate hidden creatures or objects.',
  },
  {
    id: 'arcane-abjuration',
    name: 'Arcane Abjuration',
    level: 2,
    description:
      'Channel Divinity: as an action, one celestial, elemental, fey, or fiend within 30 feet must make a Wisdom save or be turned for 1 minute. At 5th level, a turned creature of CR 1/2 or lower may be banished.',
  },
  {
    id: 'tear-the-veil',
    name: 'Tear the Veil',
    level: 2,
    description:
      'Channel Divinity: as an action, a creature within 30 feet makes a Wisdom save; on a failure, illusions and shapeshifting on it are dispelled and you learn its nature.',
  },
  {
    id: 'radiant-reveal',
    name: 'Radiant Reveal',
    level: 6,
    description:
      'As an action, you shed dim light in a 20-foot radius for 1 minute. Creatures in the light cannot be Invisible, and you know their locations. Once per long rest.',
  },
]

const clarityDomain: Subclass = {
  id: 'clarity',
  name: 'Clarity Domain',
  description:
    'Campaign homebrew subclass. Expanded cantrips: Primal Savagery, Produce Flame.',
  features: CLARITY_FEATURES,
}

function toSubclass(name: string): Subclass {
  if (catalogKey(name) === 'clarity') return clarityDomain
  return { id: slug(name), name, description: 'Campaign homebrew subclass.', features: [] }
}

function subraceStub(name: string): Subrace {
  return { id: slug(name), name, abilityBonuses: {}, traits: [] }
}

const eladrin: Subrace = {
  id: 'eladrin',
  name: 'Eladrin',
  // MToF Cha+1. Samira's custom WIS-focused ASI is on the character, not this trait.
  abilityBonuses: { cha: 1 },
  traits: ['fey-step', 'eladrin-season'],
}

function buildRaces(): { extras: Race[]; nested: Record<string, CatalogOverlay<Subrace>> } {
  const nested: Record<string, CatalogOverlay<Subrace>> = {
    elf: { extras: [eladrin] },
  }
  const extras: Race[] = []
  const grouped = new Map<string, string[]>()
  for (const row of pack.homebrewSpecies) {
    if (row.restricted) continue
    const subs = grouped.get(row.race) ?? []
    if (row.subrace) subs.push(row.subrace)
    grouped.set(row.race, subs)
  }
  for (const [name, subNames] of grouped) {
    const id = slug(name)
    const subs = subNames.map(subraceStub)
    if (NEST_RACE.has(id)) {
      nested[id] = { extras: [...(nested[id]?.extras ?? []), ...subs] }
      continue
    }
    extras.push(raceStub(id, name, subs))
  }
  return { extras, nested }
}

function buildSubclasses(): Record<string, CatalogOverlay<Subclass>> {
  const out: Record<string, CatalogOverlay<Subclass>> = {}
  for (const row of pack.homebrewSubclasses) {
    const parent = parentClassId(row.class)
    if (!parent) continue
    const extras = out[parent]?.extras ?? []
    extras.push(toSubclass(row.name))
    out[parent] = { extras }
  }
  return out
}

function toBackground(row: PackBackground): Background {
  const lang = row.languages.trim().toLowerCase()
  return {
    id: slug(row.name),
    name: row.name,
    description: 'Campaign homebrew background.',
    skillProficiencies: row.skills.split(',').map(skillId).filter(Boolean),
    toolProficiencies: row.tools.trim().toLowerCase() === 'none' ? [] : [row.tools],
    languages: lang === 'none' || lang === '' ? 0 : lang.startsWith('two') ? 2 : 1,
    equipment: [],
    feature: { name: row.feature, description: row.featureDescription },
  }
}

const races = buildRaces()

export const campaignOverlay: CampaignOverlay = {
  races: {
    extras: races.extras,
    // ponytail: the sheet names (Chromatic Dragonborn) don't match SRD ids
    // (dragonborn). Subtractive allow dropped official races; extras + deny
    // keep SRD, add homebrew, and hide Ursanin. Allow lists stay on `campaignAllow`.
    deny: ['Ursanin'],
  },
  subraces: races.nested,
  classes: {
    extras: [
      classStub('artificer', 'Artificer', 8, ['light', 'medium', 'shields'], 'Specialisation'),
      classStub('heartbound', 'Heartbound', 8, [], 'Anatomy'),
    ],
  },
  subclasses: buildSubclasses(),
  backgrounds: {
    extras: pack.homebrewBackgrounds.map(toBackground),
  },
  spells: {
    extras: [
      ...pack.homebrewSpells.map(toSpell),
      // XGE cantrips Samira and Clarity use; not in the 2014 SRD.
      stubSpell('Toll the Dead', 0, ['cleric', 'warlock', 'wizard']),
      stubSpell('Primal Savagery', 0, ['druid']),
    ],
  },
  equipment: {
    simpleWeapons: [
      {
        name: 'Yklwa',
        damage: '1d8',
        damageType: 'piercing',
        properties: ['thrown (10/30)'],
        cost: '1 gp',
        weight: 3,
      },
    ],
  },
}

/** Sheet allow-lists: used by tests and a future picker; getters do not subtract. */
export const campaignAllow = {
  spells: pack.spellNamesAllow,
  species: uniq(pack.speciesAllow.filter(s => !s.restricted).map(s => s.race)),
  backgrounds: pack.backgroundsAllow.map(b => b.name),
  classes: pack.classesAllow,
}

/** Tratti di specie della campagna: testo dal foglio, non da MotM. */
export const campaignTraitDescriptions: Readonly<Record<string, string>> = {
  'fey-step':
    'As a bonus action, teleport 30 feet to an unoccupied space you can see. You can use this trait a number of times equal to your proficiency bonus, and you regain all expended uses when you finish a long rest. At 3rd level a seasonal extra applies (save DC 8 + proficiency bonus + Wisdom modifier). Autumn: up to two creatures within 10 feet must succeed on a Wisdom save or be charmed for 1 minute (ends if you or your allies damage them). Winter: one creature within 5 feet must succeed on a Wisdom save or be frightened of you until the end of your next turn. Spring: you can also teleport one willing creature you can see within 5 feet of your start or end space, to within 5 feet of you. Summer: each creature of your choice within 5 feet takes fire damage equal to your proficiency bonus.',
  'eladrin-season':
    'Your current season is flavor that changes when you finish a Trance: Autumn (peace and goodwill), Winter (sorrow), Spring (cheer and celebration), or Summer (boldness and aggression).',
}

/** Sheet facts used by the Samira blog character — not imported at runtime by getters. */
export const samiraSheet = pack.samira

/** Apply the campaign spell overlay (homebrew extras only). */
export function applySpellOverlay(base: readonly Spell[]): Spell[] {
  if (!base.length) return []
  return applyCatalog(base, campaignOverlay.spells)
}
