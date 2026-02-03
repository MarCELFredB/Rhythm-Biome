import { Platform } from 'react-native';

/**
 * Web-safe haptics wrapper.
 * Falls back to no-op on web where haptics aren't supported.
 */
export const safeHaptics = {
    impactAsync: async (style?: string) => {
        if (Platform.OS === 'web') {
            return; // No haptics on web
        }
        // Dynamically import to avoid bundling issues on web
        const Haptics = await import('expo-haptics');
        await Haptics.impactAsync(
            style as any || Haptics.ImpactFeedbackStyle.Light
        );
    },

    notificationAsync: async (type?: string) => {
        if (Platform.OS === 'web') {
            return;
        }
        const Haptics = await import('expo-haptics');
        await Haptics.notificationAsync(type as any || Haptics.NotificationFeedbackType.Success);
    },

    selectionAsync: async () => {
        if (Platform.OS === 'web') {
            return;
        }
        const Haptics = await import('expo-haptics');
        await Haptics.selectionAsync();
    },
};
