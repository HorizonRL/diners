import { matchIngredient, slugify } from '../../data/ingredients'
import type { IncomingItem } from '../../state/AppContext'
import type { IngredientCategory, QtyUnit, StorageLocation } from '../../types'

/**
 * A purchase receipt as published by SuperMarkit (collection `receipts`, schema v1).
 * This is the whole contract between the two apps: Diners never reads SuperMarkit's lists or trips.
 * One receipt per shopping list in a trip; receipts of the same trip share `tripId`.
 */
export interface Receipt {
  id: string
  v: number
  tripId: string
  listId: string
  listName: string
  listEmoji: string
  storeName: string | null
  shopperName: string
  shopperEmail: string
  finishedAt: number
  recipients: string[]
  items: ReceiptItem[]
}

export interface ReceiptItem {
  name: string
  /** SuperMarkit grocery type: produce, dairy, meat, bakery, pantry, spices, frozen, drinks, snacks, breakfast, household, personal, baby, pets, other. */
  category: string
  quantity: number
  unit: string
}

/** A trip = the receipts of one shopping trip (several lists can be shopped together). */
export interface Trip {
  tripId: string
  receipts: Receipt[]
  finishedAt: number
  storeName: string | null
  shopperName: string
  listNames: string[]
  items: ReceiptItem[]
}

export function parseReceipt(id: string, d: Record<string, unknown>): Receipt | null {
  if (typeof d.v !== 'number' || !Array.isArray(d.items)) return null
  const str = (v: unknown, def = '') => (typeof v === 'string' ? v : def)
  return {
    id,
    v: d.v,
    tripId: str(d.tripId, id),
    listId: str(d.listId),
    listName: str(d.listName),
    listEmoji: str(d.listEmoji, '🛒'),
    storeName: typeof d.storeName === 'string' ? d.storeName : null,
    shopperName: str(d.shopperName),
    shopperEmail: str(d.shopperEmail),
    finishedAt: typeof d.finishedAt === 'number' ? d.finishedAt : 0,
    recipients: Array.isArray(d.recipients) ? d.recipients.filter((x): x is string => typeof x === 'string') : [],
    items: (d.items as Record<string, unknown>[])
      .filter(i => i && typeof i.name === 'string' && (i.name as string).trim())
      .map(i => ({
        name: (i.name as string).trim(),
        category: str(i.category, 'other'),
        quantity: typeof i.quantity === 'number' && i.quantity > 0 ? i.quantity : 1,
        unit: str(i.unit, 'unit'),
      })),
  }
}

export function groupTrips(receipts: Receipt[]): Trip[] {
  const byTrip = new Map<string, Receipt[]>()
  for (const r of receipts) byTrip.set(r.tripId, [...(byTrip.get(r.tripId) ?? []), r])
  return [...byTrip.entries()]
    .map(([tripId, rs]) => ({
      tripId,
      receipts: rs,
      finishedAt: Math.max(...rs.map(r => r.finishedAt)),
      storeName: rs.find(r => r.storeName)?.storeName ?? null,
      shopperName: rs[0].shopperName,
      listNames: rs.map(r => `${r.listEmoji} ${r.listName}`),
      items: rs.flatMap(r => r.items),
    }))
    .sort((a, b) => b.finishedAt - a.finishedAt)
}

export const NON_FOOD = new Set(['household', 'personal', 'baby', 'pets'])

const CATEGORY_MAP: Record<string, { category: IngredientCategory; location: StorageLocation; emoji: string }> = {
  produce: { category: 'veg', location: 'fridge', emoji: '🥦' },
  dairy: { category: 'dairy', location: 'fridge', emoji: '🥛' },
  meat: { category: 'protein', location: 'fridge', emoji: '🥩' },
  bakery: { category: 'bakery', location: 'pantry', emoji: '🍞' },
  pantry: { category: 'canned', location: 'pantry', emoji: '🥫' },
  spices: { category: 'other', location: 'pantry', emoji: '🧂' },
  frozen: { category: 'frozen', location: 'freezer', emoji: '🧊' },
  drinks: { category: 'other', location: 'fridge', emoji: '🥤' },
  snacks: { category: 'snacks', location: 'pantry', emoji: '🍫' },
  breakfast: { category: 'grains', location: 'pantry', emoji: '🥣' },
}

const UNITS: QtyUnit[] = ['unit', 'kg', 'g', 'l', 'ml', 'pack']

export interface MappedItem extends IncomingItem {
  /** The name as bought, when it differs from the kitchen name. */
  original: string
  food: boolean
}

/** Maps a bought item to a kitchen item: a catalog ingredient when the name matches, else a custom item. */
export function mapItem(i: ReceiptItem): MappedItem {
  const food = !NON_FOOD.has(i.category)
  const unit: QtyUnit = UNITS.includes(i.unit as QtyUnit) ? (i.unit as QtyUnit) : 'unit'
  const match = food ? matchIngredient(i.name) : undefined
  if (match) {
    return {
      key: match.key, name: match.name, emoji: match.emoji, category: match.category,
      // A frozen product goes to the freezer even if the ingredient usually lives in the fridge.
      location: i.category === 'frozen' ? 'freezer' : match.location,
      qty: i.quantity, unit, original: i.name, food,
    }
  }
  const c = CATEGORY_MAP[i.category] ?? { category: 'other' as const, location: 'pantry' as const, emoji: '🛒' }
  return {
    key: slugify(i.name) || `item-${Math.random().toString(36).slice(2, 8)}`,
    name: i.name, emoji: c.emoji, category: c.category, location: c.location,
    qty: i.quantity, unit, original: i.name, food,
  }
}
