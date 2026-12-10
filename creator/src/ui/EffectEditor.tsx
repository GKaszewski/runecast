import { TrashIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ATTRIBUTES, SHAPES, previewRows } from '@/domain/formulas'
import type { Attribute, Effect, Issue, Shape } from '@/domain/types'
import { NumberInput } from './fields'

const PARAM_LABEL = { perLevel: 'per level', cap: 'cap', denominator: 'denominator' } as const

/** One effect: what it changes, the formula, and what each level does. */
export function EffectEditor({ effect, maxLevel, path, issues, edit, onRemove }: {
  effect: Effect; maxLevel: number; path: string; issues: Issue[]
  edit(fn: (e: Effect) => void): void; onRemove(): void
}) {
  const info = ATTRIBUTES[effect.attribute]
  const levels = Number.isInteger(maxLevel) && maxLevel >= 1 && maxLevel <= 10 ? maxLevel : 0
  const preview = SHAPES[effect.shape].params.every(p => Number.isFinite(effect[p])) ? previewRows(effect, levels) : []
  return (
    <div className="mc-slot flex flex-col gap-2 bg-[#b0b0b0] p-3" data-path={path} tabIndex={-1}>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={effect.attribute} onValueChange={v => edit(e => Object.assign(e, ATTRIBUTES[v as Attribute].defaultEffect))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            {Object.entries(ATTRIBUTES).map(([id, a]) => <SelectItem key={id} value={id}>{a.label}</SelectItem>)}
          </SelectGroup></SelectContent>
        </Select>
        <Select value={effect.shape} onValueChange={v => edit(e => { e.shape = v as Shape })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            {Object.entries(SHAPES).map(([id, s]) => <SelectItem key={id} value={id}>{s.label}</SelectItem>)}
          </SelectGroup></SelectContent>
        </Select>
        {SHAPES[effect.shape].params.map(param => (
          <span key={param} className="flex items-center gap-1">
            <span className="text-xs">{PARAM_LABEL[param]}</span>
            <NumberInput value={effect[param]} step={0.1} issues={issues} path={`${path}.${param}`}
              onChange={v => edit(e => { e[param] = v })} />
          </span>
        ))}
        <span className="flex-1" />
        <Button variant="destructive" size="sm" onClick={onRemove}><TrashIcon data-icon="inline-start" />Remove</Button>
      </div>
      <p className="text-sm">Works from {info.readsFrom}. On other items it does nothing.</p>
      {preview.length > 0 && (
        <table className="w-fit text-sm">
          <tbody>
            {preview.map(r => (
              <tr key={r.level}><td className="font-heading pr-3 text-xs">Lv {r.level}</td><td>{r.text}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
