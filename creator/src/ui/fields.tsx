import { Input } from '@/components/ui/input'
import { normalizeId } from '@/domain/validate'
import type { Issue } from '@/domain/types'
import { cn } from '@/lib/utils'

/** Marks a control with its validation state; IssueList focuses controls by data-path. */
export function fieldProps(issues: Issue[], path: string) {
  const own = issues.filter(i => i.path === path)
  return {
    'data-path': path,
    'aria-invalid': own.some(i => i.severity === 'error') || undefined,
    title: own.map(i => i.message).join('\n') || undefined,
  }
}

export function IdInput({ id, value, onChange, list, placeholder, issues, path, className, readOnly }: {
  id?: string; value: string; onChange(v: string): void; list: string; placeholder: string
  issues: Issue[]; path: string; className?: string; readOnly?: boolean
}) {
  return (
    <Input
      id={id}
      value={value}
      list={list}
      placeholder={placeholder}
      readOnly={readOnly}
      spellCheck={false}
      className={cn('w-64', className)}
      onChange={e => onChange(normalizeId(e.target.value))}
      {...fieldProps(issues, path)}
    />
  )
}

/** Empty input → NaN, which validation reports instead of writing junk. */
export function NumberInput({ value, onChange, issues, path, min, step = 1, className, readOnly }: {
  value: number | undefined; onChange(v: number): void; issues: Issue[]; path: string
  min?: number; step?: number; className?: string; readOnly?: boolean
}) {
  return (
    <Input
      type="number"
      value={value === undefined || value === null || Number.isNaN(value) ? '' : value}
      min={min}
      step={step}
      readOnly={readOnly}
      className={cn('w-16', className)}
      onChange={e => onChange(e.target.valueAsNumber)}
      {...fieldProps(issues, path)}
    />
  )
}

/** Shared <datalist>s for id autocomplete, rendered once. */
export function IdLists({ items, blocks }: { items: string[]; blocks: string[] }) {
  return (
    <>
      <datalist id="item-ids">{items.map(i => <option key={i} value={i} />)}</datalist>
      <datalist id="block-ids">{blocks.map(b => <option key={b} value={b} />)}</datalist>
    </>
  )
}
