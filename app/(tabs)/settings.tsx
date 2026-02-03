import { StyleSheet, View, Text, TouchableOpacity, Share, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { dbRequest } from '../../db';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import { PolarConfig } from '../../config/polar';
import { PolarAuthService } from '../../services/polar-auth';
import { PolarDataServiceSimple } from '../../services/polar-simple';

export default function SettingsScreen() {
    const [isPolarConnected, setIsPolarConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [lastSync, setLastSync] = useState<string | null>(null);

    // OAuth2 configuration with PKCE
    const discovery = {
        authorizationEndpoint: PolarConfig.authorizationEndpoint,
        tokenEndpoint: PolarConfig.tokenEndpoint,
    };

    const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'cyclehealth'
    });

    const [request, response, promptAsync] = AuthSession.useAuthRequest(
        {
            clientId: PolarConfig.clientId,
            scopes: PolarConfig.scopes,
            usePKCE: true,
            redirectUri: redirectUri,
        },
        discovery
    );

    useEffect(() => {
        (async () => {
            // Check Polar connection status
            const connected = await PolarAuthService.isAuthenticated();
            setIsPolarConnected(connected);

            // Get last sync time
            const { HealthMetricsRepository } = await import('../../db/health_metrics');
            const lastSyncTime = await HealthMetricsRepository.getLastSyncTime();
            setLastSync(lastSyncTime);
        })();
    }, []);

    // Handle OAuth response
    useEffect(() => {
        if (response?.type === 'success' && response.params.code && request?.codeVerifier) {
            handleOAuthSuccess(response.params.code, request.codeVerifier);
        } else if (response?.type === 'error') {
            Alert.alert('Connection Failed', response.error?.message || 'Could not connect to Polar');
            setIsConnecting(false);
        }
    }, [response]);

    const handleOAuthSuccess = async (code: string, codeVerifier: string) => {
        try {
            setIsConnecting(true);

            // Exchange code for token (must use same redirect URI as authorization request)
            const tokens = await PolarAuthService.exchangeCodeForToken(code, codeVerifier, redirectUri);

            // Save tokens
            await PolarAuthService.saveTokens(tokens);

            // Register user with Polar API (required)
            const regResult = await PolarAuthService.registerUser(tokens.access_token);

            setIsPolarConnected(true);

            if (regResult.isNewRegistration) {
                Alert.alert('Success', `Connected to Polar successfully! (User: ${regResult.polarUserId || 'registered'})`);
            } else {
                Alert.alert('Success', 'Connected to Polar successfully! (Account already linked)');
            }

            // Immediately sync data
            await syncPolarData();
        } catch (error) {
            console.error('Failed to complete Polar auth:', error);
            Alert.alert('Connection Failed', error instanceof Error ? error.message : 'Unknown error');
        } finally {
            setIsConnecting(false);
        }
    };

    const connectToPolar = async () => {
        if (!request) return;
        setIsConnecting(true);
        await promptAsync();
    };

    const disconnectPolar = async () => {
        Alert.alert(
            'Disconnect Polar',
            'Are you sure you want to disconnect your Polar account? Your synced health data will remain on this device.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Disconnect',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await PolarAuthService.deleteUser();
                            // Clear stale health metrics data
                            const { HealthMetricsRepository } = await import('../../db/health_metrics');
                            await HealthMetricsRepository.deleteAll();
                            setIsPolarConnected(false);
                            setLastSync(null);
                            Alert.alert('Disconnected', 'Your Polar account and synced health data have been removed.');
                        } catch (error) {
                            Alert.alert('Error', 'Failed to disconnect Polar account.');
                        }
                    },
                },
            ]
        );
    };

    const syncPolarData = async () => {
        try {
            setIsConnecting(true);
            const result = await PolarDataServiceSimple.syncHealthData();

            const { HealthMetricsRepository } = await import('../../db/health_metrics');
            const lastSyncTime = await HealthMetricsRepository.getLastSyncTime();
            setLastSync(lastSyncTime);

            if (result.dayssynced > 0) {
                Alert.alert(
                    'Sync Complete',
                    `Synced ${result.dayssynced} day(s) of data (${result.sleepRecords} sleep, ${result.rechargeRecords} recovery, ${result.exerciseRecords} exercise, ${result.activityRecords} activity records).`
                );
            } else {
                const errorInfo = result.errors.length > 0
                    ? `\n\nDiagnostics (user: ${result.userId}):\n${result.errors.join('\n')}`
                    : `\n\nAll transaction creates returned 204 (no new data). User ID: ${result.userId}`;
                Alert.alert(
                    'No New Data',
                    `No new health data is available from Polar. Make sure your watch has synced to the Polar Flow app first.${errorInfo}`
                );
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            if (message.includes('Not authenticated') || message.includes('401')) {
                // Token expired - prompt re-authentication
                await PolarAuthService.clearTokens();
                setIsPolarConnected(false);
                Alert.alert(
                    'Session Expired',
                    'Your Polar session has expired. Please reconnect your account.',
                    [{ text: 'OK' }]
                );
            } else {
                Alert.alert('Sync Failed', message);
            }
        } finally {
            setIsConnecting(false);
        }
    };

    const exportData = async () => {
        try {
            const db = await dbRequest;
            const cycles = await db.getAllAsync('SELECT * FROM cycles');
            const logs = await db.getAllAsync('SELECT * FROM daily_logs');
            const food = await db.getAllAsync('SELECT * FROM food_entries');
            const symptoms = await db.getAllAsync('SELECT * FROM symptoms');
            const alcohol = await db.getAllAsync('SELECT * FROM alcohol_entries');
            const healthMetrics = await db.getAllAsync('SELECT * FROM health_metrics');

            const data = {
                cycles,
                daily_logs: logs,
                food_entries: food,
                symptoms,
                alcohol_entries: alcohol,
                health_metrics: healthMetrics,
                export_date: new Date().toISOString(),
            };

            const json = JSON.stringify(data, null, 2);
            await Share.share({
                message: json,
                title: 'Health Data Export'
            });
        } catch (e) {
            Alert.alert('Export Failed', 'Could not export data.');
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Profile</Text>

                {/* Data Management */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>DATA & PRIVACY</Text>
                    <TouchableOpacity style={styles.row} onPress={exportData}>
                        <View style={styles.rowLeft}>
                            <Ionicons name="download-outline" size={22} color={Colors.recovery} />
                            <Text style={styles.rowLabel}>Export All Data</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                    </TouchableOpacity>
                    <View style={{ height: Spacing.sm }} />
                    <TouchableOpacity style={styles.row} onPress={() => {
                        Alert.alert(
                            'Clear Health Data',
                            'This will remove all synced health metrics (sleep, recovery, strain, etc). Your cycle, food, and symptom data will not be affected.',
                            [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                    text: 'Clear',
                                    style: 'destructive',
                                    onPress: async () => {
                                        const { HealthMetricsRepository } = await import('../../db/health_metrics');
                                        await HealthMetricsRepository.deleteAll();
                                        setLastSync(null);
                                        Alert.alert('Cleared', 'Health metrics data has been removed.');
                                    },
                                },
                            ]
                        );
                    }}>
                        <View style={styles.rowLeft}>
                            <Ionicons name="trash-outline" size={22} color={Colors.strain} />
                            <Text style={styles.rowLabel}>Clear Health Data</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                    </TouchableOpacity>
                </View>

                {/* About */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>ABOUT</Text>
                    <View style={styles.infoCard}>
                        <Text style={styles.infoText}>
                            All data is stored locally on your device. No data is shared with third parties.
                        </Text>
                    </View>
                </View>

                {/* Health Metrics Info */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>METRICS EXPLAINED</Text>
                    <View style={styles.metricInfo}>
                        <View style={styles.metricRow}>
                            <View style={[styles.colorDot, { backgroundColor: Colors.recovery }]} />
                            <View style={styles.metricText}>
                                <Text style={styles.metricLabel}>Recovery</Text>
                                <Text style={styles.metricDesc}>Your body's readiness based on HRV and resting HR</Text>
                            </View>
                        </View>
                        <View style={styles.metricRow}>
                            <View style={[styles.colorDot, { backgroundColor: Colors.strain }]} />
                            <View style={styles.metricText}>
                                <Text style={styles.metricLabel}>Strain</Text>
                                <Text style={styles.metricDesc}>Cardiovascular load from activity (0-21 scale)</Text>
                            </View>
                        </View>
                        <View style={styles.metricRow}>
                            <View style={[styles.colorDot, { backgroundColor: Colors.sleep }]} />
                            <View style={styles.metricText}>
                                <Text style={styles.metricLabel}>Sleep</Text>
                                <Text style={styles.metricDesc}>Total sleep time and quality metrics</Text>
                            </View>
                        </View>
                    </View>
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
    title: {
        ...Typography.title,
        marginBottom: Spacing.xl,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionHeader: {
        ...Typography.caption,
        marginBottom: Spacing.md,
    },
    card: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.lg,
        paddingHorizontal: Spacing.lg,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
    },
    rowLabel: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '500',
        color: Colors.textPrimary,
    },
    hint: {
        ...Typography.caption,
        fontSize: 12,
        marginTop: Spacing.sm,
    },
    infoCard: {
        backgroundColor: Colors.surfaceElevated,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    infoText: {
        ...Typography.body,
        fontSize: 14,
        lineHeight: 20,
    },
    metricInfo: {
        gap: Spacing.lg,
    },
    metricRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.md,
    },
    colorDot: {
        width: 12,
        height: 12,
        borderRadius: BorderRadius.full,
        marginTop: 4,
    },
    metricText: {
        flex: 1,
    },
    metricLabel: {
        ...Typography.body,
        fontSize: 15,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    metricDesc: {
        ...Typography.body,
        fontSize: 13,
        color: Colors.textSecondary,
        lineHeight: 18,
    },
    rowDisabled: {
        opacity: 0.5,
    },
    connectedHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
    connectedText: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    lastSyncText: {
        ...Typography.caption,
        fontSize: 12,
        marginBottom: Spacing.lg,
    },
    polarActions: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    syncBtn: {
        flex: 1,
        backgroundColor: Colors.recovery,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.xs,
    },
    syncBtnText: {
        ...Typography.body,
        fontWeight: '600',
        color: Colors.background,
    },
    disconnectBtn: {
        flex: 1,
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    disconnectBtnText: {
        ...Typography.body,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
});
