import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, ActivityIndicator, Platform } from 'react-native';
import { initDatabase } from '../db';
import { Colors } from '../constants/theme';
import { registerServiceWorker } from '../utils/serviceWorkerRegistration';

// Register Service Worker for PWA
registerServiceWorker();

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Custom dark theme matching Whoop
const CustomDarkTheme = {
    dark: true,
    colors: {
        primary: Colors.recovery,
        background: Colors.background,
        card: Colors.cardBackground,
        text: Colors.textPrimary,
        border: Colors.border,
        notification: Colors.strain,
    },
    fonts: {
        regular: {
            fontFamily: 'System',
            fontWeight: '400',
        },
        medium: {
            fontFamily: 'System',
            fontWeight: '500',
        },
        bold: {
            fontFamily: 'System',
            fontWeight: '700',
        },
        heavy: {
            fontFamily: 'System',
            fontWeight: '900',
        },
    },
};

export default function RootLayout() {
    const [dbReady, setDbReady] = useState(false);
    const [dbError, setDbError] = useState<string | null>(null);

    useEffect(() => {
        initDatabase()
            .then(() => {
                setDbReady(true);
                SplashScreen.hideAsync();
            })
            .catch((error) => {
                console.error('Database initialization failed:', error);
                setDbError(error?.message || 'Unknown database error');
                SplashScreen.hideAsync();
            });
    }, []);

    // Show loading state while database initializes
    if (!dbReady && !dbError) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
                <ActivityIndicator size="large" color={Colors.recovery} />
                <Text style={{ color: Colors.textPrimary, marginTop: 16 }}>Loading...</Text>
            </View>
        );
    }

    // Show error state if database failed to initialize
    if (dbError) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background, padding: 20 }}>
                <Text style={{ color: '#ff6b6b', fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
                    Database Error
                </Text>
                <Text style={{ color: Colors.textPrimary, textAlign: 'center', marginBottom: 20 }}>
                    {dbError}
                </Text>
                {Platform.OS === 'web' && (
                    <Text style={{ color: Colors.textSecondary, textAlign: 'center', fontSize: 12 }}>
                        Note: This app requires SharedArrayBuffer support. Make sure your browser supports it
                        and the server sends the correct COOP/COEP headers.
                    </Text>
                )}
            </View>
        );
    }

    return (
        <ThemeProvider value={CustomDarkTheme}>
            <StatusBar style="light" />
            <Stack screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.background }
            }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="+not-found" />
            </Stack>
        </ThemeProvider>
    );
}
