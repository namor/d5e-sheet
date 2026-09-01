<script setup lang="ts">
import { computed } from 'vue'
import type { CharacterData } from '@/stores/character'
import { getClasses, getTraitDescription } from '@/data'
import { translateGameTerm } from '@/i18n/gameTerms'
import { armorSlug } from '@/utils/calculations'
import { classEntries, resourcesFor, type GrantedResource } from '@/utils/classResources'

const props = defineProps<{ char: CharacterData }>()

function description(
  char: CharacterData,
  catalog: ReturnType<typeof getClasses>,
  feat: string,
  s: string,
): string {
  for (const entry of classEntries(char)) {
    const cls = catalog.find(c => c.id === entry.classId)
    if (!cls) continue
    const sub = cls.subclasses.find(sc => sc.id === entry.subclass)
    const hit = [...cls.features, ...(sub?.features ?? [])].find(f =>
      f.level <= entry.level
      && (f.id.toLowerCase() === s || f.name.toLowerCase() === feat.toLowerCase() || armorSlug(f.name) === s),
    )
    if (hit?.description) return hit.description
  }
  return getTraitDescription(char.variant, s, 'en')
}

function resourceFor(granted: GrantedResource[], feat: string, s: string) {
  return granted.find(r => r.id === s || r.name.toLowerCase() === feat.toLowerCase() || armorSlug(r.name) === s)
}

const rows = computed(() => {
  const char = props.char
  const catalog = getClasses(char.variant)
  const granted = resourcesFor(char)
  return char.featuresTraits.map(feat => {
    const s = armorSlug(feat)
    return {
      name: translateGameTerm(feat, 'en', 'feature'),
      description: description(char, catalog, feat, s),
      resource: resourceFor(granted, feat, s),
    }
  })
})
</script>

<template>
  <section
    v-if="char.featuresTraits.length"
    class="bg-stone-800 border border-stone-700 rounded-xl p-6"
    aria-labelledby="sheet-features-heading"
  >
    <h3 id="sheet-features-heading" class="text-xl font-bold text-amber-400 mb-3 font-gothic">Features</h3>
    <details v-for="(row, i) in rows" :key="i" class="border-b border-stone-700 last:border-0 py-2">
      <summary class="cursor-pointer text-sm text-amber-300">
        {{ row.name }}
        <span
          v-if="row.resource"
          class="text-xs text-amber-400 bg-stone-900 border border-stone-600 rounded px-1.5 py-0.5"
        >{{ row.resource.remaining }}/{{ row.resource.max }}</span>
      </summary>
      <p v-if="row.description" class="text-sm text-stone-400 mt-2">{{ row.description }}</p>
    </details>
  </section>
</template>
