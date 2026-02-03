// Whoop-inspired design system
export const Colors = {
    // Dark theme base
    background: '#000000',
    backgroundSecondary: '#0A0A0A',
    surface: '#1A1A1A',
    surfaceElevated: '#252525',

    // Text
    textPrimary: '#FFFFFF',
    textSecondary: '#A0A0A0',
    textTertiary: '#6B6B6B',

    // Accent colors (vibrant like Whoop)
    strain: '#FF3B57', // Red for strain
    recovery: '#00D4AA', // Teal for recovery
    sleep: '#7B61FF', // Purple for sleep
    hrv: '#FFD23F', // Yellow for HRV/stress

    // Cycle specific
    cycle: '#FF6B9D', // Pink for menstrual cycle

    // UI elements
    cardBackground: '#1A1A1A',
    border: '#2A2A2A',
    success: '#00D4AA',
    warning: '#FFD23F',
    error: '#FF3B57',

    // Chart colors
    chart1: '#FF3B57',
    chart2: '#00D4AA',
    chart3: '#7B61FF',
    chart4: '#FFD23F',
};

export const Spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

export const BorderRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
};

export const Typography = {
    // Whoop uses a clean, modern sans-serif
    title: {
        fontSize: 28,
        fontWeight: '700' as const,
        color: Colors.textPrimary,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '600' as const,
        color: Colors.textPrimary,
    },
    body: {
        fontSize: 16,
        fontWeight: '400' as const,
        color: Colors.textSecondary,
    },
    caption: {
        fontSize: 12,
        fontWeight: '500' as const,
        color: Colors.textTertiary,
        textTransform: 'uppercase' as const,
        letterSpacing: 0.5,
    },
    metric: {
        fontSize: 48,
        fontWeight: '700' as const,
        color: Colors.textPrimary,
    },
    metricSmall: {
        fontSize: 32,
        fontWeight: '600' as const,
        color: Colors.textPrimary,
    },
};
