import type { Meal } from '../types'

/** g, ml, plain count (''), spoons, garlic cloves, bread slices, cans and handfuls. */
export type AmountUnit = 'g' | 'ml' | '' | 'tbsp' | 'tsp' | 'clove' | 'slice' | 'can' | 'handful'
export interface Amount { q: number; u: AmountUnit }

const parse = (s: string): Record<string, Amount> => Object.fromEntries(s.trim().split(/\s+/).map(p => {
  const [key, v] = p.split('=')
  const m = /^([\d.]+)(.*)$/.exec(v)!
  return [key, { q: Number(m[1]), u: m[2] as AmountUnit }]
}))

/** A sensible home portion for one person. */
const PER_PERSON = parse(`
  eggs=2 canned-tomatoes=0.5can onion=0.5 bell-pepper=0.5 garlic=1clove feta=40g bread=2slice herbs=0.5handful butter=0.5tbsp
  cheese=50g green-onion=1 mushrooms=100g spinach=40g tomatoes=1 deli-turkey=60g cucumber=1 mayo=1tbsp pickles=1 lettuce=50g
  tortillas=2 bacon=50g salsa=2tbsp avocado=0.5 pita=1 eggplant=0.5 tahini=2tbsp hummus=2tbsp lemon=0.5 olives=30g lentils=75g
  rice=75g yogurt=3tbsp chicken-breast=180g breadcrumbs=40g potatoes=250g pasta=100g tomato-sauce=120g parmesan=15g cream=100ml
  pesto=2tbsp milk=120ml ptitim=80g carrots=1 zucchini=1 ground-beef=150g shrimp=150g instant-ramen=1 frozen-veg=120g
  soy-sauce=1.5tbsp noodles=90g tofu=150g ginger=1tsp frozen-dumplings=8 chickpeas=0.5can coconut-milk=0.5can chicken-thighs=200g
  broccoli=150g black-beans=0.5can corn=0.25can quinoa=70g broth=300ml salmon=160g tuna-can=1can bagels=1 cream-cheese=2tbsp
  mozzarella=80g buns=1 ketchup=1tbsp sausages=2 tortilla-chips=80g cottage-cheese=100g sweet-potato=250g steak=220g oats=50g
  berries=60g honey=1tbsp peanut-butter=1.5tbsp banana=1 granola=50g nuts=20g cereal=45g flour=60g sugar=1tbsp protein-powder=30g
  frozen-fruit=150g crackers=6 apple=1 chocolate=20g ice-cream=120g frozen-pizza=0.5 frozen-chicken-schnitzel=2 frozen-fries=150g
  finger-rolls=2 chicken-nuggets=6 couscous=70g labneh=3tbsp silan=1tbsp semolina=3tbsp corn-schnitzel=2 soy-schnitzel=2
  frozen-burekas=3 malawach=1 white-fish=180g cabbage=100g
`)

