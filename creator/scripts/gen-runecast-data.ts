// Bakes Runecast's own enchantments and Fortune ores into the site, from the repo at build time.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { effectFromJson, recipeFromJson } from '../src/domain/format'
import type { RunecastData } from '../src/domain/types'

export function parseRunecastData(recipeJsons: string[], oreJsons: string[], gradleProperties: string): RunecastData {
  const version = /^mod_version=(.+)$/m.exec(gradleProperties)?.[1]?.trim()
  if (!version) throw new Error('mod_version missing from gradle.properties')
  const enchantments = recipeJsons.map(text => {
    const f = JSON.parse(text)
    return {
      enchantment: f.enchantment,
      displayName: f.display_name ?? f.enchantment,
      maxLevel: f.max_level ?? 1,
      effects: (f.effects ?? []).map(effectFromJson),
      recipes: (f.recipes ?? []).map(recipeFromJson),
    }
  })
  const fortuneOres = [...new Set(oreJsons.flatMap(text => JSON.parse(text).blocks as string[]))]
  return { version, enchantments, fortuneOres }
}

if (import.meta.main) {
  const repo = join(import.meta.dir, '../..')
  const data = join(repo, 'src/main/resources/data/runecast')
  const read = (dir: string) =>
    readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => readFileSync(join(dir, f), 'utf8'))
  const out = join(import.meta.dir, '../src/generated/runecast-data.json')
  const parsed = parseRunecastData(
    read(join(data, 'enchant_recipes')),
    read(join(data, 'fortune_ores')),
    readFileSync(join(repo, 'gradle.properties'), 'utf8'),
  )
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(parsed, null, 2) + '\n')
  console.log(`runecast-data: v${parsed.version}, ${parsed.enchantments.length} enchantments`)
}
