import { ItemIcon, displayNameOf } from './ItemIcon'

/** An inventory slot showing an item's icon, with an optional stack count. */
export function ItemSlot({ id, count }: { id: string; count?: number }) {
  return (
    <span className="mc-slot relative inline-flex size-10 shrink-0 items-center justify-center" title={id ? `${displayNameOf(id)} (${id})` : undefined}>
      {id && <ItemIcon id={id} />}
      {count !== undefined && Number.isFinite(count) && count !== 1 && (
        <span className="mc-count absolute right-0.5 bottom-0 text-xs">{count}</span>
      )}
    </span>
  )
}
