<script setup lang="ts">
/**
 * Riposo breve, riposo lungo, dadi vita e slot spesi.
 *
 * Sta sulla scheda in costruzione (valori a mano) e sul riepilogo: è il
 * pezzo di tavolo che il generatore non aveva, PF attuali a parte.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCharacterStore } from '@/stores/character'
import { getClasses, getMulticlassSpellSlots, getRules, getSpellSlots } from '@/data'
import type { CasterType } from '@/data/dnd5e/classes'
import {
  hasPactMagic,
  hitDiceRemaining,
  totalHitDice,
} from '@/utils/rest'
import { resourcesFor } from '@/utils/classResources'
import { useGameTerms } from '@/composables/useGameTerms'

const { t } = useI18n()
const gt = useGameTerms()
const store = useCharacterStore()
const char = computed(() => store.character)
const rules = computed(() => getRules(char.value.variant))

const remaining = computed(() => hitDiceRemaining(char.value))
const total = computed(() => totalHitDice(char.value))
const rollRaw = ref('')
const notice = ref('')

function parsedRoll(): number | undefined {
  const n = Number.parseInt(rollRaw.value, 10)
  return Number.isInteger(n) ? n : undefined
}

function spend() {
  const result = store.spendHitDie(parsedRoll(), char.value.hitDie)
  notice.value = result
    ? t('rest.healed', { hp: result.healed })
    : t('rest.noHitDice')
}

function doShortRest() {
  store.shortRest()
  notice.value = t('rest.shortRestDone')
}

function doLongRest() {
  notice.value = store.longRest() ? t('rest.longRestDone') : t('rest.longRestBlocked')
}

const isMulticlass = computed(() => (char.value.classes ?? []).length >= 2)

function casterEntries() {
  const variant = char.value.variant
  const classes = getClasses(variant)
  const entries = isMulticlass.value
    ? char.value.classes
    : [{ classId: char.value.className, level: char.value.level, subclass: char.value.subclass, hitDie: char.value.hitDie }]
  return entries.map(entry => {
    const cls = classes.find(c => c.id === entry.classId)
    const casterType = (!cls?.spellcasting
      ? null
      : cls.spellcasting.casterType === 'third' && !entry.subclass
        ? null
        : cls.spellcasting.casterType) as CasterType | null
    return { classId: entry.classId, level: entry.level, casterType }
  })
}

const preparedSlots = computed((): Record<number, number> => {
  if (isMulticlass.value) {
    return getMulticlassSpellSlots(casterEntries(), char.value.variant).slots
  }
  if (char.value.className === 'warlock') return {}
  if (!char.value.spellcastingClass) return {}
  return getSpellSlots(char.value.spellcastingClass, char.value.level, char.value.variant)
})

const pactMax = computed(() => {
  if (!hasPactMagic(char.value)) return 0
  if (isMulticlass.value) {
    const pact = getMulticlassSpellSlots(casterEntries(), char.value.variant).pactSlots
    return Object.values(pact).reduce((n, v) => n + v, 0)
  }
  const slots = getSpellSlots('warlock', char.value.level, char.value.variant)
  return Object.values(slots).reduce((n, v) => n + v, 0)
})

const slotLevels = computed(() =>
  Object.keys(preparedSlots.value).map(Number).sort((a, b) => a - b),
)

function remainingAt(level: number): number {
  const max = preparedSlots.value[level] ?? 0
  const used = char.value.spellSlotsExpended?.[level] ?? 0
  return Math.max(0, max - used)
}

const pactRemaining = computed(() =>
  Math.max(0, pactMax.value - (char.value.pactSlotsExpended ?? 0)),
)

const hasSlots = computed(() => slotLevels.value.length > 0 || pactMax.value > 0)

const resources = computed(() => resourcesFor(char.value))

function useResource(key: string, name: string) {
  const result = store.expendResource(key)
  if (!result.ok) {
    notice.value = t('rest.noUses', { name })
    return
  }
  if (result.healed != null) {
    notice.value = t('rest.secondWindHealed', { hp: result.healed })
    return
  }
  if (result.recoveredLevels != null) {
    notice.value = t('rest.slotRecovery', { name, levels: result.recoveredLevels })
    return
  }
  notice.value = t('rest.usedResource', { name })
}
</script>

<template>
  <section
    class="mt-4 bg-stone-800 border border-stone-700 rounded-lg p-4"
    aria-labelledby="rest-heading"
  >
    <h3 id="rest-heading" class="font-gothic font-semibold text-stone-300">
      {{ t('rest.title') }}
    </h3>
    <p class="text-xs text-stone-500 mt-1 mb-3">{{ t('rest.hint') }}</p>

    <div class="flex flex-wrap items-end gap-3">
      <p class="text-sm text-stone-200">
        {{ t('rest.hitDice', { remaining, total, die: `d${char.hitDie}` }) }}
      </p>
      <div class="bsc-field gap-1 w-24">
        <label for="rest-hit-die-roll" class="text-xs font-semibold">{{ t('rest.roll') }}</label>
        <input
          id="rest-hit-die-roll"
          type="number"
          min="1"
          :max="char.hitDie"
          inputmode="numeric"
          :value="rollRaw"
          :aria-label="t('rest.rollHint', { die: char.hitDie })"
          class="bsc-input bg-stone-900 border-stone-700 rounded-lg text-stone-200 focus:border-amber-500 focus:outline-none"
          @input="rollRaw = ($event.target as HTMLInputElement).value"
        />
      </div>
      <button
        type="button"
        class="px-3 py-1.5 bg-stone-700 hover:bg-stone-600 text-stone-200 rounded cursor-pointer text-sm"
        :disabled="remaining <= 0"
        :aria-label="t('rest.spendHitDie')"
        @click="spend"
      >{{ t('rest.spendHitDie') }}</button>
    </div>

    <div class="flex flex-wrap gap-2 mt-3">
      <button
        type="button"
        class="px-3 py-1.5 bg-stone-700 hover:bg-stone-600 text-stone-200 rounded cursor-pointer text-sm"
        :aria-label="t('rest.shortRest')"
        @click="doShortRest"
      >{{ t('rest.shortRest') }} ({{ rules.shortRestDuration }})</button>
      <button
        type="button"
        class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-stone-900 font-medium rounded cursor-pointer text-sm"
        :aria-label="t('rest.longRest')"
        @click="doLongRest"
      >{{ t('rest.longRest') }} ({{ rules.longRestDuration }})</button>
    </div>

    <div v-if="hasSlots" class="mt-3 flex flex-wrap gap-2" role="group" :aria-label="t('spells.spellSlots')">
      <button
        v-for="level in slotLevels" :key="'slot-' + level" type="button"
        class="px-2 py-1 rounded text-xs cursor-pointer"
        :class="remainingAt(level) > 0 ? 'bg-stone-700 text-stone-200 hover:bg-stone-600' : 'bg-stone-900 text-stone-500'"
        :aria-label="t('rest.expendSlot', { level, remaining: remainingAt(level), max: preparedSlots[level] })"
        @click="store.expendSpellSlot(level, preparedSlots[level] ?? 0)"
      >{{ t('spells.levelShort') }}{{ level }} {{ remainingAt(level) }}/{{ preparedSlots[level] }}</button>
      <button
        v-if="pactMax > 0" type="button"
        class="px-2 py-1 rounded text-xs cursor-pointer bg-violet-700 text-white hover:bg-violet-600"
        :aria-label="t('rest.expendPact', { remaining: pactRemaining, max: pactMax })"
        @click="store.expendPactSlot(pactMax)"
      >{{ t('spells.pactMagic') }} {{ pactRemaining }}/{{ pactMax }}</button>
    </div>

    <div v-if="resources.length" class="mt-3 flex flex-wrap gap-2" role="group" :aria-label="t('rest.classResources')">
      <button
        v-for="res in resources" :key="res.key" type="button"
        class="px-2 py-1 rounded text-xs cursor-pointer"
        :class="res.remaining > 0 ? 'bg-stone-700 text-stone-200 hover:bg-stone-600' : 'bg-stone-900 text-stone-500'"
        :disabled="res.remaining <= 0"
        :aria-label="t('rest.expendResource', { name: gt.feature(res.name), remaining: res.remaining, max: res.max })"
        @click="useResource(res.key, gt.feature(res.name))"
      >{{ gt.feature(res.name) }} {{ res.remaining }}/{{ res.max }}</button>
    </div>

    <p v-if="notice" class="mt-2 text-xs text-amber-400" role="status" aria-live="polite">{{ notice }}</p>
  </section>
</template>
