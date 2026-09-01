<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CharacterData } from '@/stores/character'
import { formatModifier, feetToMeters, proficiencyBonus, computeArmorClass } from '@/utils/calculations'
import { hitDiceRemaining, totalHitDice } from '@/utils/rest'
import { CARATTERISTICHE, punteggioTotale, modificatori, tiroSalvezza, bonusAbilita } from '@/domain/scheda'
import { SKILLS } from '@/data/dnd5e/skills'
import { getApocalisseRules, getWhacksLevels, getClasses } from '@/data'
import { getBrancaloniaFeatById } from '@/data/brancalonia/feats'
import { getDnd2024Feat } from '@/data/dnd2024/feats'
import { getDnd2024FeatDescription } from '@/data/dnd2024/feats-it'
import { translateGameTerm, type GameTermCategory } from '@/i18n/gameTerms'
import {
  getMoveSlots, getKnownMoveCount, getBrawlClassFeature, getBrawlAce,
} from '@/data/brancalonia/brawl'
import { darkvisionRange, passives, damageResistances, stealthDisadvantage } from '@/domain/sheetDerived'
import ConditionText from '@/components/shared/ConditionText.vue'
import SheetFeatures from '@/components/shared/SheetFeatures.vue'
import SheetSpells from '@/components/shared/SheetSpells.vue'
import RestControls from '@/components/shared/RestControls.vue'

/**
 * La scheda del personaggio, una sola per tutta l'applicazione.
 *
 * Prima ne esistevano due: il riepilogo della procedura guidata e la pagina di
 * un personaggio pronto. Non erano la stessa cosa scritta due volte — erano
 * due METÀ, e ciascuna nascondeva quel che l'altra mostrava. Al riepilogo
 * mancavano tratti, ideali, legami, difetti e l'aspetto fisico; alla pagina dei
 * personaggi pronti mancavano la competenza raddoppiata, il multiclasse e —
 * per tutti e 41 i personaggi di Brancalonia e Apocalisse — i dati
 * d'ambientazione: mosse da rissa, Batoste, Marchio, Virtù, Peccato, Umanità.
 *
 * Il layout prende il meglio delle due, come si erano rivelate all'uso:
 * - i blocchi NUMERICI (combattimento, caratteristiche, tiri salvezza,
 *   abilità) tengono la griglia compatta del riepilogo, che li rende
 *   confrontabili a colpo d'occhio — e i tiri salvezza portano il bonus
 *   calcolato, non il solo nome della competenza come faceva l'altra;
 * - i blocchi a ELENCO (privilegi, incantesimi, equipaggiamento) tengono le
 *   pastiglie e le due colonne della pagina dei personaggi pronti, che si
 *   scorrono meglio di una fila di nomi separati da virgole.
 *
 * Il componente non conosce lo store: riceve un personaggio e basta. È la
 * condizione perché possa servire anche una scheda che nello store non passa
 * mai, ed è il motivo per cui i conti sono migrati in `@/domain/scheda`.
 * Le azioni le mette chi lo ospita, attraverso lo slot `azioni`.
 * `interactive` monta RestControls, che invece legge lo store (riposo / usi).
 *
 * Chrome and game terms are English regardless of UI locale (sheet_en_display).
 * Personality/appearance field VALUES still go through `traduci` (blog Italian).
 */
const props = withDefaults(defineProps<{
  char: CharacterData
  /** Titolo della scheda. Se assente non si stampa nessuna intestazione. */
  titolo?: string
  /**
   * Innesto per chi ha una versione tradotta di un campo di testo.
   * Serve ai personaggi pronti: i loro tratti, ideali e connotati sono nei
   * dati in inglese ma hanno la traduzione italiana nei file di lingua, e
   * senza questo aggancio la pagina tornerebbe in inglese per 64 schede.
   * Chi non ne ha bisogno non passa nulla e vede il dato com'è.
   */
  traduci?: (campo: string, valore: string) => string
  /** Rest controls and spend buttons. RestControls calls useCharacterStore() in setup. */
  interactive?: boolean
}>(), {
  titolo: undefined,
  traduci: undefined,
  interactive: false,
})

/** Il valore da mostrare per un campo di testo, tradotto se l'ospite sa farlo. */
function testo(campo: keyof CharacterData): string {
  const grezzo = String(props.char[campo] ?? '')
  return props.traduci ? props.traduci(campo, grezzo) : grezzo
}

