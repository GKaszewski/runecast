import { PlusIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Issue, Recipe } from '@/domain/types'
import { IdInput, NumberInput, fieldProps } from './fields'
import { ItemSlot } from './ItemSlot'
import { VARIANTS } from './variants'

const ANY = 'any'

/** One ritual: which level it gives, what it enchants, what it costs. `edit` changes this recipe in place. */
export function RecipeRow({ recipe, path, issues, edit, onRemove }: {
  recipe: Recipe; path: string; issues: Issue[]
  edit?: (fn: (r: Recipe) => void) => void; onRemove?: () => void
}) {
  const readOnly = !edit
  const change = edit ?? (() => {})
  return (
    <div className="mc-slot flex flex-col gap-2 bg-[#b0b0b0] p-3" data-path={path} tabIndex={-1}>
      <div className="flex items-center gap-2">
        <span className="font-heading text-xs">Level</span>
        <NumberInput value={recipe.fromLevel} min={0} readOnly={readOnly} issues={issues} path={`${path}.fromLevel`}
          onChange={v => change(r => { r.fromLevel = v })} />
        <span aria-hidden>→</span>
        <NumberInput value={recipe.toLevel} min={1} readOnly={readOnly} issues={issues} path={`${path}.toLevel`}
          onChange={v => change(r => { r.toLevel = v })} />
        <span className="flex-1" />
        {onRemove && (
          <Button variant="destructive" size="sm" onClick={onRemove}><TrashIcon data-icon="inline-start" />Remove</Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" {...fieldProps(issues, `${path}.targets`)} tabIndex={-1}>
        <span className="font-heading w-20 text-xs">Enchants</span>
        {recipe.targets.map((t, k) => (
          <span key={k} className="flex items-center gap-1">
            <ItemSlot id={t} />
            <IdInput value={t} list="item-ids" placeholder="yourmod:silver_pickaxe" readOnly={readOnly}
              issues={issues} path={`${path}.targets.${k}`} onChange={v => change(r => { r.targets[k] = v })} />
            {!readOnly && (
              <Button variant="ghost" size="icon-sm" aria-label="Remove item" onClick={() => change(r => { r.targets.splice(k, 1) })}>
                <XIcon />
              </Button>
            )}
          </span>
        ))}
        {!readOnly && (
          <Button variant="outline" size="sm" onClick={() => change(r => { r.targets.push('') })}>
            <PlusIcon data-icon="inline-start" />Item
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" {...fieldProps(issues, `${path}.ingredients`)} tabIndex={-1}>
        <span className="font-heading w-20 text-xs">Offer</span>
        {recipe.ingredients.map((ing, k) => {
          const ip = `${path}.ingredients.${k}`
          const variants = VARIANTS[ing.item]
          return (
            <span key={k} className="flex items-center gap-1">
              <ItemSlot id={ing.item} count={ing.count} />
              <IdInput value={ing.item} list="item-ids" placeholder="minecraft:flint" className="w-48" readOnly={readOnly}
                issues={issues} path={`${ip}.item`} onChange={v => change(r => { r.ingredients[k].item = v })} />
              {variants && (
                <Select disabled={readOnly} value={ing.meta === undefined ? ANY : String(ing.meta)}
                  onValueChange={v => change(r => {
                    if (v === ANY) delete r.ingredients[k].meta
                    else r.ingredients[k].meta = Number(v)
                  })}>
                  <SelectTrigger {...fieldProps(issues, `${ip}.meta`)}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value={ANY}>Any variant</SelectItem>
                      {variants.map(v => <SelectItem key={v.meta} value={String(v.meta)}>{v.name}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
              {!variants && ing.meta !== undefined && (
                <>
                  <span className="text-xs">meta</span>
                  <NumberInput value={ing.meta} min={0} readOnly={readOnly} issues={issues} path={`${ip}.meta`}
                    onChange={v => change(r => { r.ingredients[k].meta = v })} />
                </>
              )}
              <span aria-hidden>×</span>
              <NumberInput value={ing.count} min={1} readOnly={readOnly} issues={issues} path={`${ip}.count`}
                onChange={v => change(r => { r.ingredients[k].count = v })} />
              {!readOnly && (
                <Button variant="ghost" size="icon-sm" aria-label="Remove ingredient" onClick={() => change(r => { r.ingredients.splice(k, 1) })}>
                  <XIcon />
                </Button>
              )}
            </span>
          )
        })}
        {!readOnly && (
          <Button variant="outline" size="sm" onClick={() => change(r => { r.ingredients.push({ item: '', count: 1 }) })}>
            <PlusIcon data-icon="inline-start" />Ingredient
          </Button>
        )}
      </div>
    </div>
  )
}
