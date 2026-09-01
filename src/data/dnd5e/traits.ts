/**
 * What each 2014 racial trait does. English from SRD 5.1 (PHB sections on
 * dnd5e.wikidot.com). Italian is not invented here: the companion SRD pack
 * has no trait bodies, so the UI labels these `soloInglese`.
 *
 * Keyed by the ids in `races.ts`. Lives in the dnd5e chunk (WSG 3.8).
 */
export const dnd5eTraitDescriptions: Readonly<Record<string, string>> = {
  darkvision:
    'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You can\'t discern color in darkness, only shades of gray.',
  'dwarven-resilience':
    'You have advantage on saving throws against poison, and you have resistance against poison damage.',
  'dwarven-combat-training':
    'You have proficiency with the battleaxe, handaxe, light hammer, and warhammer.',
  'tool-proficiency':
    'You gain proficiency with the artisan\'s tools of your choice: smith\'s tools, brewer\'s supplies, or mason\'s tools.',
  stonecunning:
    'Whenever you make an Intelligence (History) check related to the origin of stonework, you are considered proficient in the History skill and add double your proficiency bonus to the check, instead of your normal proficiency bonus.',
  'dwarven-toughness':
    'Your hit point maximum increases by 1, and it increases by 1 every time you gain a level.',
  'dwarven-armor-training':
    'You have proficiency with light and medium armor.',
  'keen-senses':
    'You have proficiency in the Perception skill.',
  'fey-ancestry':
    'You have advantage on saving throws against being charmed, and magic can\'t put you to sleep.',
  trance:
    'Elves don\'t need to sleep. Instead they meditate deeply, remaining semiconscious, for 4 hours a day. After resting in this way, you gain the same benefit a human does from 8 hours of sleep.',
  'elf-weapon-training':
    'You have proficiency with the longsword, shortsword, shortbow, and longbow.',
  cantrip:
    'You know one cantrip of your choice from the wizard spell list. Intelligence is your spellcasting ability for it.',
  'extra-language':
    'You can speak, read, and write one extra language of your choice.',
  'fleet-of-foot':
    'Your base walking speed increases to 35 feet.',
  'mask-of-the-wild':
    'You can attempt to hide even when you are only lightly obscured by foliage, heavy rain, falling snow, mist, or other natural phenomena.',
  'superior-darkvision':
    'Your darkvision has a range of 120 feet, instead of 60.',
  'sunlight-sensitivity':
    'You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight.',
  'drow-magic':
    'You know the dancing lights cantrip. When you reach 3rd level, you can cast faerie fire once with this trait and regain the ability to do so when you finish a long rest. When you reach 5th level, you can cast darkness once with this trait and regain the ability to do so when you finish a long rest. Charisma is your spellcasting ability for these spells.',
  'drow-weapon-training':
    'You have proficiency with rapiers, shortswords, and hand crossbows.',
  'gnome-cunning':
    'You have advantage on all Intelligence, Wisdom, and Charisma saving throws against magic.',
  'artificers-lore':
    'Whenever you make an Intelligence (History) check related to magic items, alchemical objects, or technological devices, you can add twice your proficiency bonus, instead of any proficiency bonus you normally apply.',
  tinker:
    'You have proficiency with artisan\'s tools (tinker\'s tools). Using those tools, you can spend 1 hour and 10 gp worth of materials to construct a Tiny clockwork device (AC 5, 1 hp). The device ceases to function after 24 hours (unless you spend 1 hour repairing it to keep the device functioning), or when you use your action to dismantle it; at that time, you can reclaim the materials used to create it. You can have up to three such devices active at a time. When you create a device, choose one of the following options: Clockwork Toy (a Tiny animal, monster, or person that moves 5 feet in a random direction on each of your turns and makes appropriate noises); Fire Starter (produces a miniature flame, action to use); Music Box (plays a single song until the song ends or the box is closed).',
  'natural-illusionist':
    'You know the minor illusion cantrip. Intelligence is your spellcasting ability for it.',
  'speak-with-small-beasts':
    'Through sounds and gestures, you can communicate simple ideas with Small or smaller beasts.',
  'skill-versatility':
    'You gain proficiency in two skills of your choice.',
  menacing:
    'You gain proficiency in the Intimidation skill.',
  'relentless-endurance':
    'When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can\'t use this trait again until you finish a long rest.',
  'savage-attacks':
    'When you score a critical hit with a melee weapon attack, you can roll one of the weapon\'s damage dice one additional time and add it to the extra damage of the critical hit.',
  lucky:
    'When you roll a 1 on the d20 for an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll.',
  brave:
    'You have advantage on saving throws against being frightened.',
  'halfling-nimbleness':
    'You can move through the space of any creature that is of a size larger than yours.',
  'naturally-stealthy':
    'You can attempt to hide even when you are obscured only by a creature that is at least one size larger than you.',
  'stout-resilience':
    'You have advantage on saving throws against poison, and you have resistance against poison damage.',
  'draconic-ancestry':
    'You have draconic ancestry. Choose one type of dragon: black (acid, 5 by 30 ft. line, Dex), blue (lightning, 5 by 30 ft. line, Dex), brass (fire, 5 by 30 ft. line, Dex), bronze (lightning, 5 by 30 ft. line, Dex), copper (acid, 5 by 30 ft. line, Dex), gold (fire, 15 ft. cone, Dex), green (poison, 15 ft. cone, Con), red (fire, 15 ft. cone, Dex), silver (cold, 15 ft. cone, Con), or white (cold, 15 ft. cone, Con). Your breath weapon and damage resistance use that dragon\'s damage type, shape, and save.',
  'breath-weapon':
    'You can use your action to exhale destructive energy. The size, shape, and damage type come from your draconic ancestry. Each creature in the area must make a saving throw (DC 8 + your Constitution modifier + your proficiency bonus). A creature takes 2d6 damage on a failed save, and half as much on a successful one. The damage increases to 3d6 at 6th level, 4d6 at 11th, and 5d6 at 16th. After you use your breath weapon, you can\'t use it again until you complete a short or long rest.',
  'damage-resistance':
    'You have resistance to the damage type associated with your draconic ancestry.',
  'hellish-resistance':
    'You have resistance to fire damage.',
  'infernal-legacy':
    'You know the thaumaturgy cantrip. When you reach 3rd level, you can cast hellish rebuke as a 2nd-level spell once with this trait and regain the ability to do so when you finish a long rest. When you reach 5th level, you can cast darkness once with this trait and regain the ability to do so when you finish a long rest. Charisma is your spellcasting ability for these spells.',
}
