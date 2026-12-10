import { strToU8, zipSync } from 'fflate'
import { effectToJson, recipeToJson } from './format'
import type { Project } from './types'

export type OutputFile = { path: string; content: string }

const RECIPE_DIR = 'data/runecast/enchant_recipes'
const ORE_DIR = 'data/runecast/fortune_ores'

const README = `Runecast add-on files, made with the Runecast Creator.

Unzip this into your mod's src/main/resources/ folder, so the files end up at
src/main/resources/data/runecast/... and are packed into your mod's jar.
Runecast reads them from every installed mod; without Runecast they are ignored.
`

export function fileNameFor(modId: string, enchantmentId: string): string {
  return `${RECIPE_DIR}/${modId}_${enchantmentId.slice(enchantmentId.indexOf(':') + 1)}.json`
}

const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

/** Runecast files for the project; empty when there is nothing to write. */
export function toFiles(project: Project): OutputFile[] {
  const files: OutputFile[] = []
  for (const a of project.addons) {
    files.push({
      path: fileNameFor(project.modId, a.enchantment),
      content: json({ enchantment: a.enchantment, recipes: a.recipes.map(recipeToJson) }),
    })
  }
  for (const n of project.newEnchantments) {
    files.push({
      path: fileNameFor(project.modId, n.enchantment),
      content: json({
        display_name: n.displayName,
        enchantment: n.enchantment,
        max_level: n.maxLevel,
        effects: n.effects.map(effectToJson),
        recipes: n.recipes.map(recipeToJson),
      }),
    })
  }
  if (project.fortuneOres.length > 0) {
    files.push({ path: `${ORE_DIR}/${project.modId}.json`, content: json({ blocks: project.fortuneOres }) })
  }
  if (files.length > 0) files.push({ path: 'README.txt', content: README })
  return files
}

export function buildZip(files: OutputFile[]): Uint8Array {
  return zipSync(Object.fromEntries(files.map(f => [f.path, strToU8(f.content)])))
}
