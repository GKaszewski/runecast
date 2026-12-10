import { CheckCircleIcon, WarningIcon, XCircleIcon } from '@phosphor-icons/react'
import type { Issue } from '@/domain/types'

function focus(path: string) {
  const el = document.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el?.focus()
}

/** Issues under `prefix` (all when empty); clicking one jumps to the field. */
export function IssueList({ issues, prefix }: { issues: Issue[]; prefix: string }) {
  const own = prefix === '' ? issues : issues.filter(i => i.path === prefix || i.path.startsWith(`${prefix}.`))
  if (own.length === 0) {
    return <p className="flex items-center gap-2 text-[#2a7a1f]"><CheckCircleIcon weight="fill" />No problems found.</p>
  }
  return (
    <ul className="flex flex-col gap-1">
      {own.map((i, k) => (
        <li key={k}>
          <button type="button" onClick={() => focus(i.path)}
            className={`flex items-start gap-2 text-left hover:underline ${i.severity === 'error' ? 'text-destructive' : 'text-[#8a5a00]'}`}>
            {i.severity === 'error' ? <XCircleIcon weight="fill" className="mt-0.5 shrink-0" /> : <WarningIcon weight="fill" className="mt-0.5 shrink-0" />}
            {i.message}
          </button>
        </li>
      ))}
    </ul>
  )
}
