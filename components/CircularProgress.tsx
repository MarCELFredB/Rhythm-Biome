import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography } from '../constants/theme';

interface CircularProgressProps {
    value: number; // 0-100
    size?: number;
    strokeWidth?: number;
    color: string;
    label: string;
    subtitle?: string;
}

export default function CircularProgress({
    value,
    size = 120,
    strokeWidth = 8,
    color,
    label,
    subtitle,
}: CircularProgressProps) {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const progress = (value / 100) * circumference;

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            {/* Background circle */}
            <View style={styles.svgContainer}>
                <View
                    style={[
                        styles.circle,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            borderWidth: strokeWidth,
                            borderColor: Colors.border,
                        },
                    ]}
                />
                {/* Progress overlay - simplified for React Native */}
                <View
                    style={[
                        styles.progressCircle,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            borderWidth: strokeWidth,
                            borderColor: color,
                            transform: [{ rotate: '-90deg' }],
                        },
                    ]}
                />
            </View>

            {/* Center content */}
            <View style={styles.content}>
                <Text style={styles.value}>{Math.round(value)}</Text>
                {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
            </View>

            {/* Label below */}
            <Text style={styles.label}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    svgContainer: {
        position: 'absolute',
    },
    circle: {
        position: 'absolute',
    },
    progressCircle: {
        position: 'absolute',
    },
    content: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    value: {
        ...Typography.metricSmall,
        fontSize: 28,
    },
    subtitle: {
        ...Typography.caption,
        marginTop: 2,
    },
    label: {
        ...Typography.caption,
        position: 'absolute',
        bottom: -20,
    },
});