const { t: tI18n } = useI18n()
function t(key: string, _locale?: string): string {
  return tI18n(key, {}, { locale: 'en' })
}

function term(name: string, category: GameTermCategory, variant?: string): string {
  return translateGameTerm(name, 'en', category, variant)
}

/** Catalog English name; strips a trailing " (Italiano)" from Brancalonia/Apocalisse. */
function catalogName(id: string, kind: 'class' | 'subclass'): string {
  const classes = getClasses(props.char.variant)
  const raw = kind === 'class'
    ? classes.find(c => c.id === id)?.name
    : classes.find(c => c.id === props.char.className)?.subclasses.find(s => s.id === id)?.name
  return (raw ?? id).replace(/ \([^)]+\)$/, '')
}

const mods = computed(() => modificatori(props.char))
const prof = computed(() => proficiencyBonus(props.char.level))
const dvFt = computed(() => darkvisionRange(props.char))
const passivePerception = computed(() => passives(props.char).perception)
const stealthDisadv = computed(() => stealthDisadvantage(props.char))
const resistances = computed(() => damageResistances(props.char))

const tiriSalvezza = computed(() => CARATTERISTICHE.map(a => ({
  ability: a,
  value: tiroSalvezza(props.char, a),
  proficient: props.char.savingThrowProficiencies.includes(a),
})))

const abilita = computed(() => SKILLS.map(s => ({
  id: s.id,
  name: s.name,
  bonus: bonusAbilita(props.char, s.id, s.ability),
  proficient: props.char.skillProficiencies.includes(s.id),
  expert: props.char.skillExpertise.includes(s.id),
})))

/**
 * Un personaggio multiclasse va scritto per esteso — "Guerriero 3 / Ladro 2" —
 * e i suoi dadi vita sono più d'uno. Il riepilogo lo faceva, la pagina dei
 * personaggi pronti no: nella scheda unica lo vedono entrambi.
 */
const classiMultiple = computed(() => props.char.classes ?? [])
const classeELivello = computed(() => classiMultiple.value.length >= 2
  ? classiMultiple.value.map(c => `${catalogName(c.classId, 'class')} ${c.level}`).join(' / ')
  : `${catalogName(props.char.className, 'class')} ${props.char.level}`)
const dadiVita = computed(() => classiMultiple.value.length >= 2
  ? classiMultiple.value.map(c => `${c.level}d${c.hitDie}`).join(' + ')
  : `${props.char.level}d${props.char.hitDie}`)
const dadiVitaRimanenti = computed(() =>
  `${hitDiceRemaining(props.char)}/${totalHitDice(props.char)} · ${dadiVita.value}`,
)

// Le sezioni d'ambientazione: rissa e Batoste di Brancalonia, Marchio,
// Virtù e Peccato di Apocalisse. Stavano nel solo riepilogo, e i 41
// personaggi pronti di quelle due ambientazioni non le mostravano affatto —
// cioè nascondevano proprio ciò che distingue il loro gioco.
const isBrancalonia = computed(() => props.char.variant === 'brancalonia')
const isApocalisse = computed(() => props.char.variant === 'apocalisse')

const apoRules = computed(() => getApocalisseRules(props.char.variant))
const brawlKit = computed(() => {
  if (props.char.variant !== 'brancalonia' || !props.char.className) return null
  const cls = props.char.className
  const lv = props.char.level
  return {
    slots: getMoveSlots(lv),
    moves: getKnownMoveCount(lv),
    feature: getBrawlClassFeature(cls),
    ace: lv >= 6 ? getBrawlAce(cls) : undefined,
  }
})

const displayFeat = computed(() => {
  if (!props.char.feat) return null
  if (props.char.variant === 'dnd2024') {
    const f = getDnd2024Feat(props.char.feat)
    return f ? {
      name: term(f.name, 'feature'),
      benefits: [getDnd2024FeatDescription(f.id, 'en', f.description)],
    } : null
  }
  if (props.char.variant !== 'brancalonia') return null
  const f = getBrancaloniaFeatById(props.char.feat)
  if (!f) return null
  return { name: f.name, benefits: f.benefits }
})

