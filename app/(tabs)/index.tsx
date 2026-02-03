import { StyleSheet, View, Text, ScrollView, RefreshControl, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback, useEffect } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { CycleRepository } from '../../db/cycles';
import { DailyLogRepository } from '../../db/daily_logs';
import { FoodRepository } from '../../db/food';
import { SymptomRepository } from '../../db/symptoms';
import { AlcoholRepository, AlcoholEntry } from '../../db/alcohol';
import { dbRequest } from '../../db';
import { Cycle, DailyLog, Symptom, FoodEntry } from '../../types';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { getCyclePhase, PhaseInfo } from '../../utils/cyclePhase';
import { Ionicons } from '@expo/vector-icons';
import { safeHaptics } from '../../utils/haptics';
import { getRandomWelcomeMessage } from '../../constants/messages';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal } from 'react-native';
import { SettingsRepository } from '../../db/settings';

export default function HomeScreen() {
    const router = useRouter();
    const [cycle, setCycle] = useState<Cycle | null>(null);
    const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [phaseInfo, setPhaseInfo] = useState<PhaseInfo | null>(null);
    const [welcomeMessage, setWelcomeMessage] = useState('');

    // Logs state
    const [foodLogs, setFoodLogs] = useState<FoodEntry[]>([]);
    const [symptomLogs, setSymptomLogs] = useState<Symptom[]>([]);
    const [alcoholLogs, setAlcoholLogs] = useState<AlcoholEntry[]>([]);
    const [showOnboarding, setShowOnboarding] = useState(false);

    useEffect(() => {
        setWelcomeMessage(getRandomWelcomeMessage());

        const checkOnboarding = async () => {
            const completed = await SettingsRepository.get('onboarding_completed');
            const currentCycle = await CycleRepository.getCurrentCycle();
            const recent = await CycleRepository.getRecentCycles(1);
            if (!completed && !currentCycle && recent.length === 0) {
                setShowOnboarding(true);
            }
        };
        checkOnboarding();
    }, []);

    const loadData = async () => {
        const today = new Date().toISOString().split('T')[0];

        // Fetch basic cycle/log data
        const [c, log] = await Promise.all([
            CycleRepository.getCurrentCycle(),
            DailyLogRepository.getLog(today),
        ]);

        // If no active cycle, get the most recent one for phase calculation
        let cycleForPhase = c;
        if (!cycleForPhase) {
            const recent = await CycleRepository.getRecentCycles(1);
            if (recent.length > 0) {
                cycleForPhase = recent[0];
            }
        }

        // Calculate phase
        const phase = getCyclePhase(cycleForPhase);
        setPhaseInfo(phase);
        setCycle(c);
        setDailyLog(log);

        // Fetch detailed logs
        const foods = await FoodRepository.getFoodForDay(today);
        const alcohol = await AlcoholRepository.getEntriesForDay(today);
        const symptoms = await SymptomRepository.getSymptomsForDay(today);

        setFoodLogs(foods);
        setAlcoholLogs(alcohol);
        setSymptomLogs(symptoms);
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={Colors.textSecondary}
                    />
                }
            >
                {/* Header with Welcome Message */}
                <View style={styles.headerContainer}>
                    <View style={styles.header}>
                        <Text style={styles.welcomeDate}>
                            {new Date().toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </Text>
                        <Text style={styles.welcomeMessage}>{welcomeMessage}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                        <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => router.push('/trends')}
                        >
                            <Ionicons name="trending-up" size={24} color={Colors.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => router.push('/health-history')}
                        >
                            <Ionicons name="calendar-outline" size={24} color={Colors.textPrimary} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Cycle Phase Card */}
                {phaseInfo && phaseInfo.phase !== 'unknown' && (
                    <LinearGradient
                        colors={[Colors.cardBackground, '#1a1a1a']}
                        style={styles.phaseCard}
                    >
                        <View style={styles.phaseHeader}>
                            <View style={[styles.phaseIconContainer, { backgroundColor: phaseInfo.phaseColor + '20' }]}>
                                <Text style={styles.phaseEmoji}>{phaseInfo.phaseEmoji}</Text>
                            </View>
                            <View style={styles.phaseHeaderText}>
                                <Text style={[styles.phaseTitle, { color: phaseInfo.phaseColor }]}>
                                    {phaseInfo.phaseName}
                                </Text>
                                <Text style={styles.phaseDay}>Day {phaseInfo.day} of cycle</Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => router.push('/cycle-gut-health')}
                                style={styles.infoButton}
                            >
                                <Ionicons name="information-circle-outline" size={24} color={Colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.phaseDescription}>{phaseInfo.description}</Text>

                        {/* Dietary Recommendations */}
                        <View style={styles.adviceContainer}>
                            <View style={styles.adviceColumn}>
                                <Text style={styles.adviceHeader}>✨ Gentle Guidance</Text>
                                {phaseInfo.dietaryAdvice.slice(0, 2).map((advice, index) => (
                                    <Text key={index} style={styles.adviceItem}>• {advice}</Text>
                                ))}
                            </View>
                        </View>

                        <Text style={styles.disclaimer}>
                            *Generic recommendations based on your phase. Listen to your body first.
                        </Text>
                    </LinearGradient>
                )}

                {/* Daily Logs Section */}
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Today's Logs</Text>
                    <TouchableOpacity onPress={() => router.push('/food')}>
                        <Text style={styles.sectionLink}>+ Log</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.logsContainer}>
                    {/* BBT Chip */}
                    {dailyLog?.bbt_value && (
                        <TouchableOpacity
                            style={styles.logChip}
                            onPress={() => router.push('/health-history')} // BBT edit is usually in history
                        >
                            <Ionicons name="thermometer-outline" size={16} color={Colors.chart3} />
                            <Text style={styles.logChipText}>{dailyLog.bbt_value}°C</Text>
                        </TouchableOpacity>
                    )}

                    {/* Food Chips */}
                    {foodLogs.map((food) => (
                        <TouchableOpacity
                            key={food.id}
                            style={styles.logChip}
                            onPress={() => router.push({ pathname: '/food', params: { id: food.id } })}
                        >
                            <Ionicons name="restaurant-outline" size={16} color={Colors.recovery} />
                            <Text style={styles.logChipText} numberOfLines={1}>
                                {food.description_user || food.description_ai?.split(',')[0] || 'Meal'}
                            </Text>
                        </TouchableOpacity>
                    ))}

                    {/* Symptom Chips */}
                    {symptomLogs.map((sym) => (
                        <TouchableOpacity
                            key={sym.id}
                            style={styles.logChip}
                            onPress={() => router.push({ pathname: '/symptoms', params: { id: sym.id } })}
                        >
                            <Ionicons name="medkit-outline" size={16} color={Colors.warning} />
                            <Text style={styles.logChipText}>
                                {sym.type} ({sym.severity})
                            </Text>
                        </TouchableOpacity>
                    ))}

                    {/* Alcohol Chips */}
                    {alcoholLogs.map((alc) => (
                        <TouchableOpacity
                            key={alc.id}
                            style={styles.logChip}
                            onPress={() => router.push({ pathname: '/alcohol', params: { id: alc.id } })}
                        >
                            <Ionicons name="wine-outline" size={16} color={Colors.strain} />
                            <Text style={styles.logChipText}>
                                {alc.quantity} {alc.drink_name || alc.drink_type}
                            </Text>
                        </TouchableOpacity>
                    ))}

                    {dailyLog?.bbt_value === null && foodLogs.length === 0 && symptomLogs.length === 0 && alcoholLogs.length === 0 && (
                        <Text style={styles.emptyLogsText}>No logs yet today.</Text>
                    )}
                </View>

                {/* Quick Actions Grid */}
                <View style={styles.actionGrid}>
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => router.push('/symptoms')}
                    >
                        <View style={[styles.actionIcon, { backgroundColor: Colors.warning + '20' }]}>
                            <Ionicons name="add" size={24} color={Colors.warning} />
                        </View>
                        <Text style={styles.actionLabel}>Log Symptom</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => router.push('/alcohol')}
                    >
                        <View style={[styles.actionIcon, { backgroundColor: Colors.strain + '20' }]}>
                            <Ionicons name="wine" size={24} color={Colors.strain} />
                        </View>
                        <Text style={styles.actionLabel}>Log Alcohol</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => router.push('/food-guide')}
                    >
                        <View style={[styles.actionIcon, { backgroundColor: Colors.recovery + '20' }]}>
                            <Ionicons name="nutrition" size={24} color={Colors.recovery} />
                        </View>
                        <Text style={styles.actionLabel}>Food Guide</Text>
                    </TouchableOpacity>
                </View>

            </ScrollView>

            <Modal
                visible={showOnboarding}
                transparent={true}
                animationType="fade"
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.onboardingCard}>
                        <Ionicons name="calendar" size={48} color={Colors.recovery} style={styles.onboardingIcon} />
                        <Text style={styles.onboardingTitle}>Welcome!</Text>
                        <Text style={styles.onboardingSubtitle}>
                            To give you personalized guidance, how long ago was the first day of your last period?
                        </Text>

                        <View style={styles.onboardingOptions}>
                            {[
                                { label: 'Today', days: 0 },
                                { label: 'A few days ago', days: 3 },
                                { label: 'About a week ago', days: 7 },
                                { label: 'About 2 weeks ago', days: 14 },
                                { label: 'About 3 weeks ago', days: 21 },
                            ].map((opt) => (
                                <TouchableOpacity
                                    key={opt.label}
                                    style={styles.onboardingBtn}
                                    onPress={async () => {
                                        const date = new Date();
                                        date.setDate(date.getDate() - opt.days);
                                        const dateStr = date.toISOString().split('T')[0];
                                        await CycleRepository.startCycle(dateStr);
                                        await SettingsRepository.set('onboarding_completed', 'true');
                                        setShowOnboarding(false);
                                        loadData();
                                    }}
                                >
                                    <Text style={styles.onboardingBtnText}>{opt.label}</Text>
                                </TouchableOpacity>
                            ))}

                            <TouchableOpacity
                                style={[styles.onboardingBtn, { backgroundColor: 'transparent', borderWidth: 0 }]}
                                onPress={async () => {
                                    await SettingsRepository.set('onboarding_completed', 'true');
                                    setShowOnboarding(false);
                                }}
                            >
                                <Text style={[styles.onboardingBtnText, { color: Colors.textSecondary }]}>
                                    Not sure / Not applicable
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.onboardingDisclaimer}>
                            If you're not sure, we'll help you adjust later based on your temperature measurements.
                        </Text>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: 100,
    },
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.xl,
    },
    header: {
        flex: 1,
        paddingRight: Spacing.md,
    },
    welcomeDate: {
        ...Typography.caption,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: Spacing.xs,
        color: Colors.textSecondary,
    },
    welcomeMessage: {
        ...Typography.title,
        fontSize: 22,
        lineHeight: 28,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.cardBackground,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    phaseCard: {
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    phaseHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    phaseIconContainer: {
        width: 50,
        height: 50,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    phaseEmoji: {
        fontSize: 24,
    },
    phaseHeaderText: {
        flex: 1,
    },
    phaseTitle: {
        ...Typography.body,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 4,
    },
    phaseDay: {
        ...Typography.caption,
        fontSize: 13,
    },
    infoButton: {
        padding: Spacing.xs,
    },
    phaseDescription: {
        ...Typography.body,
        fontSize: 16,
        lineHeight: 24,
        color: Colors.textSecondary,
        marginBottom: Spacing.lg,
    },
    adviceContainer: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    adviceColumn: {
        flex: 1,
    },
    adviceHeader: {
        ...Typography.caption,
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    adviceItem: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 6,
        paddingLeft: Spacing.xs,
    },
    disclaimer: {
        ...Typography.caption,
        fontSize: 11,
        color: Colors.textTertiary,
        fontStyle: 'italic',
        marginTop: Spacing.xs,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    sectionLink: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.recovery,
    },
    logsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
        marginBottom: Spacing.xl,
    },
    logChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.cardBackground,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.border,
        gap: 6,
    },
    logChipText: {
        ...Typography.body,
        fontSize: 13,
        color: Colors.textPrimary,
    },
    emptyLogsText: {
        ...Typography.body,
        color: Colors.textTertiary,
        fontStyle: 'italic',
    },
    actionGrid: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    actionCard: {
        flex: 1,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    actionIcon: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: Spacing.sm,
    },
    actionLabel: {
        ...Typography.caption,
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        padding: Spacing.xl,
    },
    onboardingCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    onboardingIcon: {
        marginBottom: Spacing.lg,
    },
    onboardingTitle: {
        ...Typography.title,
        fontSize: 28,
        marginBottom: Spacing.sm,
        textAlign: 'center',
    },
    onboardingSubtitle: {
        ...Typography.body,
        fontSize: 16,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginBottom: Spacing.xl,
        lineHeight: 22,
    },
    onboardingOptions: {
        width: '100%',
        gap: Spacing.md,
    },
    onboardingBtn: {
        backgroundColor: Colors.recovery,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        width: '100%',
    },
    onboardingBtnText: {
        ...Typography.body,
        fontWeight: '700',
        color: Colors.background,
    },
    onboardingDisclaimer: {
        ...Typography.caption,
        fontSize: 12,
        color: Colors.textTertiary,
        textAlign: 'center',
        marginTop: Spacing.xl,
        lineHeight: 18,
    },
});
