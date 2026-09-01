<script setup lang="ts">
import { computed } from 'vue'
import type { CharacterData } from '@/stores/character'
import { formatModifier, proficiencyBonus, spellSaveDC, spellAttackBonus } from '@/utils/calculations'
import { CARATTERISTICHE, modificatori } from '@/domain/scheda'
import { getSpells } from '@/data'
import { spellSlotGrid } from '@/domain/sheetDerived'

const props = defineProps<{ char: CharacterData }>()

const mods = computed(() => modificatori(props.char))
const ability = computed(() => CARATTERISTICHE.find(a => a === props.char.spellcastingAbility))
const prof = computed(() => proficiencyBonus(props.char.level))
const dc = computed(() => {
  const a = ability.value
  return a ? spellSaveDC(prof.value, mods.value[a]) : 0
})
const attack = computed(() => {
  const a = ability.value
  return a ? spellAttackBonus(prof.value, mods.value[a]) : 0
})
const grid = computed(() => spellSlotGrid(props.char))
const hasSlots = computed(() => grid.value.levels.length > 0 || grid.value.pactMax > 0)

function resolve(rif: string) {
  const tutti = getSpells(props.char.variant)
  const sp = tutti.find(x => x.id === rif) ?? tutti.find(x => x.name.toLowerCase() === rif.toLowerCase())
  return { rif, name: sp?.name ?? rif, sp }
}
const lists = computed(() => [
  { title: 'Cantrips', rows: props.char.cantrips.map(resolve) },
  { title: 'Known Spells', rows: [...new Set([...props.char.spellsKnown, ...props.char.spellsPrepared])].map(resolve) },
].filter(b => b.rows.length))

const visible = computed(() => lists.value.length > 0 || hasSlots.value)

function meta(sp: { school: string; castingTime: string; range: string; components: string; duration: string }) {
  return [sp.school, sp.castingTime, sp.range, sp.components, sp.duration].filter(Boolean).join(' · ')
}

const chipOn = 'px-2 py-1 rounded text-xs bg-stone-700 text-stone-200'
const chipOff = 'px-2 py-1 rounded text-xs bg-stone-900 text-stone-500'
</script>

<template>
  <section v-if="visible" class="bg-stone-800 border border-stone-700 rounded-xl p-6">
    <h3 class="text-xl font-bold text-amber-400 mb-3 font-gothic">
      <span aria-hidden="true">🔮</span> Spells
    </h3>
    <div v-if="ability" class="flex flex-wrap gap-4 text-sm mb-3">
      <span class="text-stone-300">Spell Save DC: <strong class="text-amber-400">{{ dc }}</strong></span>
      <span class="text-stone-300">Spell Attack Bonus: <strong class="text-amber-400">{{ formatModifier(attack) }}</strong></span>
    </div>
    <div v-if="hasSlots" class="mb-3 flex flex-wrap gap-2">
      <span
        v-for="slot in grid.levels" :key="'slot-' + slot.level"
        :class="slot.remaining > 0 ? chipOn : chipOff"
      >Lv.{{ slot.level }} {{ slot.remaining }}/{{ slot.max }}</span>
      <span
        v-if="grid.pactMax > 0"
        class="px-2 py-1 rounded text-xs bg-violet-700 text-white"
      >Pact Magic {{ grid.pactRemaining }}/{{ grid.pactMax }}</span>
    </div>
    <div v-for="block in lists" :key="block.title" class="mb-3 last:mb-0">
      <h4 class="text-sm text-stone-400 mb-1 font-gothic">{{ block.title }}</h4>
      <div class="flex flex-wrap gap-2">
        <details
          v-for="row in block.rows" :key="block.title + row.rif"
          class="bg-purple-900/30 text-purple-300 border border-purple-700/30 px-3 py-1 rounded-lg text-sm"
        >
          <summary class="cursor-pointer">{{ row.name }}</summary>
          <template v-if="row.sp">
            <p class="mt-1 text-stone-300">{{ row.sp.description }}</p>
            <p class="text-stone-400 text-xs">{{ meta(row.sp) }}</p>
          </template>
        </details>
      </div>
    </div>
  </section>
</template>
