// Eating out: what fits the meal planned in the menu. Typical restaurant portions, approximate values
// (ranges vary a lot by place: these are for choosing, not for counting precisely).
export type Place = 'pizzeria' | 'trattoria' | 'sushi' | 'bar' | 'fastfood'

export const PLACES: { key: Place; label: string; tip: string }[] = [
  { key: 'pizzeria', label: 'Pizzeria', tip: 'Una pizza intera è già un pasto pieno: semplice (margherita, marinara, verdure) e niente antipasti fritti. Con l\'insalata a parte ti sazi di più.' },
  { key: 'trattoria', label: 'Ristorante', tip: 'Scegli primo O secondo con un contorno di verdure; grigliato, al forno o al pomodoro invece di fritto e panna. Pane: un pezzo.' },
  { key: 'sushi', label: 'Sushi', tip: 'Sashimi e nigiri hanno più proteine; fritti (tempura, uramaki crispy) e salse dolci aggiungono molto. Edamame e miso per iniziare.' },
  { key: 'bar', label: 'Bar / panino', tip: 'Insalatona con una proteina o un panino semplice; attenzione a salse e fritti. Acqua invece di bibite.' },
  { key: 'fastfood', label: 'Fast food', tip: 'Hamburger semplice o pollo grigliato, patatine piccole o insalata, bibita zero.' },
]

export interface Dish { place: Place; name: string; kcal: number; light?: boolean }

export const DISHES: Dish[] = [
  { place: 'pizzeria', name: 'Pizza marinara', kcal: 650 },
  { place: 'pizzeria', name: 'Pizza margherita', kcal: 800 },
  { place: 'pizzeria', name: 'Pizza con verdure grigliate', kcal: 750 },
  { place: 'pizzeria', name: 'Mezza margherita + insalata', kcal: 480, light: true },
  { place: 'pizzeria', name: 'Pizza con prosciutto e funghi', kcal: 900 },
  { place: 'pizzeria', name: 'Calzone', kcal: 1000 },
  { place: 'pizzeria', name: 'Insalatona con tonno', kcal: 420, light: true },
  { place: 'trattoria', name: 'Pasta al pomodoro', kcal: 480 },
  { place: 'trattoria', name: 'Pasta alle vongole', kcal: 520 },
  { place: 'trattoria', name: 'Pasta alla carbonara', kcal: 750 },
  { place: 'trattoria', name: 'Lasagna', kcal: 650 },
  { place: 'trattoria', name: 'Risotto ai funghi', kcal: 560 },
  { place: 'trattoria', name: 'Pollo ai ferri con verdure', kcal: 420, light: true },
  { place: 'trattoria', name: 'Pesce alla griglia con insalata', kcal: 400, light: true },
  { place: 'trattoria', name: 'Tagliata con rucola e grana', kcal: 600 },
  { place: 'trattoria', name: 'Minestrone', kcal: 250, light: true },
  { place: 'trattoria', name: 'Caprese', kcal: 420 },
  { place: 'trattoria', name: 'Tiramisù', kcal: 450 },
  { place: 'sushi', name: 'Sashimi misto (12 pezzi)', kcal: 300, light: true },
  { place: 'sushi', name: 'Nigiri (8 pezzi)', kcal: 400 },
  { place: 'sushi', name: 'Uramaki (8 pezzi)', kcal: 480 },
  { place: 'sushi', name: 'Poke bowl al salmone', kcal: 620 },
  { place: 'sushi', name: 'Tempura di gamberi', kcal: 700 },
  { place: 'sushi', name: 'Edamame', kcal: 150, light: true },
  { place: 'sushi', name: 'Zuppa di miso', kcal: 60, light: true },
  { place: 'bar', name: 'Insalatona con pollo', kcal: 450, light: true },
  { place: 'bar', name: 'Piadina crudo e mozzarella', kcal: 620 },
  { place: 'bar', name: 'Panino al prosciutto', kcal: 450 },
  { place: 'bar', name: 'Tramezzino', kcal: 300 },
  { place: 'bar', name: 'Toast', kcal: 350 },
  { place: 'bar', name: 'Yogurt con frutta', kcal: 200, light: true },
  { place: 'fastfood', name: 'Hamburger semplice', kcal: 260 },
  { place: 'fastfood', name: 'Doppio cheeseburger', kcal: 450 },
  { place: 'fastfood', name: 'Patatine medie', kcal: 330 },
  { place: 'fastfood', name: 'Insalata con pollo grigliato', kcal: 350, light: true },
  { place: 'fastfood', name: 'Wrap al pollo', kcal: 500 },
  { place: 'fastfood', name: 'Crocchette di pollo (6)', kcal: 280 },
]

/** Dishes of that place that fit the planned meal (within +15%), closest to the budget first.
 *  Without a budget: the lighter choices first. */
export function fitDishes(place: Place, budget: number | null): (Dish & { fits: boolean })[] {
  const list = DISHES.filter((d) => d.place === place)
  if (!budget) return [...list].sort((a, b) => a.kcal - b.kcal).map((d) => ({ ...d, fits: true }))
  return list
    .map((d) => ({ ...d, fits: d.kcal <= budget * 1.15 }))
    .sort((a, b) => Number(b.fits) - Number(a.fits) || (a.fits ? Math.abs(budget - a.kcal) - Math.abs(budget - b.kcal) : a.kcal - b.kcal))
}