const displayMark = computed(() =>
  apoRules.value?.marks.find(m => m.id === props.char.mark)?.name ?? '--',
)
const displaySpirit = computed(() => {
  if (!props.char.markSpirit || !props.char.mark) return ''
  const mark = apoRules.value?.marks.find(m => m.id === props.char.mark)
  return mark?.spirits.find(s => s.id === props.char.markSpirit)?.name ?? ''
})
const displayVirtue = computed(() =>
  apoRules.value?.virtues.find(x => x.id === props.char.virtue)?.name ?? '--',
)
const displaySin = computed(() =>
  apoRules.value?.sins.find(x => x.id === props.char.sin)?.name ?? '--',
)

const whacksDisplay = computed(() => {
  const wl = getWhacksLevels().find(w => w.level === props.char.whacksLevel)
  return wl ? `${wl.level} - ${wl.name}` : String(props.char.whacksLevel)
})

const haAspetto = computed(() => Boolean(
  props.char.age || props.char.height || props.char.weight
  || props.char.eyes || props.char.hair || props.char.skin,
))
const haPersonalita = computed(() => Boolean(
  props.char.personalityTraits || props.char.ideals || props.char.bonds || props.char.flaws,
))
</script>

<template>
  <div class="space-y-4">
    <h2 v-if="titolo" class="text-2xl font-bold text-amber-500 font-gothic">{{ titolo }}</h2>

    <!-- Intestazione: chi è il personaggio -->
    <section class="bg-stone-800 border border-stone-700 rounded-xl p-6">
      <div class="flex flex-wrap gap-6">
        <div>
          <p class="text-xs text-stone-400 uppercase">{{ t('review.charName', 'en') }}</p>
          <p class="text-xl font-bold text-amber-400 font-gothic">{{ char.name || '--' }}</p>
        </div>
        <div>
          <p class="text-xs text-stone-400 uppercase">{{ t('review.classLevel', 'en') }}</p>
          <p class="text-stone-200">{{ classeELivello }}</p>
          <p v-if="char.subclass && classiMultiple.length < 2" class="text-xs text-stone-400">{{ catalogName(char.subclass, 'subclass') }}</p>
        </div>
        <div>
          <p class="text-xs text-stone-400 uppercase">{{ t('review.charRace', 'en') }}</p>
          <p class="text-stone-200">
            {{ term(char.race, 'race') }}
            <span v-if="char.subrace" class="text-xs text-stone-400"> ({{ term(char.subrace, 'subrace') }})</span>
          </p>
        </div>
        <div>
          <p class="text-xs text-stone-400 uppercase">{{ t('review.charBackground', 'en') }}</p>
          <p class="text-stone-200">{{ term(char.background, 'background') }}</p>
        </div>
        <div v-if="char.alignment">
          <p class="text-xs text-stone-400 uppercase">{{ t('details.alignment', 'en') }}</p>
          <p class="text-stone-200">{{ t(`alignments.${char.alignment}`, 'en') }}</p>
        </div>
      </div>
    </section>

    <!-- NUMERI: la griglia compatta del riepilogo -->
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
      <div class="bsc-stat bg-stone-800 border-amber-700/30 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.ac', 'en') }}</p>
        <p class="bsc-stat__value text-2xl font-bold text-amber-400">{{ computeArmorClass(char) }}</p>
      </div>
      <div class="bsc-stat bg-stone-800 border-stone-700 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.initiative', 'en') }}</p>
        <p class="bsc-stat__value text-2xl font-bold text-stone-200">{{ formatModifier(mods.dex) }}</p>
      </div>
      <div class="bsc-stat bg-stone-800 border-stone-700 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.speed', 'en') }}</p>
        <p
          class="bsc-stat__value text-2xl font-bold text-stone-200"
          :aria-label="`${char.speed} ft, ${feetToMeters(char.speed)}m`"
        >{{ char.speed }} ft</p>
        <p class="text-xs text-stone-500">{{ feetToMeters(char.speed) }}m</p>
      </div>
      <div class="bsc-stat bg-stone-800 border-red-700/30 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.hp', 'en') }}</p>
        <p class="bsc-stat__value text-2xl font-bold text-red-400">{{ char.currentHp }}/{{ char.maxHp }}</p>
      </div>
      <div class="bsc-stat bg-stone-800 border-stone-700 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.hitDie', 'en') }}</p>
        <p class="bsc-stat__value text-lg font-bold text-stone-200">{{ dadiVitaRimanenti }}</p>
      </div>
      <div class="bsc-stat bg-stone-800 border-stone-700 rounded-lg">
        <p class="bsc-stat__label normal-case">{{ t('review.proficiencyBonus', 'en') }}</p>
        <p class="bsc-stat__value text-2xl font-bold text-stone-200">{{ formatModifier(prof) }}</p>
      </div>
    </div>

    <p class="text-xs text-stone-400 flex flex-wrap gap-x-4 gap-y-1">
      <span v-if="char.tempHp > 0">{{ t('manual.tempHp', 'en') }} {{ char.tempHp }}</span>
      <span v-if="dvFt > 0">Darkvision {{ dvFt }} ft</span>
      <span>{{ t('review.passivePerception', 'en') }} {{ passivePerception }}</span>
      <span v-if="stealthDisadv">Stealth: disadvantage</span>
      <span v-if="resistances.length">Resistances: {{ resistances.join(', ') }}</span>
    </p>

    <div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
      <div v-for="a in CARATTERISTICHE" :key="a" class="bsc-stat bg-stone-800 border-stone-700 rounded-lg">
        <p class="bsc-stat__label">{{ t(`abilities.${a}`, 'en') }}</p>
        <p class="bsc-stat__value text-xl font-bold text-stone-200">{{ punteggioTotale(char, a) }}</p>
        <p class="bsc-stat__mod text-sm text-amber-400">{{ formatModifier(mods[a]) }}</p>
      </div>
    </div>

    <!-- Tiri salvezza e abilità, col bonus calcolato -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <section class="bg-stone-800 border border-stone-700 rounded-xl p-4">
        <h3 class="font-gothic font-semibold text-stone-200 mb-2">{{ t('review.savingThrows', 'en') }}</h3>
        <div class="space-y-1 text-sm">
          <div v-for="st in tiriSalvezza" :key="st.ability" class="flex items-center gap-2">
            <span
              class="w-3 h-3 rounded-full" :class="st.proficient ? 'bg-amber-500' : 'bg-stone-600'"
              role="img" :aria-label="st.proficient ? t('review.proficient', 'en') : t('review.notProficient', 'en')"
            ></span>
            <span class="text-stone-300 uppercase w-8">{{ st.ability }}</span>
            <span class="text-stone-200 font-medium">{{ formatModifier(st.value) }}</span>
          </div>
        </div>
      </section>

      <section class="bg-stone-800 border border-stone-700 rounded-xl p-4">
        <h3 class="font-gothic font-semibold text-stone-200 mb-2">{{ t('review.skills', 'en') }}</h3>
        <div class="space-y-1 text-xs max-h-60 overflow-y-auto">
          <div v-for="s in abilita" :key="s.id" class="flex items-center gap-2">
            <!-- Il pallino pieno dice competente, il doppio cerchio raddoppiata:
                 la competenza raddoppiata non era visibile da nessuna parte. -->
            <span
              class="w-2.5 h-2.5 rounded-full"
              :class="s.expert ? 'bg-amber-400 ring-2 ring-amber-400/40' : s.proficient ? 'bg-amber-500' : 'bg-stone-600'"
              role="img"
              :aria-label="s.expert ? t('review.expertise', 'en') : s.proficient ? t('review.proficient', 'en') : t('review.notProficient', 'en')"
            ></span>
            <span class="text-stone-300 flex-1">{{ term(s.name, 'skill') }}</span>
            <span class="text-stone-200 font-medium">{{ formatModifier(s.bonus) }}</span>
          </div>
        </div>
      </section>
    </div>

    <!-- ELENCHI: le pastiglie della pagina dei personaggi pronti -->
    <section v-if="char.weapons.length || char.armor" class="bg-stone-800 border border-stone-700 rounded-xl p-6">
      <h3 class="text-xl font-bold text-amber-400 mb-3 font-gothic">
        <span aria-hidden="true">⚔️</span> {{ t('review.attacks', 'en') }}
      </h3>
      <p v-if="char.armor || char.shield" class="text-sm text-stone-300 mb-3">
        {{ t('review.armorLabel', 'en') }}:
        <strong class="text-stone-200">{{ char.armor ? term(char.armor, 'armor') : t('review.noArmor', 'en') }}</strong>
        <span v-if="char.shield"> + {{ t('review.shieldBonus', 'en') }}</span>
      </p>
      <ul v-if="char.weapons.length" class="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
        <li v-for="(w, i) in char.weapons" :key="i" class="flex items-center gap-2 text-stone-300">
          <span class="text-stone-500" aria-hidden="true">&bull;</span>
          <span class="flex-1">{{ term(w.name, 'weapon') }}</span>
          <span class="text-amber-400 font-medium">{{ formatModifier(w.attackBonus) }}</span>
          <span class="text-stone-400">{{ w.damage }}</span>
        </li>
      </ul>
    </section>

    <section v-if="char.equipment.length" class="bg-stone-800 border border-stone-700 rounded-xl p-6">
      <h3 class="text-xl font-bold text-amber-400 mb-3 font-gothic">
        <span aria-hidden="true">🎒</span> {{ t('equipment.title', 'en') }}
      </h3>
      <ul class="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm text-stone-300">
        <li v-for="(item, i) in char.equipment" :key="i" class="flex items-center gap-2">
          <span class="text-stone-500" aria-hidden="true">&bull;</span> {{ term(item, 'equipment') }}
        </li>
      </ul>
    </section>

    <SheetFeatures :char="char" />
    <SheetSpells :char="char" />

    <!-- Le sezioni d'ambientazione e di gioco di ruolo: qui sotto lo slot per
         chi ospita la scheda, che aggiunge quel che gli serve. -->
    <!-- Brancalonia: Brawling Info -->
    <div v-if="isBrancalonia" class="bg-stone-800 border border-amber-700/30 rounded-lg p-4 mb-4">
      <h3 class="font-gothic font-semibold text-amber-400 mb-2">{{ t('details.brawling', 'en') }}</h3>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <div>
          <span class="text-stone-500">{{ t('details.size', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ term(char.size || 'Medium', 'size') }}</span>
        </div>
        <div>
          <span class="text-stone-500">{{ t('details.whacksLevel', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ whacksDisplay }}</span>
        </div>
      </div>
      <div v-if="char.brawlingMoves.length" class="mt-2">
        <span class="text-stone-500 text-sm">{{ t('details.brawlingMoves', 'en') }}:</span>
        <span class="text-stone-300 text-sm ml-1">{{ char.brawlingMoves.join(', ') }}</span>
      </div>
      <div v-if="char.misdeeds" class="mt-2">
        <span class="text-stone-500 text-sm">{{ t('details.misdeeds', 'en') }}:</span>
        <span class="text-stone-300 text-sm ml-1">{{ char.misdeeds }}</span>
      </div>
    </div>

    <!-- Brancalonia: corredo da rissa -->
    <div v-if="brawlKit" class="bg-stone-800 border border-red-700/30 rounded-lg p-4 mb-4">
      <h3 class="font-gothic font-semibold text-red-400 mb-2">{{ t('review.brawl', 'en') }}</h3>
      <div class="grid grid-cols-2 gap-3 text-sm mb-2">
        <div>
          <span class="text-stone-500">{{ t('review.moveSlots', 'en') }}:</span>
          <span class="text-amber-400 font-bold ml-1">{{ brawlKit.slots }}</span>
        </div>
        <div>
          <span class="text-stone-500">{{ t('review.knownMoves', 'en') }}:</span>
          <span class="text-amber-400 font-bold ml-1">{{ brawlKit.moves }}</span>
        </div>
      </div>
      <p v-if="brawlKit.feature" class="text-sm">
        <span class="text-stone-200">{{ brawlKit.feature.name }}</span>
        <span class="block text-stone-400">{{ brawlKit.feature.description }}</span>
      </p>
      <p v-if="brawlKit.ace" class="text-sm mt-2">
        <span class="text-stone-200">{{ t('review.ace', 'en') }}: {{ brawlKit.ace.name }}</span>
        <span class="block text-stone-400">{{ brawlKit.ace.description }}</span>
      </p>
    </div>

    <!-- Brancalonia: talento razziale scelto -->
    <div v-if="displayFeat" class="bg-stone-800 border border-red-700/30 rounded-lg p-4 mb-4">
      <h3 class="font-gothic font-semibold text-red-400 mb-2">{{ t('race.chooseFeat', 'en') }}</h3>
      <p class="text-stone-200 text-sm">{{ displayFeat.name }}</p>
      <ul class="mt-1 ml-4 list-disc text-stone-400 text-sm space-y-0.5">
        <li v-for="(b, i) in displayFeat.benefits" :key="i">
          <ConditionText :text="b" :variant="char.variant" />
        </li>
      </ul>
    </div>

    <!-- Apocalisse: Mark, Virtue, Sin, Humanity -->
    <div v-if="isApocalisse" class="bg-stone-800 border border-red-700/30 rounded-lg p-4 mb-4">
      <h3 class="font-gothic font-semibold text-red-400 mb-2">{{ t('details.markSection', 'en') }}</h3>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <div>
          <span class="text-stone-500">{{ t('details.mark', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ displayMark }}</span>
        </div>
        <div v-if="displaySpirit">
          <span class="text-stone-500">{{ t('details.markSpirit', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ displaySpirit }}</span>
        </div>
        <div>
          <span class="text-stone-500">{{ t('details.virtue', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ displayVirtue }}</span>
        </div>
        <div>
          <span class="text-stone-500">{{ t('details.sin', 'en') }}:</span>
          <span class="text-stone-200 ml-1">{{ displaySin }}</span>
        </div>
        <div>
          <span class="text-stone-500">{{ t('details.humanity', 'en') }}:</span>
          <span class="text-amber-400 font-bold ml-1">{{ char.humanity }}</span>
        </div>
      </div>
    </div>

    <section v-if="haPersonalita" class="bg-stone-800 border border-stone-700 rounded-xl p-6">
      <h3 class="text-xl font-bold text-amber-400 mb-3 font-gothic">
        <span aria-hidden="true">🎭</span> {{ t('blog.personalityTitle', 'en') }}
      </h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div v-if="char.personalityTraits" class="bg-stone-900/50 rounded-lg p-3">
          <span class="text-stone-400 block mb-1">{{ t('background.personalityTraits', 'en') }}</span>
          <span class="text-stone-300">{{ testo('personalityTraits') }}</span>
        </div>
        <div v-if="char.ideals" class="bg-stone-900/50 rounded-lg p-3">
          <span class="text-stone-400 block mb-1">{{ t('background.ideals', 'en') }}</span>
          <span class="text-stone-300">{{ testo('ideals') }}</span>
        </div>
        <div v-if="char.bonds" class="bg-stone-900/50 rounded-lg p-3">
          <span class="text-stone-400 block mb-1">{{ t('background.bonds', 'en') }}</span>
          <span class="text-stone-300">{{ testo('bonds') }}</span>
        </div>
        <div v-if="char.flaws" class="bg-stone-900/50 rounded-lg p-3">
          <span class="text-stone-400 block mb-1">{{ t('background.flaws', 'en') }}</span>
          <span class="text-stone-300">{{ testo('flaws') }}</span>
        </div>
      </div>
    </section>

    <section v-if="haAspetto" class="bg-stone-800 border border-stone-700 rounded-xl p-6">
      <h3 class="text-xl font-bold text-amber-400 mb-3 font-gothic">
        <span aria-hidden="true">👤</span> {{ t('details.appearance', 'en') }}
      </h3>
      <dl class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <div v-if="char.age"><dt class="text-stone-400">{{ t('details.age', 'en') }}</dt><dd class="text-stone-300">{{ testo('age') }}</dd></div>
        <div v-if="char.height"><dt class="text-stone-400">{{ t('details.height', 'en') }}</dt><dd class="text-stone-300">{{ char.height }}</dd></div>
        <div v-if="char.weight"><dt class="text-stone-400">{{ t('details.weight', 'en') }}</dt><dd class="text-stone-300">{{ char.weight }}</dd></div>
        <div v-if="char.eyes"><dt class="text-stone-400">{{ t('details.eyes', 'en') }}</dt><dd class="text-stone-300">{{ testo('eyes') }}</dd></div>
        <div v-if="char.hair"><dt class="text-stone-400">{{ t('details.hair', 'en') }}</dt><dd class="text-stone-300">{{ testo('hair') }}</dd></div>
        <div v-if="char.skin"><dt class="text-stone-400">{{ t('details.skin', 'en') }}</dt><dd class="text-stone-300">{{ testo('skin') }}</dd></div>
      </dl>
    </section>

    <RestControls v-if="interactive" />

    <slot name="azioni" />
  </div>
</template>