/** Where an ingredient plays a different part than usual (an egg that only binds, yogurt that is the meal). */
const IN_MEAL: Record<string, Record<string, Amount>> = {
  schnitzel: parse('eggs=0.5'),
  meatballs: parse('eggs=0.5 breadcrumbs=20g rice=60g'),
  carbonara: parse('eggs=1.5 parmesan=30g'),
  'fried-rice': parse('eggs=1'),
  'stir-fry-noodles': parse('eggs=1 chicken-breast=120g tofu=100g'),
  'instant-ramen-upgrade': parse('eggs=1 frozen-veg=60g soy-sauce=1tsp'),
  sabich: parse('eggs=1 pickles=2'),
  'hummus-plate': parse('hummus=150g eggs=1 pita=1.5'),
  'avocado-toast': parse('eggs=1'),
  pancakes: parse('flour=65g eggs=0.5 milk=120ml sugar=0.5tbsp'),
  'french-toast': parse('eggs=1 milk=60ml bread=2slice'),
  'zucchini-fritters': parse('eggs=1 zucchini=1.5 flour=30g'),
  'mug-cake': parse('flour=4tbsp sugar=3tbsp milk=3tbsp eggs=0.5'),
  'yogurt-bowl': parse('yogurt=200g'),
  'fruit-smoothie': parse('yogurt=150g'),
  'protein-smoothie': parse('milk=250ml frozen-fruit=80g oats=20g'),
  oatmeal: parse('milk=200ml'),
  'overnight-oats': parse('milk=100ml'),
  cereal: parse('milk=180ml'),
  'semolina-porridge': parse('milk=250ml'),
  'mac-and-cheese': parse('cheese=80g milk=80ml'),
  'mushroom-risotto': parse('broth=350ml parmesan=25g'),
  'israeli-salad': parse('tomatoes=1.5 onion=0.25'),
  'greek-salad': parse('feta=70g tomatoes=1.5'),
  caprese: parse('tomatoes=1.5 mozzarella=125g'),
  'pita-pizza': parse('tomato-sauce=50g mozzarella=70g'),
  'tomato-soup': parse('canned-tomatoes=1can broth=150ml cream=30ml bread=1slice'),
  'lentil-soup': parse('broth=350ml'),
  'cabbage-salad': parse('cabbage=150g'),
  'nice-cream': parse('banana=1.5'),
  'chicken-soup': parse('noodles=40g potatoes=120g carrots=1.5'),
  'chicken-tray-bake': parse('carrots=1 onion=0.5'),
  'couscous-veg': parse('potatoes=100g chickpeas=0.25can'),
  'vegetable-soup': parse('potatoes=120g carrots=1.5 sweet-potato=80g'),
  'orange-soup': parse('sweet-potato=200g carrots=1.5 coconut-milk=0.25can cream=40ml'),
  'burrito-bowl': parse('chicken-breast=120g'),
  quesadilla: parse('cheese=80g chicken-breast=80g black-beans=0.25can'),
  nachos: parse('cheese=60g black-beans=0.25can'),
  shakshuka: parse('bell-pepper=0.5 canned-tomatoes=0.75can'),
  'chicken-stir-fry-rice': parse('chicken-breast=160g'),
}

/** How much of an ingredient a meal needs. Unknown for custom meals' typed-in ingredients. */
export function amountFor(meal: Meal, key: string, servings: number): Amount | null {
  const a = IN_MEAL[meal.id]?.[key] ?? PER_PERSON[key]
  if (!a) return null
  const raw = a.q * servings
  const step = a.u === 'g' || a.u === 'ml' ? (raw >= 100 ? 10 : 5) : raw >= 4 ? 1 : 0.5
  return { q: Math.max(step, Math.round(raw / step) * step), u: a.u }
}

const EN: Record<AmountUnit, [string, string]> = {
  g: ['g', 'g'], ml: ['ml', 'ml'], '': ['', ''], tbsp: ['tbsp', 'tbsp'], tsp: ['tsp', 'tsp'], clove: ['clove', 'cloves'],
  slice: ['slice', 'slices'], can: ['can', 'cans'], handful: ['handful', 'handfuls'],
}
const HE: Record<AmountUnit, [string, string]> = {
  g: ['גר׳', 'גר׳'], ml: ['מ"ל', 'מ"ל'], '': ['', ''], tbsp: ['כף', 'כפות'], tsp: ['כפית', 'כפיות'], clove: ['שן', 'שיניים'],
  slice: ['פרוסה', 'פרוסות'], can: ['קופסה', 'קופסאות'], handful: ['חופן', 'חופנים'],
}

export function formatAmount(a: Amount, lang: 'en' | 'he'): string {
  const whole = Math.floor(a.q)
  const n = a.q % 1 === 0.5 ? `${whole || ''}½` : String(a.q)
  const unit = (lang === 'he' ? HE : EN)[a.u][a.q > 1 ? 1 : 0]
  return unit ? `${n} ${unit}` : n
}

/** The same amount in the unit the kitchen counts this item in; null when the two can't be compared. */
export function amountInStock(a: Amount | null, unit: string | null | undefined): number | null {
  if (!a) return null
  const u = unit ?? 'unit'
  if (a.u === 'g' || a.u === 'ml') {
    if (u === a.u) return a.q
    if ((a.u === 'g' && u === 'kg') || (a.u === 'ml' && u === 'l')) return a.q / 1000
    return null
  }
  if ((a.u === '' || a.u === 'can') && u === 'unit') return Math.ceil(a.q)
  return null
}
