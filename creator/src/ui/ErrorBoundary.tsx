import { Component, type ReactNode } from 'react'
import { STORAGE_KEY } from '@/domain/storage'

/** Last resort: if something still breaks rendering, offer to clear the saved project instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mc-panel m-8 flex max-w-xl flex-col gap-3 p-4">
        <h1 className="font-heading text-lg">Something went wrong</h1>
        <p>The saved project could not be shown. You can start over with an empty project.</p>
        <pre className="text-xs whitespace-pre-wrap">{String(this.state.error)}</pre>
        <button type="button" className="mc-button font-heading w-fit px-3 py-1 text-xs" onClick={() => {
          try { localStorage.removeItem(STORAGE_KEY) } catch { /* storage unavailable */ }
          location.reload()
        }}>Start over</button>
      </div>
    )
  }
}
