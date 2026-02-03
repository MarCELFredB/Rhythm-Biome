import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

type MetricType = 'recovery' | 'strain' | 'sleep' | 'stress';

interface MetricInfo {
    title: string;
    icon: string;
    color: string;
    whatItMeasures: string;
    howCalculated: string;
    ranges: { label: string; range: string; color: string }[];
    tips: string[];
}

const METRIC_INFO: Record<MetricType, MetricInfo> = {
    recovery: {
        title: 'Recovery Score',
        icon: 'heart-circle',
        color: Colors.recovery,
        whatItMeasures: 'Recovery measures how ready your body is for physical strain. It reflects your autonomic nervous system\'s state, combining heart rate variability (HRV), resting heart rate, and sleep quality into a single score.',
        howCalculated: 'Your recovery score is calculated by averaging your ANS (Autonomic Nervous System) charge and Sleep charge from Polar\'s Nightly Recharge data.\n\nANS Charge (0-100): Based on your HRV and breathing rate during sleep. Higher HRV indicates better parasympathetic (rest & digest) activity.\n\nSleep Charge (0-100): Based on sleep duration, continuity, and how it compares to your personal baseline.',
        ranges: [
            { label: 'Green (67-100%)', range: 'Fully recovered — your body is ready for intense activity', color: Colors.recovery },
            { label: 'Yellow (34-66%)', range: 'Moderate recovery — consider lighter training today', color: Colors.warning },
            { label: 'Red (0-33%)', range: 'Low recovery — prioritise rest, sleep, and gentle movement', color: Colors.strain },
        ],
        tips: [
            'Consistent sleep schedule improves recovery the most',
            'Avoid alcohol in the evening — it significantly reduces HRV',
            'Light activity (walking, yoga) can improve recovery faster than total rest',
            'Hydration directly affects HRV readings',
            'During your luteal phase, recovery may naturally dip — this is normal',
        ],
    },
    strain: {
        title: 'Strain Score',
        icon: 'flame',
        color: Colors.strain,
        whatItMeasures: 'Strain measures the cardiovascular load your body experiences throughout the day. It reflects how hard your body is working based on heart rate data during exercise and daily activity.',
        howCalculated: 'Your strain score uses Polar\'s Training Load metric, which is based on the TRIMP (Training Impulse) methodology.\n\nIt considers:\n• Duration of activity\n• Heart rate zones during exercise\n• Time spent in each intensity zone\n• Your personal heart rate thresholds\n\nThe score maps to a 0-21 scale similar to other fitness platforms.',
        ranges: [
            { label: 'Light (0-10)', range: 'Low activity day — recovery-focused activities', color: Colors.recovery },
            { label: 'Moderate (10-14)', range: 'Balanced training day — sustainable long-term', color: Colors.warning },
            { label: 'High (14-18)', range: 'Hard training session — ensure adequate recovery after', color: Colors.strain },
            { label: 'All Out (18-21)', range: 'Maximum effort — needs extended recovery time', color: Colors.strain },
        ],
        tips: [
            'Match your strain to your recovery — high strain needs high recovery',
            'Aim for 2-3 high strain days per week maximum',
            'Walking and light movement still contribute to daily strain',
            'During your menstrual phase, you may want lower strain targets',
            'Your follicular phase is typically the best time for high-strain workouts',
        ],
    },
    sleep: {
        title: 'Sleep',
        icon: 'moon',
        color: Colors.sleep,
        whatItMeasures: 'Sleep tracking measures your total sleep time and breaks it down into stages: deep sleep (physical restoration), REM sleep (mental recovery and memory consolidation), and light sleep (general maintenance).',
        howCalculated: 'Sleep data comes from your Polar watch\'s movement and heart rate sensors during the night.\n\nDeep Sleep: Identified by very low heart rate and minimal movement. This is when your body repairs tissues, builds muscle, and strengthens immunity.\n\nREM Sleep: Identified by slightly elevated heart rate with minimal body movement. Critical for memory, learning, and emotional processing.\n\nLight Sleep: The transitional stage between waking and deeper sleep. Makes up the largest portion of your night.',
        ranges: [
            { label: 'Deep Sleep', range: 'Ideal: 1-2 hours (13-23% of total sleep)', color: Colors.sleep },
            { label: 'REM Sleep', range: 'Ideal: 1.5-2 hours (20-25% of total sleep)', color: Colors.recovery },
            { label: 'Light Sleep', range: 'Typically: 3-4 hours (50-60% of total sleep)', color: Colors.textSecondary },
            { label: 'Total', range: 'Most adults need 7-9 hours for optimal recovery', color: Colors.textPrimary },
        ],
        tips: [
            'Keep a consistent bedtime — even on weekends',
            'Your body temperature drops during the luteal phase, which can affect sleep',
            'Avoid screens 30 minutes before bed to protect deep sleep',
            'Caffeine can disrupt deep sleep even 6 hours after consumption',
            'Magnesium-rich foods in the evening can improve sleep quality',
        ],
    },
    stress: {
        title: 'Stress Level',
        icon: 'pulse',
        color: Colors.hrv,
        whatItMeasures: 'Stress level reflects the balance of your autonomic nervous system. It\'s derived from your heart rate variability (HRV) — a key biomarker of physiological stress and recovery.',
        howCalculated: 'Your stress level is calculated from the inverse relationship between HRV and stress:\n\nStress = 100 - (HRV / 2)\n\nWhen HRV is high (good variability between heartbeats), your parasympathetic "rest and digest" system is active — meaning low stress.\n\nWhen HRV drops (less variability), your sympathetic "fight or flight" system is dominant — meaning higher stress.\n\nThis includes both physical stress (exercise, illness, poor sleep) and mental/emotional stress.',
        ranges: [
            { label: 'Low (0-40)', range: 'Relaxed state — your body is recovering well', color: Colors.recovery },
            { label: 'Moderate (40-70)', range: 'Some stress present — monitor and manage', color: Colors.warning },
            { label: 'High (70-100)', range: 'Significant stress — prioritise rest and stress management', color: Colors.strain },
        ],
        tips: [
            'Breathing exercises (box breathing: 4-4-4-4) can lower stress in minutes',
            'Stress naturally rises during the late luteal phase due to hormonal shifts',
            'Regular exercise lowers baseline stress over time',
            'Alcohol and caffeine both increase physiological stress',
            'Even 10 minutes of mindfulness or walking in nature can reduce HRV-measured stress',
        ],
    },
};

