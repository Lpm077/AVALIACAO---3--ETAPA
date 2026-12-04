import { Pressable, StyleSheet, Text } from 'react-native';
import type { FoodOption } from '../data/foods';

type Props = { food: FoodOption; onPress: (food: FoodOption) => void };
export function FoodChip({ food, onPress }: Props) {
  return <Pressable onPress={() => onPress(food)} style={styles.chip}><Text style={styles.text}>＋ {food.name}</Text></Pressable>;
}
const styles = StyleSheet.create({ chip: { backgroundColor: '#e9efe6', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9 }, text: { color: '#4e6c56', fontSize: 12, fontWeight: '600' } });
