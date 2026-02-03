import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useMemo } from 'react';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { getCyclePhase, CyclePhase } from '../utils/cyclePhase';
import { CycleRepository } from '../db/cycles';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

interface FoodItem {
    name: string;
    category: string;
    fodmap: 'low' | 'moderate' | 'high';
    phases: {
        menstrual: 'enjoy' | 'limit' | 'neutral';
        follicular: 'enjoy' | 'limit' | 'neutral';
        ovulation: 'enjoy' | 'limit' | 'neutral';
        luteal: 'enjoy' | 'limit' | 'neutral';
    };
    benefit: string;
    warning?: string;
}

const FOOD_DATABASE: FoodItem[] = [
    // Anti-inflammatory / healing
    { name: 'Salmon', category: 'Protein', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Omega-3s reduce inflammation and cramping' },
    { name: 'Walnuts', category: 'Nuts & Seeds', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Omega-3s and magnesium support hormone balance' },
    { name: 'Ginger', category: 'Herbs & Spices', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Relieves nausea and reduces inflammation' },
    { name: 'Turmeric', category: 'Herbs & Spices', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Powerful anti-inflammatory, reduces pain' },
    { name: 'Dark Chocolate', category: 'Snacks', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Magnesium-rich, satisfies cravings without sugar spikes' },

    // Grains & Carbs
    { name: 'Oats', category: 'Grains', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Soluble fiber supports gentle digestion' },
    { name: 'Rice', category: 'Grains', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Easy to digest, gentle on sensitive gut' },
    { name: 'Sourdough Bread', category: 'Grains', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Fermentation reduces FODMAPs vs regular bread' },
    { name: 'Wheat Bread', category: 'Grains', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'neutral', ovulation: 'neutral', luteal: 'limit' }, benefit: 'Good energy source', warning: 'High in fructans, may cause bloating in luteal phase' },
    { name: 'Sweet Potato', category: 'Vegetables', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Complex carbs and fiber for steady energy' },

    // Fruits
    { name: 'Bananas', category: 'Fruit', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Potassium reduces water retention and cramping' },
    { name: 'Blueberries', category: 'Fruit', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Antioxidants and low FODMAP' },
    { name: 'Strawberries', category: 'Fruit', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Vitamin C supports iron absorption' },
    { name: 'Oranges', category: 'Fruit', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Vitamin C and hydration' },
    { name: 'Apples', category: 'Fruit', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'limit' }, benefit: 'Good fiber source', warning: 'High in polyols, may cause bloating in luteal phase' },
    { name: 'Watermelon', category: 'Fruit', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'limit' }, benefit: 'Hydrating', warning: 'High in fructose, may worsen bloating' },

    // Vegetables
    { name: 'Spinach', category: 'Vegetables', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Iron and magnesium, essential during period' },
    { name: 'Kale', category: 'Vegetables', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Calcium-rich, supports bone health' },
    { name: 'Carrots', category: 'Vegetables', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Beta-carotene and gentle fiber' },
    { name: 'Onions', category: 'Vegetables', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'neutral', ovulation: 'neutral', luteal: 'limit' }, benefit: 'Prebiotic fiber', warning: 'High in fructans — major bloating trigger in luteal phase' },
    { name: 'Garlic', category: 'Vegetables', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'neutral', ovulation: 'neutral', luteal: 'limit' }, benefit: 'Immune support', warning: 'High in fructans, use garlic-infused oil instead' },
    { name: 'Broccoli', category: 'Vegetables', fodmap: 'moderate', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'neutral' }, benefit: 'Supports estrogen metabolism', warning: 'Can cause gas — eat cooked, not raw, in sensitive phases' },

    // Proteins
    { name: 'Eggs', category: 'Protein', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Complete protein, easy to digest' },
    { name: 'Chicken', category: 'Protein', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Lean protein for energy and recovery' },
    { name: 'Tofu (Firm)', category: 'Protein', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Plant protein, low FODMAP alternative to beans' },
    { name: 'Beans & Lentils', category: 'Protein', fodmap: 'high', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'limit' }, benefit: 'Iron and fiber', warning: 'High in galactans, causes gas especially in luteal phase' },

    // Dairy
    { name: 'Yogurt (Natural)', category: 'Dairy', fodmap: 'low', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Probiotics support gut health and calcium intake' },
    { name: 'Kefir', category: 'Dairy', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Probiotics for gut microbiome balance' },
    { name: 'Milk (Cow)', category: 'Dairy', fodmap: 'high', phases: { menstrual: 'limit', follicular: 'neutral', ovulation: 'neutral', luteal: 'limit' }, benefit: 'Calcium source', warning: 'Lactose can worsen bloating, try lactose-free' },
    { name: 'Hard Cheese', category: 'Dairy', fodmap: 'low', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'neutral' }, benefit: 'Calcium with minimal lactose' },

    // Seeds
    { name: 'Chia Seeds', category: 'Nuts & Seeds', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Omega-3s and soluble fiber for gentle digestion' },
    { name: 'Pumpkin Seeds', category: 'Nuts & Seeds', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Magnesium-rich, reduces cramps and water retention' },
    { name: 'Flax Seeds', category: 'Nuts & Seeds', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Lignans help balance estrogen levels' },

    // Beverages
    { name: 'Ginger Tea', category: 'Beverages', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Soothes nausea, reduces inflammation' },
    { name: 'Peppermint Tea', category: 'Beverages', fodmap: 'low', phases: { menstrual: 'enjoy', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Relaxes gut muscles, eases bloating' },
    { name: 'Coffee', category: 'Beverages', fodmap: 'low', phases: { menstrual: 'limit', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'limit' }, benefit: 'Energy boost', warning: 'Worsens cramps during period, increases anxiety in luteal phase' },
    { name: 'Green Tea', category: 'Beverages', fodmap: 'low', phases: { menstrual: 'neutral', follicular: 'enjoy', ovulation: 'enjoy', luteal: 'enjoy' }, benefit: 'Lower caffeine, antioxidants, gentler on gut than coffee' },
    { name: 'Alcohol', category: 'Beverages', fodmap: 'low', phases: { menstrual: 'limit', follicular: 'neutral', ovulation: 'neutral', luteal: 'limit' }, benefit: 'Social enjoyment', warning: 'Inflammatory, worsens cramps, depletes magnesium, disrupts sleep' },
];

const CATEGORIES = ['All', ...Array.from(new Set(FOOD_DATABASE.map(f => f.category)))];
const FODMAP_COLORS = { low: Colors.recovery, moderate: Colors.warning, high: Colors.strain };
const PHASE_COLORS = { enjoy: Colors.recovery, limit: Colors.strain, neutral: Colors.textTertiary };
const PHASE_LABELS = { enjoy: 'Enjoy', limit: 'Limit', neutral: 'OK' };

export default function FoodGuideScreen() {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [currentPhase, setCurrentPhase] = useState<CyclePhase>('unknown');
    const [filterMode, setFilterMode] = useState<'all' | 'enjoy' | 'limit'>('all');

    useFocusEffect(
        useCallback(() => {
            (async () => {
                const cycle = await CycleRepository.getCurrentCycle() || (await CycleRepository.getRecentCycles(1))[0] || null;
                const phaseInfo = getCyclePhase(cycle);
                setCurrentPhase(phaseInfo.phase);
            })();
        }, [])
    );

    const filteredFoods = useMemo(() => {
        let foods = FOOD_DATABASE;

        if (search) {
            const q = search.toLowerCase();
            foods = foods.filter(f => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q) || f.benefit.toLowerCase().includes(q));
        }

        if (selectedCategory !== 'All') {
            foods = foods.filter(f => f.category === selectedCategory);
        }

        if (filterMode !== 'all' && currentPhase !== 'unknown') {
            foods = foods.filter(f => f.phases[currentPhase] === filterMode);
        }

        return foods;
    }, [search, selectedCategory, filterMode, currentPhase]);

    const getPhaseRating = (food: FoodItem): 'enjoy' | 'limit' | 'neutral' | null => {
        if (currentPhase === 'unknown') return null;
        return food.phases[currentPhase];
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>Food Guide</Text>
                <Text style={styles.subtitle}>
                    {currentPhase !== 'unknown'
                        ? `Showing recommendations for your ${currentPhase} phase`
                        : 'Start tracking your cycle for personalized guidance'}
                </Text>

                {/* Search */}
                <View style={styles.searchContainer}>
                    <Ionicons name="search" size={20} color={Colors.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search specific foods..."
                        placeholderTextColor={Colors.textTertiary}
                        value={search}
                        onChangeText={setSearch}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <Ionicons name="close-circle" size={20} color={Colors.textTertiary} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Filter chips */}
                {currentPhase !== 'unknown' && (
                    <View style={styles.filterRow}>
                        {(['all', 'enjoy', 'limit'] as const).map(mode => (
                            <TouchableOpacity
                                key={mode}
                                style={[styles.filterChip, filterMode === mode && styles.filterChipActive]}
                                onPress={() => setFilterMode(mode)}
                            >
                                <Text style={[styles.filterChipText, filterMode === mode && styles.filterChipTextActive]}>
                                    {mode === 'all' ? 'All Foods' : mode === 'enjoy' ? 'Best for Now' : 'Limit/Moderate'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Category chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                    {CATEGORIES.map(cat => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]}
                            onPress={() => setSelectedCategory(cat)}
                        >
                            <Text style={[styles.categoryChipText, selectedCategory === cat && styles.categoryChipTextActive]}>
                                {cat}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Results count */}
                <Text style={styles.resultCount}>{filteredFoods.length} foods</Text>

                {/* Food list */}
                {filteredFoods.map((food, index) => {
                    const phaseRating = getPhaseRating(food);
                    return (
                        <View key={index} style={styles.foodCard}>
                            <View style={styles.foodHeader}>
                                <View style={styles.foodNameRow}>
                                    <Text style={styles.foodName}>{food.name}</Text>
                                    {phaseRating && (
                                        <View style={[styles.phaseBadge, { backgroundColor: PHASE_COLORS[phaseRating] + '20' }]}>
                                            <Text style={[styles.phaseBadgeText, { color: PHASE_COLORS[phaseRating] }]}>
                                                {PHASE_LABELS[phaseRating]}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.foodMeta}>
                                    <Text style={styles.categoryLabel}>{food.category}</Text>
                                    <View style={[styles.fodmapBadge, { backgroundColor: FODMAP_COLORS[food.fodmap] + '20' }]}>
                                        <Text style={[styles.fodmapText, { color: FODMAP_COLORS[food.fodmap] }]}>
                                            {food.fodmap.toUpperCase()} FODMAP
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <Text style={styles.benefitText}>{food.benefit}</Text>
                            {food.warning && (
                                <View style={styles.warningRow}>
                                    <Ionicons name="warning" size={14} color={Colors.warning} />
                                    <Text style={styles.warningText}>{food.warning}</Text>
                                </View>
                            )}
                            {/* Phase dots */}
                            <View style={styles.phaseDots}>
                                {(['menstrual', 'follicular', 'ovulation', 'luteal'] as const).map(phase => (
                                    <View key={phase} style={styles.phaseIndicator}>
                                        <View style={[styles.phaseDot, {
                                            backgroundColor: PHASE_COLORS[food.phases[phase]],
                                            opacity: currentPhase === phase ? 1 : 0.4,
                                        }]} />
                                        <Text style={[styles.phaseLabel, currentPhase === phase && styles.phaseLabelActive]}>
                                            {phase.slice(0, 3).toUpperCase()}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    );
                })}

                {filteredFoods.length === 0 && (
                    <View style={styles.emptyState}>
                        <Ionicons name="search-outline" size={48} color={Colors.textTertiary} />
                        <Text style={styles.emptyTitle}>No foods found</Text>
                        <Text style={styles.emptyText}>Try a different search term or category</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scrollContent: { padding: Spacing.lg, paddingBottom: 100 },
    title: { ...Typography.title, marginBottom: Spacing.xs },
    subtitle: { ...Typography.body, fontSize: 14, color: Colors.textSecondary, marginBottom: Spacing.lg },
    searchContainer: {
        flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
        backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.lg,
        padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md,
    },
    searchInput: { flex: 1, fontSize: 16, color: Colors.textPrimary },
    filterRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
    filterChip: {
        paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.full, backgroundColor: Colors.cardBackground,
        borderWidth: 1, borderColor: Colors.border,
    },
    filterChipActive: { backgroundColor: Colors.recovery, borderColor: Colors.recovery },
    filterChipText: { ...Typography.caption, fontSize: 12, color: Colors.textSecondary },
    filterChipTextActive: { color: Colors.background },
    categoryScroll: { marginBottom: Spacing.md },
    categoryChip: {
        paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.full, backgroundColor: Colors.surface,
        marginRight: Spacing.sm,
    },
    categoryChipActive: { backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.recovery },
    categoryChipText: { ...Typography.body, fontSize: 13, color: Colors.textSecondary },
    categoryChipTextActive: { color: Colors.recovery, fontWeight: '600' },
    resultCount: { ...Typography.caption, fontSize: 11, marginBottom: Spacing.md },
    foodCard: {
        backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.lg,
        padding: Spacing.lg, marginBottom: Spacing.md,
        borderWidth: 1, borderColor: Colors.border,
    },
    foodHeader: { marginBottom: Spacing.sm },
    foodNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xs },
    foodName: { ...Typography.body, fontSize: 16, fontWeight: '600', color: Colors.textPrimary },
    phaseBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.sm },
    phaseBadgeText: { fontSize: 11, fontWeight: '700' },
    foodMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    categoryLabel: { ...Typography.caption, fontSize: 11 },
    fodmapBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.sm },
    fodmapText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
    benefitText: { ...Typography.body, fontSize: 13, lineHeight: 18, color: Colors.textSecondary, marginBottom: Spacing.sm },
    warningRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs, marginBottom: Spacing.sm },
    warningText: { ...Typography.body, fontSize: 12, lineHeight: 16, color: Colors.warning, flex: 1 },
    phaseDots: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.xs },
    phaseIndicator: { alignItems: 'center', gap: 2 },
    phaseDot: { width: 8, height: 8, borderRadius: 4 },
    phaseLabel: { ...Typography.caption, fontSize: 9, color: Colors.textTertiary },
    phaseLabelActive: { color: Colors.textPrimary, fontWeight: '700' },
    emptyState: { alignItems: 'center', paddingVertical: Spacing.xl * 2 },
    emptyTitle: { ...Typography.body, fontSize: 18, fontWeight: '600', color: Colors.textPrimary, marginTop: Spacing.md },
    emptyText: { ...Typography.body, fontSize: 14, color: Colors.textSecondary, marginTop: Spacing.xs },
});
