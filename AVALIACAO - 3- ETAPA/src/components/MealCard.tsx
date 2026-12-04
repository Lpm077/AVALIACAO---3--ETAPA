import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Meal } from '../types';
import { mealCalories } from '../data/foods';

type Props = { meal: Meal; onPress: () => void; onDelete: () => void };
export function MealCard({ meal, onPress, onDelete }: Props) {
  return <Pressable onPress={onPress} style={styles.card}>
    {meal.photoUri ? <Image source={{ uri: meal.photoUri }} style={styles.photo} /> : <View style={styles.photoPlaceholder}><Text>🍽️</Text></View>}
    <View style={styles.info}><Text style={styles.title}>{meal.title}</Text><Text style={styles.sub}>{new Date(meal.date).toLocaleDateString('pt-BR')} · {meal.foods.length} alimentos</Text><Text style={styles.kcal}>{mealCalories(meal.foods)} kcal estimadas</Text></View>
    <Pressable accessibilityLabel="Excluir refeição" onPress={onDelete} hitSlop={10} style={styles.delete}><Text style={{ color: '#a14d3d', fontSize: 18 }}>×</Text></Pressable>
  </Pressable>;
}
const styles = StyleSheet.create({ card: { backgroundColor: '#fff', borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 11 }, photo: { width: 62, height: 62, borderRadius: 13 }, photoPlaceholder: { width: 62, height: 62, borderRadius: 13, backgroundColor: '#f2eadc', alignItems: 'center', justifyContent: 'center', fontSize: 24 }, info: { flex: 1 }, title: { color: '#263d32', fontSize: 16, fontWeight: '700' }, sub: { color: '#858c83', fontSize: 12, marginTop: 4 }, kcal: { color: '#50745c', fontSize: 13, fontWeight: '600', marginTop: 6 }, delete: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' } });
