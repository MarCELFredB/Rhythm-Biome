import { StyleSheet, View, Text, TouchableOpacity, TextInput, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { CycleRepository } from '../../db/cycles';
import { DailyLogRepository } from '../../db/daily_logs';
import { Cycle } from '../../types';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { safeHaptics } from '../../utils/haptics';

export default function LogScreen() {
    const router = useRouter();
    const [activeCycle, setActiveCycle] = useState<Cycle | null>(null);
    const [bbt, setBbt] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const cycle = await CycleRepository.getCurrentCycle();
            setActiveCycle(cycle);
            const today = new Date().toISOString().split('T')[0];
            const log = await DailyLogRepository.getLog(today);
            if (log?.bbt_value) {
                setBbt(log.bbt_value.toString());
            }
        } catch (e) {
            console.error(e);
        }
    };

    const togglePeriod = async () => {
        const today = new Date().toISOString().split('T')[0];
        try {
            if (activeCycle) {
                await CycleRepository.endCycle(activeCycle.id, today);
                Alert.alert('Period Ended', 'Cycle marked as complete.');
            } else {
                await CycleRepository.startCycle(today);
                Alert.alert('Period Started', 'New cycle started today.');
            }
            loadData();
        } catch (e) {
            Alert.alert('Error', 'Failed to update cycle');
        }
    };

    const saveBbt = async () => {
        if (!bbt) return;
        const value = parseFloat(bbt);
        if (isNaN(value)) {
            Alert.alert('Invalid Input', 'Please enter a valid temperature.');
            return;
        }
        const today = new Date().toISOString().split('T')[0];
        await DailyLogRepository.upsertBBT(today, value, new Date().toISOString());
        Alert.alert('Saved', 'Morning temperature logged.');
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Log Data</Text>

                {/* Cycle Status Card */}
                <View style={styles.card}>
                    <Text style={styles.cardLabel}>CYCLE TRACKING</Text>
                    <Text style={styles.statusText}>
                        {activeCycle ? 'Period in Progress' : 'No Active Period'}
                    </Text>
                    <TouchableOpacity
                        style={[styles.button, activeCycle ? styles.endButton : styles.startButton]}
                        onPress={togglePeriod}
                    >
                        <Text style={styles.buttonText}>
                            {activeCycle ? 'End Period' : 'Start Period'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* BBT Input Card */}
                <View style={styles.card}>
                    <Text style={styles.cardLabel}>BASAL BODY TEMPERATURE</Text>
                    <View style={styles.inputRow}>
                        <TextInput
                            style={styles.input}
                            placeholder="36.5"
                            placeholderTextColor={Colors.textTertiary}
                            keyboardType="numeric"
                            value={bbt}
                            onChangeText={setBbt}
                            returnKeyType="done"
                        />
                        <Text style={styles.unit}>°C</Text>
                        <TouchableOpacity
                            style={styles.saveButton}
                            onPress={saveBbt}
                        >
                            <Ionicons name="checkmark" size={24} color={Colors.background} />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.hint}>Best taken immediately upon waking</Text>
                </View>

                {/* Quick Actions */}
                <Text style={styles.sectionTitle}>QUICK LOG</Text>

                <TouchableOpacity
                    style={styles.actionCard}
                    onPress={() => { safeHaptics.impactAsync(); router.push('/food'); }}
                >
                    <View style={[styles.iconCircle, { backgroundColor: Colors.chart1 + '20' }]}>
                        <Ionicons name="restaurant" size={24} color={Colors.chart1} />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Log Food</Text>
                        <Text style={styles.actionDesc}>Photo + AI analysis</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionCard}
                    onPress={() => { safeHaptics.impactAsync(); router.push('/symptoms'); }}
                >
                    <View style={[styles.iconCircle, { backgroundColor: Colors.cycle + '20' }]}>
                        <Ionicons name="medical" size={24} color={Colors.cycle} />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Log Symptoms</Text>
                        <Text style={styles.actionDesc}>Track how you feel</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionCard}
                    onPress={() => { safeHaptics.impactAsync(); router.push('/alcohol'); }}
                >
                    <View style={[styles.iconCircle, { backgroundColor: Colors.warning + '20' }]}>
                        <Ionicons name="wine" size={24} color={Colors.warning} />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Log Alcohol</Text>
                        <Text style={styles.actionDesc}>Track drinks and units</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                </TouchableOpacity>
            </ScrollView>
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
    title: {
        ...Typography.title,
        marginBottom: Spacing.xl,
    },
    card: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: Spacing.md,
    },
    cardLabel: {
        ...Typography.caption,
        marginBottom: Spacing.md,
    },
    statusText: {
        ...Typography.body,
        fontSize: 18,
        marginBottom: Spacing.md,
        color: Colors.textPrimary,
    },
    button: {
        paddingVertical: 14,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
    },
    startButton: {
        backgroundColor: Colors.cycle,
    },
    endButton: {
        backgroundColor: Colors.textTertiary,
    },
    buttonText: {
        ...Typography.body,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
    },
    input: {
        flex: 1,
        fontSize: 24,
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.border,
        color: Colors.textPrimary,
    },
    unit: {
        ...Typography.body,
        fontSize: 20,
        fontWeight: '600',
    },
    saveButton: {
        backgroundColor: Colors.recovery,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
    },
    hint: {
        ...Typography.caption,
        fontSize: 12,
        marginTop: Spacing.md,
    },
    sectionTitle: {
        ...Typography.caption,
        fontSize: 14,
        marginTop: Spacing.lg,
        marginBottom: Spacing.md,
    },
    actionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        padding: Spacing.lg,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: Spacing.md,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionContent: {
        flex: 1,
    },
    actionTitle: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    actionDesc: {
        ...Typography.caption,
        fontSize: 13,
    },
});
