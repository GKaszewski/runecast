import type { ReactNode } from 'react'

export function Panel({ title, subtitle, actions, children }: {
  title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode
}) {
  return (
    <section className="mc-panel flex flex-col gap-4 p-4">
      <header className="flex flex-wrap items-baseline gap-3">
        <h2 className="font-heading text-lg">{title}</h2>
        {subtitle && <span className="text-sm text-muted-foreground">{subtitle}</span>}
        <span className="flex-1" />
        {actions}
      </header>
      {children}
    </section>
  )
}
