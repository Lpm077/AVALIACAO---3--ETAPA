import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useIsFocused, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MealCard } from './src/components/MealCard';
import { FoodChip } from './src/components/FoodChip';
import { mealCalories, starterFoods, type FoodOption } from './src/data/foods';
import type { Food, Meal, Screen } from './src/types';
import { mealDraft, returnToMealEditor, setReturnToMealEditor } from './src/draft';

const STORE = '@prato-do-dia/meals';
const FOODS_STORE = '@prato-do-dia/custom-foods';
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function App() {
  const router = useRouter();
  const pathname = usePathname();
  const isFocused = useIsFocused();
  const [meals, setMeals] = useState<Meal[]>([]);
  const screen: Screen = pathname === '/meal' ? 'editor' : pathname === '/foods' ? 'foods' : 'home';
  const setScreen = (next: Screen) => router.navigate(next === 'editor' ? '/meal' : next === 'foods' ? '/foods' : '/');
  const foodsReturnScreen: Screen = returnToMealEditor ? 'editor' : 'home';
  const [editing, setEditing] = useState<Meal | null>(mealDraft.editing);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitleState] = useState(mealDraft.title);
  const setTitle = (value: string) => { mealDraft.title = value; setTitleState(value); };
  const [foods, setFoodsState] = useState<Food[]>(mealDraft.foods);
  const setFoods: Dispatch<SetStateAction<Food[]>> = (action) => setFoodsState((previous) => { const next = typeof action === 'function' ? action(previous) : action; mealDraft.foods = next; return next; });
  const [photoUri, setPhotoUriState] = useState<string | undefined>(mealDraft.photoUri);
  const setPhotoUri = (value: string | undefined) => { mealDraft.photoUri = value; setPhotoUriState(value); };
  const [foodOptions, setFoodOptions] = useState<FoodOption[]>(starterFoods);
  const [foodName, setFoodName] = useState('');
  const [foodKcal, setFoodKcal] = useState('');
  const [cameraVisible, setCameraVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoaded(false);
    setEditing(mealDraft.editing);
    setTitleState(mealDraft.title);
    setFoodsState(mealDraft.foods);
    setPhotoUriState(mealDraft.photoUri);
    Promise.all([AsyncStorage.getItem(STORE), AsyncStorage.getItem(FOODS_STORE)]).then(([rawMeals, rawFoods]) => {
      if (!active) return;
      if (rawMeals) setMeals(JSON.parse(rawMeals) as Meal[]);
      if (rawFoods) setFoodOptions([...starterFoods, ...(JSON.parse(rawFoods) as FoodOption[])]);
    }).catch(() => { if (active) Alert.alert('Aviso', 'Não foi possível recuperar os dados salvos.'); }).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []));
  useEffect(() => { if (loaded && isFocused) AsyncStorage.setItem(STORE, JSON.stringify(meals)).catch(() => Alert.alert('Erro', 'Não foi possível salvar as alterações.')); }, [meals, loaded, isFocused]);
  useEffect(() => { if (loaded && isFocused) AsyncStorage.setItem(FOODS_STORE, JSON.stringify(foodOptions.filter((food) => !starterFoods.some((starter) => starter.name === food.name)))).catch(() => Alert.alert('Erro', 'Não foi possível salvar os alimentos cadastrados.')); }, [foodOptions, loaded, isFocused]);
  const todayTotal = useMemo(() => meals.filter((m) => new Date(m.date).toDateString() === new Date().toDateString()).reduce((total, m) => total + mealCalories(m.foods), 0), [meals]);

  function startNew() { setReturnToMealEditor(false); mealDraft.editing = null; setEditing(null); setTitle(''); setFoods([]); setPhotoUri(undefined); setCameraVisible(false); setScreen('editor'); }
  function startEdit(meal: Meal) { mealDraft.editing = meal; setEditing(meal); setTitle(meal.title); setFoods(meal.foods); setPhotoUri(meal.photoUri); setCameraVisible(false); setScreen('editor'); }
  async function saveMeal() {
    if (!title.trim()) return Alert.alert('Falta o nome', 'Dê um nome para esta refeição.');
    if (!foods.length) return Alert.alert('Adicione alimentos', 'Inclua pelo menos um alimento e sua porção.');
    const next: Meal = { id: editing?.id ?? uid(), title: title.trim(), date: editing?.date ?? new Date().toISOString(), foods, photoUri };
    const updated = editing ? meals.map((meal) => meal.id === editing.id ? next : meal) : [next, ...meals];
    try { await AsyncStorage.setItem(STORE, JSON.stringify(updated)); }
    catch { return Alert.alert('Erro ao salvar', 'Não foi possível guardar a refeição. Tente novamente.'); }
    setMeals(updated); mealDraft.editing = null; mealDraft.title = ''; mealDraft.foods = []; mealDraft.photoUri = undefined; setReturnToMealEditor(false); setScreen('home');
  }
  function deleteMeal(id: string) { Alert.alert('Excluir refeição?', 'Essa ação não pode ser desfeita.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: () => setMeals((prev) => prev.filter((m) => m.id !== id)) }]); }
  function addFood(option: FoodOption) { setFoods((prev) => [...prev, { ...option, id: uid(), grams: 100 }]); }
  async function openCamera() { if (!permission?.granted) { const result = await requestPermission(); if (!result.granted) return Alert.alert('Permissão necessária', 'Autorize o acesso à câmera nas configurações para fotografar a refeição.'); } setCameraVisible(true); }
  async function takePhoto() { try { const photo = await camera.current?.takePictureAsync({ quality: 0.55, base64: true }); if (photo?.uri) { setPhotoUri(photo.base64 ? `data:image/jpeg;base64,${photo.base64}` : photo.uri); setCameraVisible(false); } } catch { Alert.alert('Câmera indisponível', 'Não foi possível capturar a foto neste dispositivo.'); } }

  return <SafeAreaView style={styles.safe}><StatusBar style="dark" />
    <View style={styles.header}><View><Text style={styles.brand}>PRATO DO DIA</Text><Text style={styles.tagline}>Um olhar gentil sobre sua alimentação</Text></View><Text style={styles.brandIcon}>✳</Text></View>
    {screen === 'home' && <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}><Text style={styles.eyebrow}>SEU RESUMO DE HOJE</Text><Text style={styles.heroNumber}>{todayTotal}<Text style={styles.heroUnit}> kcal</Text></Text><Text style={styles.heroCaption}>estimadas nas refeições registradas</Text><View style={styles.heroLine} /><Text style={styles.heroFoot}>{meals.filter((m) => new Date(m.date).toDateString() === new Date().toDateString()).length} refeições registradas hoje</Text></View>
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Suas refeições</Text><Pressable onPress={() => { setReturnToMealEditor(false); setScreen('foods'); }}><Text style={styles.link}>Meus alimentos</Text></Pressable></View>
      {!meals.length && <View style={styles.empty}><Text style={styles.emptyIcon}>🥗</Text><Text style={styles.emptyTitle}>Seu diário começa aqui</Text><Text style={styles.emptyText}>Registre uma refeição para acompanhar os alimentos e uma estimativa das calorias.</Text></View>}
      <FlatList data={meals} scrollEnabled={false} keyExtractor={(item) => item.id} renderItem={({ item }) => <MealCard meal={item} onPress={() => startEdit(item)} onDelete={() => deleteMeal(item.id)} />} />
      <Pressable style={styles.primary} onPress={startNew}><Text style={styles.primaryText}>＋  Registrar refeição</Text></Pressable>
      <Text style={styles.disclaimer}>As calorias são estimativas com base nos alimentos e porções informados.</Text>
    </ScrollView>}

    {screen === 'editor' && <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => { setScreen('home'); setCameraVisible(false); }}><Text style={styles.back}>‹  Voltar ao diário</Text></Pressable><Text style={styles.pageTitle}>{editing ? 'Editar refeição' : 'Nova refeição'}</Text>
      <Text style={styles.label}>Nome da refeição</Text><TextInput value={title} onChangeText={setTitle} placeholder="Ex.: Almoço" placeholderTextColor="#a6aaa1" style={styles.input} />
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Alimentos e porções</Text><Text style={styles.link}>{mealCalories(foods)} kcal</Text></View>
      {foods.map((food) => <View key={food.id} style={styles.foodRow}><View style={{ flex: 1 }}><Text style={styles.foodName}>{food.name}</Text><Text style={styles.foodKcal}>{food.kcalPer100g} kcal / 100 g</Text></View><TextInput value={String(food.grams)} keyboardType="decimal-pad" onChangeText={(v) => setFoods((prev) => prev.map((f) => f.id === food.id ? { ...f, grams: Number(v.replace(',', '.')) || 0 } : f))} style={styles.grams} /><Text style={styles.gramUnit}>g</Text><Pressable onPress={() => setFoods((prev) => prev.filter((f) => f.id !== food.id))}><Text style={styles.remove}>×</Text></Pressable></View>)}
      <Text style={styles.label}>Adicionar da lista</Text><View style={styles.chips}>{foodOptions.map((item, index) => <FoodChip key={`${item.name}-${index}`} food={item} onPress={addFood} />)}</View>
      <Pressable style={styles.secondary} onPress={() => { setReturnToMealEditor(true); setScreen('foods'); }}><Text style={styles.secondaryText}>＋ Cadastrar um alimento</Text></Pressable>
      <Text style={styles.label}>Foto do prato</Text>{cameraVisible ? <View style={styles.cameraWrap}><CameraView ref={camera} style={styles.camera} facing="back" /><Pressable style={styles.capture} onPress={takePhoto}><Text style={styles.captureText}>Tirar foto</Text></Pressable></View> : <View style={styles.photoBox}>{photoUri ? <Image source={{ uri: photoUri }} style={styles.preview} /> : <Text style={styles.photoHint}>Adicione uma foto para guardar junto desta refeição</Text>}<Pressable style={styles.secondary} onPress={openCamera}><Text style={styles.secondaryText}>📷  {photoUri ? 'Tirar outra foto' : 'Abrir câmera'}</Text></Pressable></View>}
      <Pressable style={styles.primary} onPress={saveMeal}><Text style={styles.primaryText}>{editing ? 'Salvar alterações' : 'Salvar refeição'}</Text></Pressable>
    </ScrollView></KeyboardAvoidingView>}

    {screen === 'foods' && <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><Pressable onPress={() => setScreen(foodsReturnScreen)}><Text style={styles.back}>‹  Voltar</Text></Pressable><Text style={styles.pageTitle}>Meus alimentos</Text><Text style={styles.helper}>Cadastre alimentos que não encontrou na lista. Informe as calorias por 100 g conforme o rótulo ou uma fonte de sua confiança.</Text><Text style={styles.label}>Nome do alimento</Text><TextInput value={foodName} onChangeText={setFoodName} placeholder="Ex.: Purê de batata" placeholderTextColor="#a6aaa1" style={styles.input} /><Text style={styles.label}>Calorias por 100 g</Text><TextInput value={foodKcal} onChangeText={setFoodKcal} keyboardType="decimal-pad" placeholder="Ex.: 110" placeholderTextColor="#a6aaa1" style={styles.input} /><Pressable style={styles.primary} onPress={async () => { const kcal = Number(foodKcal.replace(',', '.')); if (!foodName.trim() || !Number.isFinite(kcal) || kcal <= 0) return Alert.alert('Confira os campos', 'Informe um nome e calorias maiores que zero.'); const option = { name: foodName.trim(), kcalPer100g: kcal }; const customOptions = [...foodOptions.filter((food) => !starterFoods.some((starter) => starter.name === food.name)), option]; try { await AsyncStorage.setItem(FOODS_STORE, JSON.stringify(customOptions)); } catch { return Alert.alert('Erro ao salvar', 'Não foi possível guardar o alimento. Tente novamente.'); } setFoodOptions([...starterFoods, ...customOptions]); if (foodsReturnScreen === 'editor') setFoods((prev) => [...prev, { ...option, id: uid(), grams: 100 }]); setFoodName(''); setFoodKcal(''); setReturnToMealEditor(false); setScreen(foodsReturnScreen); Alert.alert('Alimento salvo', foodsReturnScreen === 'editor' ? 'Adicionado à refeição e à sua lista.' : 'Agora está disponível na sua lista.'); }}><Text style={styles.primaryText}>Salvar alimento</Text></Pressable><Text style={styles.disclaimer}>Seus alimentos personalizados são salvos neste dispositivo. A lista inicial está incluída no código.</Text></ScrollView>}

    {screen === 'home' && <View style={styles.bottom}><Text style={styles.bottomActive}>◉  Diário</Text><Pressable onPress={() => { setReturnToMealEditor(false); setScreen('foods'); }}><Text style={styles.bottomItem}>◌  Alimentos</Text></Pressable></View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f8f6f0' }, header: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { color: '#41634d', letterSpacing: 2, fontSize: 12, fontWeight: '800' }, tagline: { color: '#9b9d91', fontSize: 12, marginTop: 4 }, brandIcon: { color: '#cf8b52', fontSize: 25 }, content: { paddingHorizontal: 20, paddingBottom: 26 }, hero: { backgroundColor: '#466950', borderRadius: 24, padding: 22, marginTop: 4, marginBottom: 27 }, eyebrow: { color: '#d7e1d5', fontSize: 10, fontWeight: '700', letterSpacing: 1.7 }, heroNumber: { color: '#fffdf7', fontSize: 42, fontWeight: '700', marginTop: 9 }, heroUnit: { fontSize: 18, fontWeight: '500' }, heroCaption: { color: '#d7e1d5', fontSize: 12 }, heroLine: { height: 1, backgroundColor: '#78907d', marginVertical: 16 }, heroFoot: { color: '#f1e8d8', fontSize: 12 }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 3 }, sectionTitle: { color: '#2f4637', fontWeight: '700', fontSize: 18 }, link: { color: '#60816a', fontWeight: '700', fontSize: 12 }, empty: { alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, padding: 24, marginVertical: 6 }, emptyIcon: { fontSize: 30, marginBottom: 8 }, emptyTitle: { color: '#334b3a', fontWeight: '700', fontSize: 16 }, emptyText: { color: '#8a9086', textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 7 }, primary: { backgroundColor: '#cf8b52', borderRadius: 15, paddingVertical: 16, alignItems: 'center', marginTop: 16 }, primaryText: { color: '#fff', fontSize: 15, fontWeight: '700' }, secondary: { borderWidth: 1, borderColor: '#d9dfd4', backgroundColor: '#fff', borderRadius: 13, alignItems: 'center', padding: 13, marginTop: 10 }, secondaryText: { color: '#55715c', fontSize: 13, fontWeight: '700' }, disclaimer: { color: '#a0a196', textAlign: 'center', fontSize: 11, lineHeight: 16, marginTop: 15, marginBottom: 8 }, bottom: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 13, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#efede6' }, bottomActive: { color: '#45684e', fontWeight: '700', fontSize: 13 }, bottomItem: { color: '#92978d', fontWeight: '600', fontSize: 13 }, back: { color: '#66816d', fontSize: 14, fontWeight: '600', marginTop: 6, marginBottom: 15 }, pageTitle: { fontSize: 27, fontWeight: '700', color: '#2e4637', marginBottom: 18 }, label: { color: '#536354', fontWeight: '700', fontSize: 13, marginTop: 15, marginBottom: 8 }, input: { backgroundColor: '#fff', borderColor: '#e5e6df', borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13, color: '#293c30', fontSize: 15 }, foodRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 12, marginBottom: 8 }, foodName: { color: '#35483a', fontWeight: '700', fontSize: 14 }, foodKcal: { color: '#96998f', fontSize: 11, marginTop: 3 }, grams: { backgroundColor: '#f7f6f0', borderRadius: 8, minWidth: 45, textAlign: 'center', padding: 7, color: '#384d3d' }, gramUnit: { color: '#7a8277', marginHorizontal: 5 }, remove: { color: '#a14d3d', fontSize: 21, paddingHorizontal: 4 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { backgroundColor: '#e9efe6', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9 }, chipText: { color: '#4e6c56', fontSize: 12, fontWeight: '600' }, photoBox: { backgroundColor: '#fff', borderRadius: 15, padding: 12, alignItems: 'center' }, photoHint: { color: '#92978d', fontSize: 12, paddingVertical: 13, textAlign: 'center' }, preview: { width: '100%', height: 180, borderRadius: 12 }, cameraWrap: { height: 300, borderRadius: 16, overflow: 'hidden' }, camera: { flex: 1 }, capture: { position: 'absolute', bottom: 14, alignSelf: 'center', backgroundColor: '#cf8b52', borderRadius: 22, paddingHorizontal: 24, paddingVertical: 12 }, captureText: { color: 'white', fontWeight: '700' }, helper: { color: '#858d82', fontSize: 13, lineHeight: 19, marginBottom: 10 } });
