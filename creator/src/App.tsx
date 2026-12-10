import { runecastData } from '@/domain/data'

export default function App() {
  return (
    <div className="p-6">
      <header className="mc-panel flex items-baseline gap-3 p-3">
        <h1 className="font-heading text-xl">Runecast Creator</h1>
        <span>for Runecast v{runecastData.version}</span>
      </header>
    </div>
  )
}
