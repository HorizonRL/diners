export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type MealSize = 'small' | 'medium' | 'big'
export type StorageLocation = 'fridge' | 'freezer' | 'pantry'
export type IngredientCategory =
  | 'protein' | 'dairy' | 'veg' | 'fruit' | 'grains' | 'bakery'
  | 'canned' | 'sauces' | 'frozen' | 'snacks' | 'baking' | 'other'
export type MealTag =
  | 'post-workout' | 'healthy' | 'comfort' | 'vegetarian' | 'vegan'
  | 'sweet' | 'spicy' | 'kid-friendly'

export interface Meal {
  id: string
  name: string
  emoji: string
  category: string
  description?: string
  mealTimes: MealTime[]
  minutes: number
  calories: number
  protein: number
  /** Values that were left empty and estimated from the ingredients (shown as approximate). */
  estimated?: ('calories' | 'protein')[]
  size: MealSize
  /** Any ONE of these appliances is enough. Empty = no cooking needed. */
  appliances: string[]
  /** Ingredient keys that are required. */
  ingredients: string[]
  /** Nice-to-have ingredient keys. */
  optional?: string[]
  tags: MealTag[]
  steps?: string[]
  /** Display names for ingredient keys that are not in the catalog (custom meals). */
  labels?: Record<string, string>
  custom?: boolean
  /** Set on the stand-in for cooked food waiting in the fridge: the meal it came from. */
  leftoverOf?: string
  createdBy?: string
  createdByName?: string
  updatedAt?: number
}

export type QtyUnit = 'unit' | 'kg' | 'g' | 'l' | 'ml' | 'pack'

export interface PantryItem {
  key: string
  name: string
  emoji: string
  location: StorageLocation
  category: IngredientCategory
  addedAt: number
  addedBy?: string
  /** How much is at home. Missing = "some" (not tracked). */
  qty?: number | null
  unit?: QtyUnit | null
  /** Where it came from: typed in Diners, or imported from a shopping trip. */
  source?: 'manual' | 'supermarkit'
  updatedAt?: number
  /** When it was last bought (or taken out of the freezer). Freshness counts from here. */
  freshAt?: number
  /** A "use by" moment set by a person; wins over the estimate. */
  useBy?: number | null
}

/** One time a home made a meal. Keyed by id in `Home.history`. */
export interface HistoryEntry {
  mealId: string
  name: string
  emoji: string
  category: string
  at: number
  by: string
}

export interface ShoppingItem {
  key: string
  name: string
  emoji: string
  addedAt: number
  addedBy?: string
  done?: boolean
  /** Meal this was added for, if any. */
  mealId?: string | null
}

export interface PlanEntry { mealId: string; by: string }

/** A vote on what to eat: everyone ticks every option they'd be happy with. */
export interface Poll {
  at: number
  by: string
  /** mealId -> position. */
  options: Record<string, number>
  votes: Record<string, { at: number; picks: string[] }>
}

/** What a home did with a purchase receipt from a connected shopping app. */
export interface PurchaseImport {
  status: 'added' | 'skipped'
  by: string
  at: number
  count?: number
}

export interface Member {
  name: string
  photo?: string | null
}

/** What one person eats. Kept on their profile and copied to their homes so suggestions suit everyone. */
export interface Diet {
  kosher?: boolean
  vegetarian?: boolean
  vegan?: boolean
  /** Ingredient keys they never want. */
  avoid?: Record<string, boolean>
}

export interface Home {
  id: string
  name: string
  emoji: string
  ownerId: string
  memberIds: string[]
  members: Record<string, Member>
  pantry: Record<string, PantryItem>
  appliances: Record<string, boolean>
  customMeals: Record<string, Meal>
  inviteCode?: string | null
  createdAt: number
  /** Receipt id -> what this home did with it (so every member sees each trip once). */
  purchaseImports?: Record<string, PurchaseImport>
  history?: Record<string, HistoryEntry>
  shopping?: Record<string, ShoppingItem>
  /** Local date (YYYY-MM-DD) -> the meal planned for it. */
  plan?: Record<string, PlanEntry>
  poll?: Poll | null
  /** uid -> diet. Only current members' entries count. */
  diets?: Record<string, Diet>
}

export interface Profile {
  uid: string
  name: string
  email?: string | null
  photo?: string | null
  activeHomeId?: string | null
  banned: Record<string, boolean>
  favorites: Record<string, boolean>
  diet?: Diet
  /** How often "Something else" was tapped on a meal since it was last made. */
  passes?: Record<string, { n: number; at: number }>
  integrations?: {
    supermarkit?: { email: string; connectedAt: number; autoPopup?: boolean } | null
  }
}

export interface AppUser {
  uid: string
  name: string
  email?: string | null
  photo?: string | null
}