export default function MetricDetailScreen() {
    const { type, value } = useLocalSearchParams<{ type: string; value: string }>();
    const metricType = (type || 'recovery') as MetricType;
    const info = METRIC_INFO[metricType];

    if (!info) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <Text style={styles.title}>Unknown Metric</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.headerRow}>
                    <Ionicons name={info.icon as any} size={32} color={info.color} />
                    <Text style={styles.title}>{info.title}</Text>
                </View>

                {value && (
                    <View style={[styles.valueCard, { borderColor: info.color + '40' }]}>
                        <Text style={[styles.currentValue, { color: info.color }]}>{value}</Text>
                        <Text style={styles.currentLabel}>Current</Text>
                    </View>
                )}

                {/* What it measures */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>What It Measures</Text>
                    <Text style={styles.bodyText}>{info.whatItMeasures}</Text>
                </View>

                {/* How it's calculated */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>How It's Calculated</Text>
                    <Text style={styles.bodyText}>{info.howCalculated}</Text>
                </View>

                {/* Ranges */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Understanding Your Score</Text>
                    {info.ranges.map((range, index) => (
                        <View key={index} style={styles.rangeRow}>
                            <View style={[styles.rangeDot, { backgroundColor: range.color }]} />
                            <View style={styles.rangeContent}>
                                <Text style={styles.rangeLabel}>{range.label}</Text>
                                <Text style={styles.rangeDesc}>{range.range}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* Tips */}
                <View style={styles.tipSection}>
                    <Text style={styles.tipSectionTitle}>Tips for Improvement</Text>
                    {info.tips.map((tip, index) => (
                        <Text key={index} style={styles.tipItem}>• {tip}</Text>
                    ))}
                </View>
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
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        marginBottom: Spacing.lg,
    },
    title: {
        ...Typography.title,
    },
    valueCard: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        alignItems: 'center',
        marginBottom: Spacing.xl,
        borderWidth: 1,
    },
    currentValue: {
        ...Typography.metric,
    },
    currentLabel: {
        ...Typography.caption,
        marginTop: Spacing.xs,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionTitle: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    bodyText: {
        ...Typography.body,
        fontSize: 15,
        lineHeight: 24,
        color: Colors.textSecondary,
    },
    rangeRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.md,
        marginBottom: Spacing.md,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    rangeDot: {
        width: 12,
        height: 12,
        borderRadius: BorderRadius.full,
        marginTop: 4,
    },
    rangeContent: {
        flex: 1,
    },
    rangeLabel: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    rangeDesc: {
        ...Typography.body,
        fontSize: 13,
        color: Colors.textSecondary,
        lineHeight: 18,
    },
    tipSection: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    tipSectionTitle: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    tipItem: {
        ...Typography.body,
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
    },
});
