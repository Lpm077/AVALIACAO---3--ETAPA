export type FoodOption = { name: string; kcalPer100g: number };
export const starterFoods: FoodOption[] = [
  { name: 'Arroz branco cozido', kcalPer100g: 130 }, { name: 'Feijão carioca cozido', kcalPer100g: 76 },
  { name: 'Peito de frango grelhado', kcalPer100g: 159 }, { name: 'Batata cozida', kcalPer100g: 87 },
  { name: 'Carne bovina grelhada', kcalPer100g: 219 }, { name: 'Ovo cozido', kcalPer100g: 155 },
  { name: 'Alface', kcalPer100g: 15 }, { name: 'Tomate', kcalPer100g: 18 },
  { name: 'Banana', kcalPer100g: 89 }, { name: 'Macarrão cozido', kcalPer100g: 158 },
];
export const mealCalories = (foods: { grams: number; kcalPer100g: number }[]) =>
  Math.round(foods.reduce((sum, food) => sum + food.grams * food.kcalPer100g / 100, 0));
