import { StyleSheet, View, Text, TouchableOpacity, TextInput, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SymptomRepository } from '../db/symptoms';
import { SymptomType, Severity } from '../types';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';

const SYMPTOMS: { type: SymptomType; label: string; icon: string }[] = [
    { type: 'bloating', label: 'Bloating', icon: 'balloon' },
    { type: 'abdominal_pain', label: 'Cramps/Pain', icon: 'fitness' },
    { type: 'fatigue', label: 'Fatigue', icon: 'battery-dead' },
    { type: 'mood_change', label: 'Mood', icon: 'happy' },
    { type: 'bowel_change', label: 'Digestion', icon: 'water' },
    { type: 'other', label: 'Other', icon: 'add-circle' },
];

const SEVERITIES: Severity[] = ['mild', 'moderate', 'severe'];

export default function SymptomScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const [selectedType, setSelectedType] = useState<SymptomType | null>(null);
    const [severity, setSeverity] = useState<Severity>('mild');
    const [notes, setNotes] = useState('');
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (id) {
            setIsEditing(true);
            loadSymptom(id as string);
        }
    }, [id]);

    const loadSymptom = async (symptomId: string) => {
        const symptom = await SymptomRepository.getSymptomById(symptomId);
        if (symptom) {
            setSelectedType(symptom.type);
            setSeverity(symptom.severity);
            setNotes(symptom.notes || '');
        }
    };

    const save = async () => {
        if (!selectedType) {
            Alert.alert('Required', 'Please select a symptom type.');
            return;
        }

        if (isEditing && id) {
            await SymptomRepository.updateSymptom(id as string, selectedType, severity, notes);
            Alert.alert('Updated', 'Symptom updated successfully');
        } else {
            const today = new Date().toISOString().split('T')[0];
            await SymptomRepository.addSymptom(today, selectedType, severity, notes);
            Alert.alert('Saved', 'Symptom logged successfully');
        }
        router.back();
    };

    const deleteEntry = async () => {
        Alert.alert(
            'Delete Entry',
            'Are you sure you want to delete this symptom?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await SymptomRepository.deleteSymptom(id as string);
                        router.back();
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    <View style={styles.headerRow}>
                        <Text style={styles.title}>{isEditing ? 'Edit Symptom' : 'Log Symptom'}</Text>
                        {isEditing && (
                            <TouchableOpacity onPress={deleteEntry}>
                                <Ionicons name="trash-outline" size={24} color={Colors.strain} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={styles.label}>What are you feeling?</Text>
                    <View style={styles.grid}>
                        {SYMPTOMS.map((s) => (
                            <TouchableOpacity
                                key={s.type}
                                style={[
                                    styles.chip,
                                    selectedType === s.type && styles.chipSelected
                                ]}
                                onPress={() => setSelectedType(s.type)}
                            >
                                <Ionicons
                                    name={s.icon as any}
                                    size={24}
                                    color={selectedType === s.type ? Colors.background : Colors.textSecondary}
                                />
                                <Text style={[
                                    styles.chipLabel,
                                    selectedType === s.type && styles.chipLabelSelected
                                ]}>
                                    {s.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {selectedType && (
                        <View style={styles.section}>
                            <Text style={styles.label}>Severity</Text>
                            <View style={styles.segment}>
                                {SEVERITIES.map((sev) => (
                                    <TouchableOpacity
                                        key={sev}
                                        style={[
                                            styles.segmentBtn,
                                            severity === sev && styles.segmentBtnSelected
                                        ]}
                                        onPress={() => setSeverity(sev)}
                                    >
                                        <Text style={[
                                            styles.segmentText,
                                            severity === sev && styles.segmentTextSelected
                                        ]}>
                                            {sev.charAt(0).toUpperCase() + sev.slice(1)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <Text style={styles.label}>Notes (Optional)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Details..."
                                placeholderTextColor={Colors.textTertiary}
                                value={notes}
                                onChangeText={setNotes}
                                multiline
                            />

                            <TouchableOpacity style={styles.saveButton} onPress={save}>
                                <Text style={styles.saveBtnText}>{isEditing ? 'Update Entry' : 'Save Entry'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    title: {
        ...Typography.title,
    },
    label: {
        ...Typography.caption,
        fontSize: 14,
        marginBottom: Spacing.md,
        marginTop: Spacing.md,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    chip: {
        width: '30%',
        aspectRatio: 1,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        gap: Spacing.sm,
    },
    chipSelected: {
        backgroundColor: Colors.strain,
        borderColor: Colors.strain,
    },
    chipLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: Colors.textPrimary,
    },
    chipLabelSelected: {
        color: Colors.background,
    },
    section: {
        marginTop: 24,
    },
    segment: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.md,
        padding: 4,
    },
    segmentBtn: {
        flex: 1,
        padding: Spacing.md,
        alignItems: 'center',
        borderRadius: BorderRadius.sm,
    },
    segmentBtnSelected: {
        backgroundColor: Colors.surfaceElevated,
    },
    segmentText: {
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    segmentTextSelected: {
        color: Colors.textPrimary,
    },
    input: {
        backgroundColor: Colors.cardBackground,
        padding: Spacing.lg,
        borderRadius: BorderRadius.md,
        minHeight: 80,
        marginTop: Spacing.sm,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    saveButton: {
        backgroundColor: Colors.recovery,
        padding: Spacing.lg,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        marginTop: Spacing.xl,
    },
    saveBtnText: {
        color: Colors.background,
        fontWeight: 'bold',
        fontSize: 16,
    }
});
