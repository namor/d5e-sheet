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
import { getRules } from '@/data'
import { hitDiceRemaining, totalHitDice } from '@/utils/rest'
import { resourcesFor } from '@/utils/classResources'
import { spellSlotGrid } from '@/domain/sheetDerived'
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

const grid = computed(() => spellSlotGrid(char.value))
const hasSlots = computed(() => grid.value.levels.length > 0 || grid.value.pactMax > 0)

const resources = computed(() => resourcesFor(char.value))

function useResource(key: string, name: string) {
  const result = store.expendResource(key)
  if (!result.ok) {
    notice.value = t('rest.noUses', { name })
    return
  }
  if (result.healed != null) {
    notice.value = t('rest.healed', { hp: result.healed })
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
        v-for="slot in grid.levels" :key="'slot-' + slot.level" type="button"
        class="px-2 py-1 rounded text-xs cursor-pointer"
        :class="slot.remaining > 0 ? 'bg-stone-700 text-stone-200 hover:bg-stone-600' : 'bg-stone-900 text-stone-500'"
        :aria-label="t('rest.expendSlot', { level: slot.level, remaining: slot.remaining, max: slot.max })"
        @click="store.expendSpellSlot(slot.level, slot.max)"
      >{{ t('spells.levelShort') }}{{ slot.level }} {{ slot.remaining }}/{{ slot.max }}</button>
      <button
        v-if="grid.pactMax > 0" type="button"
        class="px-2 py-1 rounded text-xs cursor-pointer bg-violet-700 text-white hover:bg-violet-600"
        :aria-label="t('rest.expendPact', { remaining: grid.pactRemaining, max: grid.pactMax })"
        @click="store.expendPactSlot(grid.pactMax)"
      >{{ t('spells.pactMagic') }} {{ grid.pactRemaining }}/{{ grid.pactMax }}</button>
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
