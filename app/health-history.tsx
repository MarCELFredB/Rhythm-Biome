import { StyleSheet, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { HealthMetricsRepository, HealthMetrics } from '../db/health_metrics';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function HealthHistoryScreen() {
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [metrics, setMetrics] = useState<HealthMetrics | null>(null);
    const [historyDates, setHistoryDates] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadHistory();
    }, []);

    useEffect(() => {
        loadMetricsForDate(selectedDate);
    }, [selectedDate]);

    const loadHistory = async () => {
        // Get last 30 days
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);

        const start = startDate.toISOString().split('T')[0];
        const end = endDate.toISOString().split('T')[0];

        const data = await HealthMetricsRepository.getMetricsRange(start, end);
        const dates = data.map(d => d.date);
        setHistoryDates(dates);
    };

    const loadMetricsForDate = async (date: string) => {
        setLoading(true);
        const data = await HealthMetricsRepository.getMetrics(date);
        setMetrics(data);
        setLoading(false);
    };

    const navigateDate = (direction: 'prev' | 'next') => {
        const currentDate = new Date(selectedDate);
        if (direction === 'prev') {
            currentDate.setDate(currentDate.getDate() - 1);
        } else {
            currentDate.setDate(currentDate.getDate() + 1);
        }
        setSelectedDate(currentDate.toISOString().split('T')[0]);
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const hasData = historyDates.includes(selectedDate);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Health History</Text>

                {/* Date Navigator */}
                <View style={styles.dateNavigator}>
                    <TouchableOpacity
                        style={styles.navButton}
                        onPress={() => navigateDate('prev')}
                    >
                        <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>

                    <View style={styles.dateDisplay}>
                        <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
                        {hasData && (
                            <View style={styles.dataDot}>
                                <Ionicons name="checkmark-circle" size={16} color={Colors.recovery} />
                                <Text style={styles.dataLabel}>Data available</Text>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity
                        style={styles.navButton}
                        onPress={() => navigateDate('next')}
                        disabled={selectedDate === new Date().toISOString().split('T')[0]}
                    >
                        <Ionicons
                            name="chevron-forward"
                            size={24}
                            color={selectedDate === new Date().toISOString().split('T')[0] ? Colors.border : Colors.textPrimary}
                        />
                    </TouchableOpacity>
                </View>

                {/* Quick Date Selector */}
                <View style={styles.quickSelector}>
                    <Text style={styles.quickSelectorLabel}>Quick jump:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickDates}>
                        {historyDates.slice(0, 7).map((date) => (
                            <TouchableOpacity
                                key={date}
                                style={[
                                    styles.quickDateButton,
                                    date === selectedDate && styles.quickDateButtonActive
                                ]}
                                onPress={() => setSelectedDate(date)}
                            >
                                <Text style={[
                                    styles.quickDateText,
                                    date === selectedDate && styles.quickDateTextActive
                                ]}>
                                    {new Date(date).getDate()}
                                </Text>
                                <Text style={[
                                    styles.quickDateMonth,
                                    date === selectedDate && styles.quickDateMonthActive
                                ]}>
                                    {new Date(date).toLocaleDateString('en-US', { month: 'short' })}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Metrics Display */}
                {loading ? (
                    <View style={styles.loadingCard}>
                        <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                ) : !metrics ? (
                    <View style={styles.noDataCard}>
                        <Ionicons name="analytics-outline" size={48} color={Colors.textTertiary} />
                        <Text style={styles.noDataTitle}>No data for this date</Text>
                        <Text style={styles.noDataText}>
                            Health metrics will appear here once you sync your Polar data.
                        </Text>
                    </View>
                ) : (
                    <View>
                        {/* Recovery */}
                        {metrics.recovery_score !== null && (
                            <View style={styles.metricCard}>
                                <View style={styles.metricHeader}>
                                    <Text style={styles.metricLabel}>RECOVERY</Text>
                                    <Text style={[styles.metricValue, { color: Colors.recovery }]}>
                                        {metrics.recovery_score}%
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Strain */}
                        {metrics.strain_score !== null && (
                            <View style={styles.metricCard}>
                                <View style={styles.metricHeader}>
                                    <Text style={styles.metricLabel}>STRAIN</Text>
                                    <Text style={[styles.metricValue, { color: Colors.strain }]}>
                                        {metrics.strain_score.toFixed(1)}
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Sleep */}
                        {metrics.sleep_hours !== null && (
                            <View style={styles.metricCard}>
                                <View style={styles.metricHeader}>
                                    <Text style={styles.metricLabel}>SLEEP</Text>
                                    <Text style={[styles.metricValue, { color: Colors.sleep }]}>
                                        {metrics.sleep_hours.toFixed(1)} hrs
                                    </Text>
                                </View>
                                <View style={styles.sleepBreakdown}>
                                    {metrics.sleep_deep_hours !== null && (
                                        <Text style={styles.sleepDetail}>Deep: {metrics.sleep_deep_hours.toFixed(1)}h</Text>
                                    )}
                                    {metrics.sleep_rem_hours !== null && (
                                        <Text style={styles.sleepDetail}>REM: {metrics.sleep_rem_hours.toFixed(1)}h</Text>
                                    )}
                                    {metrics.sleep_light_hours !== null && (
                                        <Text style={styles.sleepDetail}>Light: {metrics.sleep_light_hours.toFixed(1)}h</Text>
                                    )}
                                </View>
                            </View>
                        )}

                        {/* HRV & HR */}
                        <View style={styles.metricRow}>
                            {metrics.hrv !== null && (
                                <View style={styles.smallMetricCard}>
                                    <Text style={styles.metricLabel}>HRV</Text>
                                    <Text style={styles.smallMetricValue}>{metrics.hrv} ms</Text>
                                </View>
                            )}
                            {metrics.resting_hr !== null && (
                                <View style={styles.smallMetricCard}>
                                    <Text style={styles.metricLabel}>RESTING HR</Text>
                                    <Text style={styles.smallMetricValue}>{metrics.resting_hr} bpm</Text>
                                </View>
                            )}
                        </View>

                        {/* Stress */}
                        {metrics.stress_level !== null && (
                            <View style={styles.metricCard}>
                                <View style={styles.metricHeader}>
                                    <Text style={styles.metricLabel}>STRESS LEVEL</Text>
                                    <Text style={[styles.metricValue, { color: Colors.hrv }]}>
                                        {metrics.stress_level}
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Sync Info */}
                        {metrics.synced_at && (
                            <View style={styles.syncInfo}>
                                <Ionicons name="sync" size={14} color={Colors.textTertiary} />
                                <Text style={styles.syncText}>
                                    Synced: {new Date(metrics.synced_at).toLocaleString()}
                                </Text>
                            </View>
                        )}
                    </View>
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
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: 100,
    },
    title: {
        ...Typography.title,
        marginBottom: Spacing.lg,
    },
    dateNavigator: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: Spacing.lg,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    navButton: {
        padding: Spacing.sm,
    },
    dateDisplay: {
        flex: 1,
        alignItems: 'center',
    },
    dateText: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    dataDot: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        marginTop: Spacing.xs,
    },
    dataLabel: {
        ...Typography.caption,
        fontSize: 11,
        color: Colors.recovery,
    },
    quickSelector: {
        marginBottom: Spacing.lg,
    },
    quickSelectorLabel: {
        ...Typography.caption,
        marginBottom: Spacing.sm,
    },
    quickDates: {
        flexDirection: 'row',
    },
    quickDateButton: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginRight: Spacing.sm,
        alignItems: 'center',
        minWidth: 60,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    quickDateButtonActive: {
        backgroundColor: Colors.recovery,
        borderColor: Colors.recovery,
    },
    quickDateText: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    quickDateTextActive: {
        color: Colors.background,
    },
    quickDateMonth: {
        ...Typography.caption,
        fontSize: 11,
        color: Colors.textSecondary,
    },
    quickDateMonthActive: {
        color: Colors.background,
    },
    loadingCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.xl * 2,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    loadingText: {
        ...Typography.body,
        color: Colors.textSecondary,
    },
    noDataCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.xl * 2,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    noDataTitle: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginTop: Spacing.md,
        marginBottom: Spacing.sm,
    },
    noDataText: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    metricCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    metricHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    metricLabel: {
        ...Typography.caption,
    },
    metricValue: {
        ...Typography.metric,
        fontSize: 36,
    },
    sleepBreakdown: {
        flexDirection: 'row',
        gap: Spacing.lg,
        marginTop: Spacing.md,
    },
    sleepDetail: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    metricRow: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginBottom: Spacing.md,
    },
    smallMetricCard: {
        flex: 1,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    smallMetricValue: {
        ...Typography.body,
        fontSize: 24,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginTop: Spacing.xs,
    },
    syncInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.xs,
        marginTop: Spacing.lg,
    },
    syncText: {
        ...Typography.caption,
        fontSize: 11,
        color: Colors.textTertiary,
    },
});
