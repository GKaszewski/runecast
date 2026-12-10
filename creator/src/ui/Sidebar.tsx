import { PlusIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { runecastData } from '@/domain/data'
import type { Issue } from '@/domain/types'
import { cn } from '@/lib/utils'
import { newRecipe } from './AddonEditor'
import type { ProjectApi, Selection } from './useProject'

function Entry({ label, prefix, issues, active, onClick }: {
  label: ReactNode; prefix: string; issues: Issue[]; active: boolean; onClick(): void
}) {
  const own = issues.filter(i => i.path.startsWith(`${prefix}.`) || i.path === prefix)
  const mark = own.some(i => i.severity === 'error') ? 'bg-destructive' : own.length ? 'bg-[#e0a400]' : 'bg-[#5b8731]'
  return (
    <button type="button" onClick={onClick}
      className={cn('flex w-full items-center gap-2 px-2 py-1 text-left', active ? 'mc-slot text-white' : 'hover:bg-[#d8d8d8]')}>
      <span className={cn('size-2 shrink-0', mark)} aria-hidden />
      <span className="truncate">{label}</span>
    </button>
  )
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="font-heading mt-2 text-xs text-muted-foreground">{children}</h3>
}

export function Sidebar({ api, selection, select, extra }: {
  api: ProjectApi; selection: Selection; select(s: Selection): void; extra?: ReactNode
}) {
  const used = new Set(api.project.addons.map(a => a.enchantment))
  const available = runecastData.enchantments.filter(e => !used.has(e.enchantment))
  const name = (id: string) => runecastData.enchantments.find(e => e.enchantment === id)?.displayName ?? id
  return (
    <nav className="mc-panel flex w-64 shrink-0 flex-col gap-1 self-start p-3">
      <Heading>Add to Runecast enchantments</Heading>
      {api.project.addons.map((a, i) => (
        <Entry key={i} label={name(a.enchantment)} prefix={`addons.${i}`} issues={api.issues}
          active={selection?.kind === 'addon' && selection.index === i} onClick={() => select({ kind: 'addon', index: i })} />
      ))}
      {available.length > 0 && (
        <Select value="" onValueChange={id => {
          api.update(p => { p.addons.push({ enchantment: id, recipes: [newRecipe()] }) })
          select({ kind: 'addon', index: api.project.addons.length })
        }}>
          <SelectTrigger className="w-full"><PlusIcon /><SelectValue placeholder="Enchantment" /></SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {available.map(e => <SelectItem key={e.enchantment} value={e.enchantment}>{e.displayName}</SelectItem>)}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
      {extra}
    </nav>
  )
}

export { Entry, Heading, Button as SidebarButton }
