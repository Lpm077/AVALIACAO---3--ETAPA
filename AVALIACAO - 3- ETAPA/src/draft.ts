import type { Food, Meal } from './types';

export const mealDraft: { editing: Meal | null; title: string; foods: Food[]; photoUri?: string } = {
  editing: null,
  title: '',
  foods: [],
};
export let returnToMealEditor = false;
export function setReturnToMealEditor(value: boolean) { returnToMealEditor = value; }
