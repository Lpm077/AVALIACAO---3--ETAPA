export type Food = { id: string; name: string; grams: number; kcalPer100g: number };
export type Meal = { id: string; title: string; date: string; foods: Food[]; photoUri?: string };
export type Screen = 'home' | 'editor' | 'foods';
