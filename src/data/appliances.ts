export interface Appliance {
  id: string
  name: string
  he: string
  emoji: string
}

export const APPLIANCES: Appliance[] = [
  { id: 'stove', name: 'Stove', he: 'כיריים', emoji: '🔥' },
  { id: 'oven', name: 'Oven', he: 'תנור', emoji: '♨️' },
  { id: 'microwave', name: 'Microwave', he: 'מיקרוגל', emoji: '📡' },
  { id: 'airfryer', name: 'Air fryer', he: 'סיר טיגון באוויר', emoji: '🌪️' },
  { id: 'toaster', name: 'Toaster', he: 'מצנם', emoji: '🍞' },
  { id: 'toaster-oven', name: 'Toaster oven', he: 'טוסטר אובן', emoji: '🔲' },
  { id: 'ninja-grill', name: 'Ninja grill', he: 'גריל נינג׳ה', emoji: '🥩' },
  { id: 'sandwich-maker', name: 'Sandwich press', he: 'טוסטר לחיצה', emoji: '🥪' },
  { id: 'blender', name: 'Blender', he: 'בלנדר', emoji: '🥤' },
  { id: 'kettle', name: 'Kettle', he: 'קומקום', emoji: '🫖' },
  { id: 'rice-cooker', name: 'Rice cooker', he: 'סיר אורז', emoji: '🍚' },
  { id: 'pressure-cooker', name: 'Pressure cooker', he: 'סיר לחץ', emoji: '🍲' },
  { id: 'slow-cooker', name: 'Slow cooker', he: 'סיר בישול איטי', emoji: '🥘' },
  { id: 'waffle-maker', name: 'Waffle maker', he: 'מכונת וופלים', emoji: '🧇' },
  { id: 'bbq', name: 'BBQ grill', he: 'מנגל', emoji: '🍖' },
]

export const APPLIANCE_MAP: Record<string, Appliance> = Object.fromEntries(APPLIANCES.map(a => [a.id, a]))

export const DEFAULT_APPLIANCES = ['stove', 'oven', 'microwave']
