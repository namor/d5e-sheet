/**
 * What each 2024 species trait does. English from SRD 5.2.1 (CC-BY-4.0).
 * Italian is not invented here: the companion pack has no trait bodies, so
 * the UI labels these `soloInglese`.
 *
 * Keyed by the ids in `races.ts`. Lives in the 2024 chunk (WSG 3.8).
 */
export const dnd2024TraitDescriptions: Readonly<Record<string, string>> = {
  'draconic-ancestry':
    'Your lineage stems from a dragon progenitor. Choose a kind of dragon from the Draconic Ancestors table. Your choice affects your Breath Weapon and Damage Resistance as well as your appearance: black (Acid), blue (Lightning), brass (Fire), bronze (Lightning), copper (Acid), gold (Fire), green (Poison), red (Fire), silver (Cold), or white (Cold).',
  'breath-weapon':
    'When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy in either a 15-foot Cone or a 30-foot Line that is 5 feet wide (choose the shape each time). Each creature in that area must make a Dexterity saving throw (DC 8 plus your Constitution modifier and Proficiency Bonus). On a failed save, a creature takes 1d10 damage of the type determined by your Draconic Ancestry trait. On a successful save, a creature takes half as much damage. This damage increases by 1d10 when you reach character levels 5 (2d10), 11 (3d10), and 17 (4d10). You can use this Breath Weapon a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.',
  'damage-resistance-draconic':
    'You have Resistance to the damage type determined by your Draconic Ancestry trait.',
  'darkvision-60':
    'You have Darkvision with a range of 60 feet.',
  'draconic-flight':
    'When you reach character level 5, you can channel draconic magic to give yourself temporary flight. As a Bonus Action, you sprout spectral wings on your back that last for 10 minutes or until you retract the wings (no action required) or have the Incapacitated condition. During that time, you have a Fly Speed equal to your Speed. Your wings appear to be made of the same energy as your Breath Weapon. Once you use this trait, you can\'t use it again until you finish a Long Rest.',
  'dragonborn-black': 'Acid. Your Breath Weapon and Damage Resistance use Acid.',
  'dragonborn-blue': 'Lightning. Your Breath Weapon and Damage Resistance use Lightning.',
  'dragonborn-brass': 'Fire. Your Breath Weapon and Damage Resistance use Fire.',
  'dragonborn-bronze': 'Lightning. Your Breath Weapon and Damage Resistance use Lightning.',
  'dragonborn-copper': 'Acid. Your Breath Weapon and Damage Resistance use Acid.',
  'dragonborn-gold': 'Fire. Your Breath Weapon and Damage Resistance use Fire.',
  'dragonborn-green': 'Poison. Your Breath Weapon and Damage Resistance use Poison.',
  'dragonborn-red': 'Fire. Your Breath Weapon and Damage Resistance use Fire.',
  'dragonborn-silver': 'Cold. Your Breath Weapon and Damage Resistance use Cold.',
  'dragonborn-white': 'Cold. Your Breath Weapon and Damage Resistance use Cold.',

  'darkvision-120':
    'You have Darkvision with a range of 120 feet.',
  'dwarven-resilience':
    'You have Resistance to Poison damage. You also have Advantage on saving throws you make to avoid or end the Poisoned condition.',
  'dwarven-toughness':
    'Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level.',
  stonecunning:
    'As a Bonus Action, you gain Tremorsense with a range of 60 feet for 10 minutes. You must be on a stone surface or touching a stone surface to use this Tremorsense. The stone can be natural or worked. You can use this Bonus Action a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.',

  'elven-lineage':
    'You are part of a lineage that grants you supernatural abilities. Choose a lineage from the Elven Lineages table and gain its level 1 benefit. When you reach character levels 3 and 5, you learn a higher-level spell as shown on the table. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have of the appropriate level. Intelligence, Wisdom, or Charisma is your spellcasting ability for these spells (choose the ability when you select the lineage).',
  'elf-drow':
    'The range of your Darkvision increases to 120 feet. You also know the Dancing Lights cantrip. At 3rd level, Faerie Fire; at 5th, Darkness.',
  'elf-high-elf':
    'You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace that cantrip with a different cantrip from the Wizard spell list. At 3rd level, Detect Magic; at 5th, Misty Step.',
  'elf-wood-elf':
    'Your Speed increases to 35 feet. You also know the Druidcraft cantrip. At 3rd level, Longstrider; at 5th, Pass without Trace.',
  'fey-ancestry':
    'You have Advantage on saving throws you make to avoid or end the Charmed condition.',
  'keen-senses':
    'You have proficiency in the Insight, Perception, or Survival skill.',
  trance:
    'You don\'t need to sleep, and magic can\'t put you to sleep. You can finish a Long Rest in 4 hours if you spend those hours in a trancelike meditation, during which you retain consciousness.',

  'gnomish-cunning':
    'You have Advantage on Intelligence, Wisdom, and Charisma saving throws.',
  'gnomish-lineage':
    'You are part of a lineage that grants you supernatural abilities. Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait (choose the ability when you select the lineage).',
  'gnome-forest-gnome':
    'You know the Minor Illusion cantrip. You also always have the Speak with Animals spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest. You can also use any spell slots you have to cast the spell.',
  'gnome-rock-gnome':
    'You know the Mending and Prestidigitation cantrips. In addition, you can spend 10 minutes casting Prestidigitation to create a Tiny clockwork device (AC 5, 1 HP), such as a toy, fire starter, or music box. When you create the device, you determine its function by choosing one effect from Prestidigitation; the device produces that effect whenever you or another creature takes a Bonus Action to activate it with a touch. You can have three such devices in existence at a time, and each falls apart 8 hours after its creation or when you dismantle it with a touch as a Utilize action.',

  'giant-ancestry':
    'You are descended from Giants. Choose one of the following benefits—a supernatural boon from your ancestry; you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.',
  'goliath-clouds-jaunt':
    'Cloud\'s Jaunt (Cloud Giant). As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see.',
  'goliath-fires-burn':
    'Fire\'s Burn (Fire Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target.',
  'goliath-frosts-chill':
    'Frost\'s Chill (Frost Giant). When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn.',
  'goliath-hills-tumble':
    'Hill\'s Tumble (Hill Giant). When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition.',
  'goliath-stones-endurance':
    'Stone\'s Endurance (Stone Giant). When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total.',
  'goliath-storms-thunder':
    'Storm\'s Thunder (Storm Giant). When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature.',
  'large-form':
    'Starting at character level 5, you can change your size to Large as a Bonus Action if you\'re in a big enough space. This transformation lasts for 10 minutes or until you end it (no action required). For that duration, you have Advantage on Strength checks, and your Speed increases by 10 feet. Once you use this trait, you can\'t use it again until you finish a Long Rest.',
  'powerful-build':
    'You have Advantage on any ability check you make to end the Grappled condition. You also count as one size larger when determining your carrying capacity.',

  brave:
    'You have Advantage on saving throws you make to avoid or end the Frightened condition.',
  'halfling-nimbleness':
    'You can move through the space of any creature that is a size larger than you, but you can\'t stop in the same space.',
  luck:
    'When you roll a 1 on the d20 of a D20 Test, you can reroll the die, and you must use the new roll.',
  'naturally-stealthy':
    'You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you.',

  resourceful:
    'You gain Heroic Inspiration whenever you finish a Long Rest.',
  skillful:
    'You gain proficiency in one skill of your choice.',
  versatile:
    'You gain an Origin feat of your choice (see “Feats”). Skilled is recommended.',

  'adrenaline-rush':
    'You can take the Dash action as a Bonus Action. When you do so, you gain a number of Temporary Hit Points equal to your Proficiency Bonus. You can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Short or Long Rest.',
  'relentless-endurance':
    'When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. Once you use this trait, you can\'t do so again until you finish a Long Rest.',

  'fiendish-legacy':
    'You are the recipient of a legacy that grants you supernatural abilities. Choose a legacy from the Fiendish Legacies table and gain its level 1 benefit. When you reach character levels 3 and 5, you learn a higher-level spell as shown on the table. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have of the appropriate level. Intelligence, Wisdom, or Charisma is your spellcasting ability for these spells (choose the ability when you select the legacy).',
  'tiefling-abyssal':
    'You have Resistance to Poison damage. You also know the Poison Spray cantrip. At 3rd level, Ray of Sickness; at 5th, Hold Person.',
  'tiefling-chthonic':
    'You have Resistance to Necrotic damage. You also know the Chill Touch cantrip. At 3rd level, False Life; at 5th, Ray of Enfeeblement.',
  'tiefling-infernal':
    'You have Resistance to Fire damage. You also know the Fire Bolt cantrip. At 3rd level, Hellish Rebuke; at 5th, Darkness.',
  'otherworldly-presence':
    'You know the Thaumaturgy cantrip. When you cast it with this trait, the spell uses the same spellcasting ability you use for your Fiendish Legacy trait.',
}
