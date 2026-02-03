import { StyleSheet, View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { FoodRepository } from '../db/food';
import { SymptomRepository } from '../db/symptoms';
import { CycleRepository } from '../db/cycles';
import { getCyclePhase, CyclePhase } from '../utils/cyclePhase';
import { Cycle } from '../types';

interface TriggerFood {
    name: string;
    phase: CyclePhase;
    totalCount: number;
    symptomCount: number;
    score: number; // percentage 0-100
}

const PAST_DAYS_TO_ANALYZE = 90;

export default function TrendsScreen() {
    const [loading, setLoading] = useState(true);
    const [triggerFoods, setTriggerFoods] = useState<Record<CyclePhase, TriggerFood[]>>({
        menstrual: [],
        follicular: [],
        ovulation: [],
        luteal: [],
        unknown: []
    });
    const [isEmpty, setIsEmpty] = useState(false);

    // NEW: Phase filtering
    const [currentPhaseFilter, setCurrentPhaseFilter] = useState<CyclePhase>('menstrual');
    const [currentPhaseInfo, setCurrentPhaseInfo] = useState<any>(null);

    useFocusEffect(
        useCallback(() => {
            analyzeData();
        }, [])
    );

    const analyzeData = async () => {
        setLoading(true);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - PAST_DAYS_TO_ANALYZE);

        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];

        const [foods, symptoms, cycles, currentCycle] = await Promise.all([
            FoodRepository.getFoodInRange(startStr, endStr),
            SymptomRepository.getSymptomsInRange(startStr, endStr),
            CycleRepository.getRecentCycles(6),
            CycleRepository.getCurrentCycle()
        ]);

        // Determine current phase to set default tab
        let cycleForPhase = currentCycle;
        if (!cycleForPhase && cycles.length > 0) cycleForPhase = cycles[0];
        const phaseInfo = getCyclePhase(cycleForPhase);
        setCurrentPhaseInfo(phaseInfo);

        // Only override filter on initial load (if we want to force current phase)
        // or just let user navigate. 
        // Let's force it once when we find it, if we haven't touched it? 
        // Better: We just set it. 
        if (phaseInfo.phase !== 'unknown') {
            // We use a small hack to only set it if loading is true (first load)
            // But we already set loading=true at start of function. 
            // So this will reset tab on every refresh. That's probably fine/desired.
            setCurrentPhaseFilter(phaseInfo.phase);
        }

        if (foods.length < 5) {
            setIsEmpty(true);
            setLoading(false);
            return;
        }

        setIsEmpty(false);

        const symptomDates = new Set(symptoms.map(s => s.date));
        const stats: Record<string, { total: number; withSymptom: number; phase: CyclePhase }> = {};

        // Filter out bad food names
        const invalidTerms = ['error analyzing', 'could not identify', 'failed to', 'undefined', 'null'];

        for (const food of foods) {
            const date = new Date(food.date);
            let name = (food.description_user || food.description_ai?.split(',')[0] || 'Meal').trim().toLowerCase();

            // Validation
            if (name.length < 3 || invalidTerms.some(term => name.includes(term))) {
                continue;
            }

            // Determine phase for this historical date
            let activeCycle: Cycle | null = null;
            for (const c of cycles) {
                if (c.start_date <= food.date) {
                    activeCycle = c;
                    break;
                }
            }

            let phase: CyclePhase = 'unknown';
            if (activeCycle) {
                const cycleStart = new Date(activeCycle.start_date);
                const dayOfCycle = Math.floor((date.getTime() - cycleStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

                if (dayOfCycle >= 1 && dayOfCycle <= 5) phase = 'menstrual';
                else if (dayOfCycle >= 6 && dayOfCycle <= 13) phase = 'follicular';
                else if (dayOfCycle === 14) phase = 'ovulation';
                else if (dayOfCycle >= 15) phase = 'luteal';
            }

            const key = `${phase}:${name}`;
            if (!stats[key]) {
                stats[key] = { total: 0, withSymptom: 0, phase };
            }
            stats[key].total++;
            if (symptomDates.has(food.date)) {
                stats[key].withSymptom++;
            }
        }

        const results: Record<CyclePhase, TriggerFood[]> = {
            menstrual: [],
            follicular: [],
            ovulation: [],
            luteal: [],
            unknown: []
        };

        Object.entries(stats).forEach(([key, stat]) => {
            const name = key.split(':')[1];
            // NEW THRESHOLD: Must appear at least 3 times to be a "trend" regarding user feedback
            if (stat.total >= 3) {
                const score = (stat.withSymptom / stat.total) * 100;
                if (score > 0) {
                    results[stat.phase].push({
                        name: name.charAt(0).toUpperCase() + name.slice(1),
                        phase: stat.phase,
                        totalCount: stat.total,
                        symptomCount: stat.withSymptom,
                        score
                    });
                }
            }
        });

        Object.keys(results).forEach(k => {
            const phase = k as CyclePhase;
            results[phase].sort((a, b) => b.score - a.score);
        });

        setTriggerFoods(results);
        setLoading(false);
    };

    const renderPhaseTabs = () => (
        <View style={styles.tabContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
                {(['menstrual', 'follicular', 'ovulation', 'luteal'] as CyclePhase[]).map(phase => {
                    const isActive = currentPhaseFilter === phase;
                    const isCurrent = currentPhaseInfo?.phase === phase;
                    // Colors
                    const phaseColors: Record<string, string> = {
                        menstrual: Colors.strain,
                        follicular: Colors.recovery,
                        ovulation: Colors.hrv,
                        luteal: Colors.warning
                    };
                    const color = phaseColors[phase];

                    return (
                        <TouchableOpacity
                            key={phase}
                            style={[
                                styles.tab,
                                isActive && { backgroundColor: color, borderColor: color },
                                !isActive && { borderColor: Colors.border }
                            ]}
                            onPress={() => setCurrentPhaseFilter(phase)}
                        >
                            <Text style={[
                                styles.tabText,
                                isActive && { color: Colors.background, fontWeight: '700' },
                                !isActive && { color: Colors.textSecondary }
                            ]}>
                                {phase.charAt(0).toUpperCase() + phase.slice(1)}
                            </Text>
                            {isCurrent && (
                                <View style={[styles.currentDot, isActive ? { backgroundColor: Colors.background } : { backgroundColor: color }]} />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );

    const renderPhaseContent = () => {
        const triggers = triggerFoods[currentPhaseFilter];

        // Colors & Icons util
        const config: Record<string, { color: string, icon: string, desc: string }> = {
            menstrual: { color: Colors.strain, icon: 'water', desc: "During your period, inflammatory foods might trigger more symptoms." },
            follicular: { color: Colors.recovery, icon: 'leaf', desc: "Your energy is rising. Tolerance for different foods is usually higher." },
            ovulation: { color: Colors.hrv, icon: 'flame', desc: "Peak energy. Triggers are least likely now." },
            luteal: { color: Colors.warning, icon: 'moon', desc: "Progesterone rises. You might be more sensitive to salt, sugar, and caffeine." }
        };
        const { color, icon, desc } = config[currentPhaseFilter] || config.menstrual; // Fallback

        return (
            <View style={styles.phaseContent}>
                <View style={[styles.phaseBanner, { backgroundColor: color + '15' }]}>
                    <Ionicons name={icon as any} size={24} color={color} style={{ marginBottom: 8 }} />
                    <Text style={[styles.phaseBannerTitle, { color }]}>
                        {currentPhaseFilter.charAt(0).toUpperCase() + currentPhaseFilter.slice(1)} Phase
                    </Text>
                    <Text style={styles.phaseBannerDesc}>{desc}</Text>
                </View>

                {triggers.length === 0 ? (
                    <View style={styles.noDataCard}>
                        <Text style={styles.noDataTitle}>No triggers detected yet</Text>
                        <Text style={styles.noDataText}>
                            We haven't found any foods that consistently cause symptoms during this phase yet. Keep logging!
                        </Text>
                        <Text style={styles.noDataSubtext}>
                            (We need at least 3 logs of a food to analyze it)
                        </Text>
                    </View>
                ) : (
                    triggers.map((item, idx) => (
                        <View key={idx} style={styles.triggerCard}>
                            <View style={styles.triggerHeader}>
                                <Text style={styles.foodName}>{item.name}</Text>
                                <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(item.score) }]}>
                                    <Text style={styles.scoreText}>{item.symptomCount}/{item.totalCount}</Text>
                                </View>
                            </View>
                            <Text style={styles.triggerDetail}>
                                Caused symptoms {item.symptomCount} times out of {item.totalCount} logged in this phase.
                            </Text>
                        </View>
                    ))
                )}
            </View>
        );
    };

    const getScoreColor = (score: number) => {
        if (score >= 75) return Colors.strain;
        if (score >= 40) return Colors.warning;
        return Colors.recovery;
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.textPrimary} />
                    <Text style={styles.loadingText}>Analyzing patterns...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.title}>Food Triggers</Text>
                <Text style={styles.subtitle}>
                    Spot patterns by cycle phase.
                </Text>
            </View>

            {renderPhaseTabs()}

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {isEmpty ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="fast-food-outline" size={64} color={Colors.textTertiary} />
                        <Text style={styles.emptyTitle}>Not enough data yet</Text>
                        <Text style={styles.emptyText}>
                            Log your meals and symptoms consistently. We'll analyze the last 90 days to spot foods that might be triggering symptoms.
                        </Text>
                    </View>
                ) : (
                    renderPhaseContent()
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
    },
    title: {
        ...Typography.title,
        marginBottom: 4,
    },
    subtitle: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    tabContainer: {
        marginTop: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    tabScroll: {
        paddingHorizontal: Spacing.lg,
        gap: Spacing.sm,
    },
    tab: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: 8,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.cardBackground,
    },
    tabText: {
        ...Typography.caption,
        fontSize: 13,
        fontWeight: '600',
    },
    currentDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        ...Typography.body,
        color: Colors.textSecondary,
        marginTop: Spacing.md,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: 100,
    },
    phaseContent: {
        gap: Spacing.md,
    },
    phaseBanner: {
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    phaseBannerTitle: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 4,
    },
    phaseBannerDesc: {
        ...Typography.caption,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 18,
    },
    triggerCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    triggerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.xs,
    },
    foodName: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
        textTransform: 'capitalize',
    },
    scoreBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: BorderRadius.full,
    },
    scoreText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.background,
    },
    triggerDetail: {
        ...Typography.caption,
        color: Colors.textSecondary,
    },
    noDataCard: {
        alignItems: 'center',
        padding: Spacing.xl,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        borderStyle: 'dashed',
    },
    noDataTitle: {
        ...Typography.body,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    noDataText: {
        ...Typography.caption,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginBottom: Spacing.md,
    },
    noDataSubtext: {
        ...Typography.caption,
        fontSize: 10,
        color: Colors.textTertiary,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: Spacing.xl * 2,
    },
    emptyTitle: {
        ...Typography.body,
        fontSize: 20,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginTop: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    emptyText: {
        ...Typography.body,
        fontSize: 15,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        maxWidth: 300,
    },
});
