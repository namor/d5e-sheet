export interface CatalogItem {
  id: string
  name?: string
}

/**
 * Overlay one campaign catalog onto official records.
 * extras add or replace by id; overrides patch official rows; allow/deny
 * match id or name (case/punctuation-insensitive). Deny wins.
 *
 * ponytail: extras stay visible even when `allow` is set, so homebrew can
 * be added without repeating every extra id on the allow list.
 */
export interface CatalogOverlay<T extends CatalogItem = CatalogItem> {
  extras?: T[]
  overrides?: Record<string, Partial<T>>
  allow?: string[]
  deny?: string[]
}

export function catalogKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function itemKeys(item: CatalogItem): string[] {
  const keys = [catalogKey(item.id)]
  if (item.name) keys.push(catalogKey(item.name))
  return keys
}

function inList(item: CatalogItem, names: readonly string[]): boolean {
  const wanted = new Set(names.map(catalogKey))
  return itemKeys(item).some(k => wanted.has(k))
}

export function applyCatalog<T extends CatalogItem>(
  base: readonly T[],
  overlay?: CatalogOverlay<T>,
): T[] {
  if (!overlay) return [...base]

  const byId = new Map<string, T>()
  for (const item of base) byId.set(item.id, item)

  for (const [id, patch] of Object.entries(overlay.overrides ?? {})) {
    const current = byId.get(id)
    if (current) byId.set(id, { ...current, ...patch })
  }

  const extras = overlay.extras ?? []
  for (const extra of extras) {
    const current = byId.get(extra.id)
    byId.set(extra.id, current ? { ...current, ...extra } : extra)
  }

  let list = [...byId.values()]
  if (overlay.allow?.length) {
    const extraIds = new Set(extras.map(e => e.id))
    list = list.filter(item => extraIds.has(item.id) || inList(item, overlay.allow!))
  }
  if (overlay.deny?.length) {
    list = list.filter(item => !inList(item, overlay.deny!))
  }
  return list
}

/** Apply a per-parent overlay to a nested catalog (subraces, subclasses). */
export function applyNested<T extends CatalogItem, C extends CatalogItem>(
  parents: readonly T[],
  childKey: keyof T,
  overlays?: Record<string, CatalogOverlay<C>>,
): T[] {
  if (!overlays) return [...parents]
  return parents.map(parent => {
    const children = parent[childKey]
    if (!Array.isArray(children)) return parent
    const overlay = overlays[parent.id]
    if (!overlay) return parent
    return { ...parent, [childKey]: applyCatalog(children as C[], overlay) }
  })
}
