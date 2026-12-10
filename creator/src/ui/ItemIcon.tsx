// Original 8×8 pixel icons, picked by guessing the item type from its id. No Mojang art.
const SHAPES: [RegExp, string[]][] = [
  [/_sword$/, ['......mm', '.....mmd', '....mmd.', '.d.mmd..', '..dmd...', '..hd....', '.h.d....', 'h.......']],
  [/_pickaxe$/, ['.mmmmd..', '......md', '.....h.m', '....h..m', '...h....', '..h.....', '.h......', 'h.......']],
  [/_axe$/, ['....mm..', '...mmmd.', '...mmh..', '..mdh...', '...h....', '..h.....', '.h......', 'h.......']],
  [/_(shovel|spade)$/, ['......mm', '.....mmm', '......md', '.....h..', '....h...', '...h....', '..h.....', '.h......']],
  [/_hoe$/, ['..mmmm..', '.....h..', '....h...', '...h....', '..h.....', '.h......', 'h.......', '........']],
  [/_helmet$/, ['........', '.mmmmmm.', 'mmmmmmmm', 'md....dm', 'md....dm', '........', '........', '........']],
  [/_chestplate$/, ['mm....mm', 'mmm..mmm', 'mmmmmmmm', '.mmmmmm.', '.mmmmmm.', '.mmmmmm.', '.dddddd.', '........']],
  [/_leggings$/, ['mmmmmmmm', 'mmmmmmmm', 'mmm..mmm', 'mm....mm', 'mm....mm', 'mm....mm', 'dd....dd', '........']],
  [/_boots$/, ['........', '........', '.mm..mm.', '.mm..mm.', '.mm..mm.', 'mmm.mmm.', 'mdd.mdd.', '........']],
  [/_ore(_lit)?$/, ['ssssssss', 'ssmmssss', 'ssmmssms', 'ssssssss', 'smsssmms', 'ssssssms', 'ssmmssss', 'ssssssss']],
  [/ingot$/, ['........', '........', '..mmmmmm', '.mmmmmmd', 'mmmmmmdd', 'dddddd..', '........', '........']],
  [/(dust|redstone|sugar|gunpowder)$/, ['........', '...m....', '.m..m.m.', '..mmm...', '.mmmmm..', 'm.mmm.m.', '..m.m...', '........']],
  [/(diamond|emerald|gem|lapis|dye|ball|pearl|flint)$/, ['........', '..mmmm..', '.mmmmmm.', 'mmmmmmmm', '.mmmmmm.', '..mmmm..', '...mm...', '........']],
]
const BLOCK = ['dddddddd', 'dmmmmmmd', 'dmmmmmmd', 'dmmmmmmd', 'dmmmmmmd', 'dmmmmmmd', 'dmmmmmmd', 'dddddddd']

const MATERIALS: [RegExp, string, string][] = [
  [/wood|oak|stick|leather|cocoa/, '#9c6b3c', '#5e3d1f'],
  [/stone|cobble|flint/, '#8f8f8f', '#505050'],
  [/iron|chain/, '#dcdcdc', '#8a8a8a'],
  [/gold|glowstone/, '#f4d75b', '#a07d12'],
  [/diamond/, '#5decf5', '#1d8f97'],
  [/silver/, '#d0d8e6', '#7d8796'],
  [/copper/, '#d8864a', '#8a4b22'],
  [/tin/, '#b8c4c8', '#6a7478'],
  [/redstone|ruby/, '#e02b1b', '#7a1209'],
  [/lapis|dye/, '#3462d6', '#1d3fa8'],
  [/coal|obsidian/, '#3a3a3a', '#141414'],
  [/emerald|slime|cactus/, '#3fc25a', '#1c6b2c'],
]

function material(path: string): [string, string] {
  const hit = MATERIALS.find(([re]) => re.test(path))
  if (hit) return [hit[1], hit[2]]
  let h = 0
  for (const c of path) h = (h * 31 + c.charCodeAt(0)) % 360
  return [`hsl(${h} 45% 60%)`, `hsl(${h} 45% 32%)`]
}

export function ItemIcon({ id, className = 'size-6' }: { id: string; className?: string }) {
  const path = id.slice(id.indexOf(':') + 1)
  const rows = SHAPES.find(([re]) => re.test(path))?.[1] ?? BLOCK
  const [m, d] = material(path)
  const colors: Record<string, string> = { m, d, h: '#6b4a2b', s: '#7f7f7f' }
  return (
    <svg viewBox="0 0 8 8" className={className} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) => [...row].map((c, x) =>
        colors[c] ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={colors[c]} /> : null))}
    </svg>
  )
}

/** "modernstructures:silver_pickaxe" → "Silver Pickaxe". */
export function displayNameOf(id: string): string {
  return id.slice(id.indexOf(':') + 1).split(/[_/]/).filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
}
