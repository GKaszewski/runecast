// Conversion between Runecast's JSON files (snake_case) and the creator's model (camelCase).
import type { Effect, Recipe } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any

export function recipeFromJson(r: Json): Recipe {
  return {
    fromLevel: r.from_level,
    toLevel: r.to_level,
    targets: [...(r.targets ?? [])],
    ingredients: (r.ingredients ?? []).map((i: Json) =>
      i.meta === undefined ? { item: i.item, count: i.count } : { item: i.item, meta: i.meta, count: i.count },
    ),
  }
}

export function recipeToJson(r: Recipe): Json {
  return {
    from_level: r.fromLevel,
    to_level: r.toLevel,
    targets: r.targets,
    ingredients: r.ingredients.map(i =>
      i.meta === undefined ? { item: i.item, count: i.count } : { item: i.item, meta: i.meta, count: i.count },
    ),
  }
}

export function effectFromJson(e: Json): Effect | { custom: string } {
  if (e.custom !== undefined) return { custom: e.custom }
  const effect: Effect = { attribute: e.attribute, shape: e.shape }
  if (e.per_level !== undefined) effect.perLevel = e.per_level
  if (e.cap !== undefined) effect.cap = e.cap
  if (e.denominator !== undefined) effect.denominator = e.denominator
  return effect
}

export function effectToJson(e: Effect): Json {
  const json: Json = { attribute: e.attribute, shape: e.shape }
  if (e.shape === 'inverse_chance') json.denominator = e.denominator
  else json.per_level = e.perLevel
  if (e.shape === 'reductive') json.cap = e.cap
  return json
}
