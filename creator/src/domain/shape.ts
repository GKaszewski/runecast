// Structural checks for data from outside the app (saved projects, imported files), so bad data is
// rejected up front instead of crashing the editors. Value rules (levels, ids...) stay in validate.ts.
import { ATTRIBUTES, SHAPES } from './formulas'
import type { Addon, Effect, Ingredient, NewEnchantment, Project, Recipe } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
const obj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v)
// JSON turns NaN (a cleared number field) into null; validate.ts reports it.
const num = (v: unknown) => typeof v === 'number' || v === null
const strings = (v: unknown) => Array.isArray(v) && v.every(s => typeof s === 'string')

export const isIngredient = (v: unknown): v is Ingredient =>
  obj(v) && typeof v.item === 'string' && num(v.count) && (v.meta === undefined || num(v.meta))

export const isRecipe = (v: unknown): v is Recipe =>
  obj(v) && num(v.fromLevel) && num(v.toLevel) && strings(v.targets)
  && Array.isArray(v.ingredients) && v.ingredients.every(isIngredient)

export const isEffect = (v: unknown): v is Effect =>
  obj(v) && Object.hasOwn(ATTRIBUTES, v.attribute) && Object.hasOwn(SHAPES, v.shape)
  && ['perLevel', 'cap', 'denominator'].every(k => v[k] === undefined || num(v[k]))

export const isAddon = (v: unknown): v is Addon =>
  obj(v) && typeof v.enchantment === 'string' && Array.isArray(v.recipes) && v.recipes.every(isRecipe)

export const isNewEnchantment = (v: unknown): v is NewEnchantment =>
  isAddon(v) && typeof (v as any).displayName === 'string' && num((v as any).maxLevel)
  && Array.isArray((v as any).effects) && (v as any).effects.every(isEffect)

export const isProject = (v: unknown): v is Project =>
  obj(v) && typeof v.modId === 'string' && Array.isArray(v.addons) && v.addons.every(isAddon)
  && Array.isArray(v.newEnchantments) && v.newEnchantments.every(isNewEnchantment) && strings(v.fortuneOres)
