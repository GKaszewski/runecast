import { SHAPES } from './formulas'
import { fileNameFor } from './serialize'
import type { Effect, Issue, Project, Recipe, RunecastData, VanillaIds } from './types'

const ID = /^[a-z0-9_]+:[a-z0-9_/.]+$/
const MOD_ID = /^[a-z0-9_]+$/
/** Runecast reads one folder level, so the id's path becomes a plain file name. */
const NEW_ID = /^[a-z0-9_]+:[a-z0-9_]+$/
export const MAX_NEW_LEVEL = 10

export const normalizeId = (raw: string) => raw.trim()

const isInt = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n)
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

type Group = { prefix: string; enchantment: string; maxLevel: number; recipes: Recipe[] }

export function validate(project: Project, data: RunecastData, vanilla: VanillaIds): Issue[] {
  const issues: Issue[] = []
  const err = (path: string, message: string) => issues.push({ severity: 'error', path, message })
  const warn = (path: string, message: string) => issues.push({ severity: 'warning', path, message })
  const runecast = new Map(data.enchantments.map(e => [e.enchantment, e]))
  const vanillaItems = new Set(vanilla.items)
  const vanillaBlocks = new Set(vanilla.blocks)
  const isUnknownVanilla = (id: string, known: Set<string>) => id.startsWith('minecraft:') && !known.has(id)

  if (!MOD_ID.test(project.modId)) {
    err('modId', 'Enter your mod id: lowercase letters, digits and _ only (e.g. modernstructures).')
  }

  // Where each item is a target / an ingredient, across Runecast and this project (ADR 0001).
  const targetOf = new Map<string, string>()
  const ingredientOf = new Map<string, string>()
  const note = (map: Map<string, string>, id: string, where: string) => { if (!map.has(id)) map.set(id, where) }
  for (const e of data.enchantments) {
    for (const r of e.recipes) {
      r.targets.forEach(t => note(targetOf, t, `Runecast's ${e.displayName}`))
      r.ingredients.forEach(i => note(ingredientOf, i.item, `Runecast's ${e.displayName}`))
    }
  }

  const groups: Group[] = []
  const files = new Map<string, string>()
  const claimFile = (path: string, enchantment: string) => {
    const file = fileNameFor(project.modId, enchantment)
    const other = files.get(file)
    if (other !== undefined) err(path, `Would be saved to the same file as ${other}. Use a different name.`)
    else files.set(file, enchantment)
  }

  project.addons.forEach((a, i) => {
    const prefix = `addons.${i}`
    const base = runecast.get(a.enchantment)
    if (!base) err(`${prefix}.enchantment`, `Runecast has no enchantment ${a.enchantment}.`)
    else if (project.addons.findIndex(o => o.enchantment === a.enchantment) < i) {
      err(`${prefix}.enchantment`, `${base.displayName} is already in the list; add the recipes there.`)
    } else claimFile(`${prefix}.enchantment`, a.enchantment)
    groups.push({ prefix, enchantment: a.enchantment, maxLevel: base?.maxLevel ?? NaN, recipes: a.recipes })
  })

  project.newEnchantments.forEach((n, i) => {
    const prefix = `newEnchantments.${i}`
    if (!NEW_ID.test(n.enchantment)) err(`${prefix}.enchantment`, 'Id must look like yourmod:name (lowercase letters, digits and _ only).')
    else if (runecast.has(n.enchantment)) err(`${prefix}.enchantment`, `${n.enchantment} is Runecast's own; add recipes to it as an add-on instead.`)
    else if (project.newEnchantments.findIndex(o => o.enchantment === n.enchantment) < i) err(`${prefix}.enchantment`, 'Another new enchantment already uses this id.')
    else claimFile(`${prefix}.enchantment`, n.enchantment)
    const maxOk = isInt(n.maxLevel) && n.maxLevel >= 1 && n.maxLevel <= MAX_NEW_LEVEL
    if (!maxOk) err(`${prefix}.maxLevel`, `Max level must be a whole number from 1 to ${MAX_NEW_LEVEL}.`)
    if (n.effects.length === 0) warn(`${prefix}.effects`, 'No effects: the enchantment can be applied but does nothing.')
    n.effects.forEach((e: Effect, k) => {
      for (const param of SHAPES[e.shape].params) {
        if (!isNum(e[param])) err(`${prefix}.effects.${k}.${param}`, 'Enter a number.')
      }
    })
    groups.push({ prefix, enchantment: n.enchantment, maxLevel: maxOk ? n.maxLevel : NaN, recipes: n.recipes })
  })

  for (const g of groups) {
    g.recipes.forEach((r, j) => {
      r.targets.forEach(t => note(targetOf, t, `your ${g.enchantment} recipe ${j + 1}`))
      r.ingredients.forEach(ing => note(ingredientOf, ing.item, `your ${g.enchantment} recipe ${j + 1}`))
    })
  }

  for (const g of groups) {
    const base = runecast.get(g.enchantment)
    g.recipes.forEach((r, j) => {
      const p = `${g.prefix}.recipes.${j}`
      const fromOk = isInt(r.fromLevel) && r.fromLevel >= 0
      if (!fromOk) err(`${p}.fromLevel`, 'Starting level must be a whole number, 0 or more.')
      if (!isInt(r.toLevel)) err(`${p}.toLevel`, 'Enter the level this recipe gives.')
      else if (fromOk && r.toLevel <= r.fromLevel) err(`${p}.toLevel`, 'The new level must be higher than the starting level.')
      else if (Number.isFinite(g.maxLevel) && r.toLevel > g.maxLevel) {
        err(`${p}.toLevel`, `Above the max level (${g.maxLevel}); Runecast would skip this recipe.`)
      }

      if (r.targets.length === 0) err(`${p}.targets`, 'Add at least one item to enchant.')
      r.targets.forEach((t, k) => {
        const tp = `${p}.targets.${k}`
        if (!ID.test(t)) err(tp, `"${t}" isn't an item id like yourmod:silver_pickaxe (lowercase).`)
        else if (ingredientOf.has(t)) err(tp, `${t} is an ingredient in ${ingredientOf.get(t)}. An item can't be both, or rituals cancel.`)
        else if (isUnknownVanilla(t, vanillaItems)) warn(tp, `Minecraft has no item ${t}. Check the spelling.`)
        else if (base?.recipes.some(rr => rr.fromLevel === r.fromLevel && rr.targets.includes(t))) {
          warn(tp, "Runecast also has a recipe for this item at this level. Whichever recipe's ingredients are all on the ground fires; if both are, Runecast's wins.")
        }
      })

      if (r.ingredients.length === 0) err(`${p}.ingredients`, 'Add at least one ingredient.')
      r.ingredients.forEach((ing, k) => {
        const ip = `${p}.ingredients.${k}`
        if (!ID.test(ing.item)) err(`${ip}.item`, `"${ing.item}" isn't an item id like minecraft:flint (lowercase).`)
        else if (targetOf.has(ing.item)) err(`${ip}.item`, `${ing.item} is enchanted by ${targetOf.get(ing.item)}. An item can't be both, or rituals cancel.`)
        else if (isUnknownVanilla(ing.item, vanillaItems)) warn(`${ip}.item`, `Minecraft has no item ${ing.item}. Check the spelling.`)
        if (!isInt(ing.count) || ing.count < 1) err(`${ip}.count`, 'Count must be a whole number, 1 or more.')
        if (ing.meta !== undefined && (!isInt(ing.meta) || ing.meta < 0)) err(`${ip}.meta`, 'Variant must be a whole number, 0 or more.')
      })
    })

    // A recipe starting above 0 needs another recipe that ends at its starting level for the same item.
    const reaches = (t: string, level: number) =>
      [...g.recipes, ...(base?.recipes ?? [])].some(r => r.toLevel === level && r.targets.includes(t))
    const gaps = new Set<string>()
    for (const r of g.recipes) {
      if (!isInt(r.fromLevel) || r.fromLevel <= 0) continue
      for (const t of r.targets) if (!reaches(t, r.fromLevel)) gaps.add(`${t} can't reach level ${r.fromLevel}`)
    }
    if (gaps.size > 0) warn(`${g.prefix}.recipes`, `No recipe gets there first: ${[...gaps].join('; ')}.`)
  }

  project.fortuneOres.forEach((o, i) => {
    const p = `fortuneOres.${i}`
    if (!ID.test(o)) err(p, `"${o}" isn't a block id like yourmod:tin_ore (lowercase).`)
    else if (data.fortuneOres.includes(o)) warn(p, 'Runecast already lists this ore.')
    else if (isUnknownVanilla(o, vanillaBlocks)) warn(p, `Minecraft has no block ${o}. Check the spelling.`)
  })

  return issues
}
