import { strFromU8, unzipSync } from 'fflate'
import { effectFromJson, recipeFromJson } from './format'
import { isAddon, isNewEnchantment } from './shape'
import { emptyProject, type Addon, type Effect, type NewEnchantment, type Project, type RunecastData } from './types'

export type ImportInput = { name: string; data: Uint8Array | string }

const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** Expands zips; keeps .json entries with the path they had (folder decides what a file is). */
function jsonEntries(files: ImportInput[], warnings: string[]): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = []
  for (const f of files) {
    if (f.name.toLowerCase().endsWith('.zip')) {
      try {
        const bytes = typeof f.data === 'string' ? new TextEncoder().encode(f.data) : f.data
        for (const [path, content] of Object.entries(unzipSync(bytes))) {
          if (path.endsWith('.json')) out.push({ path, text: strFromU8(content) })
        }
      } catch {
        warnings.push(`${f.name}: not a readable zip, skipped`)
      }
    } else if (f.name.toLowerCase().endsWith('.json')) {
      out.push({ path: f.name, text: typeof f.data === 'string' ? f.data : strFromU8(f.data) })
    } else {
      warnings.push(`${f.name}: not a .json or .zip file, skipped`)
    }
  }
  return out
}

/** Turns Runecast files (loose or zipped) back into a project. Never throws on bad input. */
export function importFiles(files: ImportInput[], data: RunecastData): { project: Project; warnings: string[] } {
  const warnings: string[] = []
  const project: Project = { ...emptyProject, addons: [], newEnchantments: [], fortuneOres: [] }
  const runecastIds = new Set(data.enchantments.map(e => e.enchantment))
  const modIds: string[] = []

  for (const { path, text } of jsonEntries(files, warnings)) {
    const name = baseName(path)
    let json
    try {
      json = JSON.parse(text)
    } catch {
      warnings.push(`${name}: not valid JSON, skipped`)
      continue
    }
    const isOres = path.includes('fortune_ores/') || (!path.includes('enchant_recipes/') && Array.isArray(json?.blocks))
    if (isOres) {
      if (!Array.isArray(json?.blocks)) { warnings.push(`${name}: no "blocks" list, skipped`); continue }
      modIds.push(name.replace(/\.json$/, ''))
      for (const b of json.blocks) if (typeof b === 'string' && !project.fortuneOres.includes(b)) project.fortuneOres.push(b)
      continue
    }
    if (typeof json?.enchantment !== 'string') { warnings.push(`${name}: no "enchantment" id, skipped`); continue }
    const fileNotes: string[] = []
    let entry: Addon | NewEnchantment
    try {
      const recipes = Array.isArray(json.recipes) ? json.recipes.map(recipeFromJson) : []
      if (runecastIds.has(json.enchantment)) {
        if ('max_level' in json || 'display_name' in json || 'effects' in json) {
          fileNotes.push(`${name}: Runecast keeps its own max level, name and effects for ${json.enchantment}; those fields were ignored`)
        }
        entry = { enchantment: json.enchantment, recipes }
      } else {
        const effects = (Array.isArray(json.effects) ? json.effects : []).map(effectFromJson)
        if (effects.some((e: object) => 'custom' in e)) fileNotes.push(`${name}: custom (Java) effects can't be edited here and were dropped`)
        entry = {
          enchantment: json.enchantment,
          displayName: json.display_name ?? json.enchantment.slice(json.enchantment.indexOf(':') + 1),
          maxLevel: json.max_level ?? 1,
          effects: effects.filter((e: object): e is Effect => !('custom' in e)),
          recipes,
        }
      }
    } catch {
      entry = null as never
    }
    const ok = runecastIds.has(json.enchantment) ? isAddon(entry) : isNewEnchantment(entry)
    if (!ok) { warnings.push(`${name}: not in Runecast's format (or uses an unknown effect), skipped`); continue }
    warnings.push(...fileNotes)
    // File names are <modid>_<enchantment path>.json; the mod id itself may contain underscores.
    const suffix = `_${json.enchantment.slice(json.enchantment.indexOf(':') + 1)}.json`
    if (name.endsWith(suffix) && name.length > suffix.length) modIds.push(name.slice(0, -suffix.length))
    else if (name.includes('_')) modIds.push(name.slice(0, name.indexOf('_')))
    if (runecastIds.has(json.enchantment)) project.addons.push(entry as Addon)
    else project.newEnchantments.push(entry as NewEnchantment)
  }

  project.modId = modIds[0] ?? ''
  const others = [...new Set(modIds.filter(m => m !== project.modId))]
  if (others.length > 0) warnings.push(`Files use different mod ids; using "${project.modId}", also found: ${others.join(', ')}`)
  return { project, warnings }
}
