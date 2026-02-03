import { StyleSheet, View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { AlcoholRepository, DrinkType, DRINK_UNITS, AlcoholEntry } from '../db/alcohol';
import { getCyclePhase } from '../utils/cyclePhase';
import { CycleRepository } from '../db/cycles';

const DRINK_OPTIONS: { type: DrinkType; label: string; icon: string; example: string }[] = [
    { type: 'beer', label: 'Beer', icon: 'beer', example: 'Pint, lager, ale, IPA' },
    { type: 'wine', label: 'Wine', icon: 'wine', example: 'Red, white, rose' },
    { type: 'spirit', label: 'Spirit', icon: 'flask', example: 'Gin, vodka, whisky' },
    { type: 'cocktail', label: 'Cocktail', icon: 'cafe', example: 'Margarita, mojito' },
    { type: 'cider', label: 'Cider', icon: 'leaf', example: 'Apple, pear' },
    { type: 'other', label: 'Other', icon: 'ellipsis-horizontal', example: 'Alcopop, seltzer' },
];

export default function AlcoholScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const [selectedType, setSelectedType] = useState<DrinkType | null>(null);
    const [drinkName, setDrinkName] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [notes, setNotes] = useState('');
    const [todayEntries, setTodayEntries] = useState<AlcoholEntry[]>([]);
    const [todayUnits, setTodayUnits] = useState(0);
    const [weeklyUnits, setWeeklyUnits] = useState(0);
    const [cyclePhaseWarning, setCyclePhaseWarning] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (id) {
            setIsEditing(true);
            loadEntry(id as string);
        }
    }, [id]);

    const loadEntry = async (entryId: string) => {
        const entry = await AlcoholRepository.getEntryById(entryId);
        if (entry) {
            setSelectedType(entry.drink_type);
            setDrinkName(entry.drink_name);
            setQuantity(entry.quantity);
            setNotes(entry.notes || '');
        }
    };

    const loadData = async () => {
        const [entries, dayUnits, wkUnits, cycle] = await Promise.all([
            AlcoholRepository.getEntriesForDay(today),
            AlcoholRepository.getTotalUnitsForDay(today),
            AlcoholRepository.getWeeklyUnits(),
            CycleRepository.getCurrentCycle(),
        ]);

        setTodayEntries(entries);
        setTodayUnits(dayUnits);
        setWeeklyUnits(wkUnits);

        const phase = getCyclePhase(cycle);
        if (phase.phase === 'menstrual') {
            setCyclePhaseWarning('You\'re in your menstrual phase. Alcohol can worsen cramps and dehydration.');
        } else if (phase.phase === 'luteal') {
            setCyclePhaseWarning('You\'re in your luteal phase. Alcohol depletes magnesium, worsens PMS, and your liver processes it more slowly now.');
        } else {
            setCyclePhaseWarning(null);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const getUnitsForSelection = () => {
        if (!selectedType) return 0;
        return DRINK_UNITS[selectedType] * quantity;
    };

    const handleSave = async () => {
        if (!selectedType) {
            Alert.alert('Select a drink', 'Choose what type of drink you had.');
            return;
        }

        const units = getUnitsForSelection();
        const name = drinkName || DRINK_OPTIONS.find(d => d.type === selectedType)?.label || selectedType;

        if (isEditing && id) {
            await AlcoholRepository.updateEntry(id as string, selectedType, name, quantity, units, notes || undefined);
            Alert.alert('Updated', 'Entry updated successfully');
            router.back();
        } else {
            await AlcoholRepository.addEntry(today, selectedType, name, quantity, units, notes || undefined);
            Alert.alert('Saved', 'Entry logged successfully');
            // Reset form
            setSelectedType(null);
            setDrinkName('');
            setQuantity(1);
            setNotes('');
            await loadData();
        }
    };

    const deleteEntryByBtn = async () => {
        Alert.alert(
            'Delete Entry',
            'Are you sure you want to delete this alcohol entry?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await AlcoholRepository.deleteEntry(id as string);
                        router.back();
                    }
                }
            ]
        );
    };

    const getWeeklyColor = () => {
        if (weeklyUnits <= 6) return Colors.recovery;
        if (weeklyUnits <= 14) return Colors.warning;
        return Colors.strain;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.headerRow}>
                    <Text style={styles.title}>{isEditing ? 'Edit Alcohol' : 'Log Alcohol'}</Text>
                    {isEditing && (
                        <TouchableOpacity onPress={deleteEntryByBtn}>
                            <Ionicons name="trash-outline" size={24} color={Colors.strain} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Cycle Phase Warning */}
                {cyclePhaseWarning && (
                    <View style={styles.warningCard}>
                        <Ionicons name="warning" size={20} color={Colors.warning} />
                        <Text style={styles.warningText}>{cyclePhaseWarning}</Text>
                    </View>
                )}

                {/* Weekly Summary */}
                {!isEditing && (
                    <View style={styles.summaryRow}>
                        <View style={styles.summaryCard}>
                            <Text style={styles.summaryLabel}>TODAY</Text>
                            <Text style={[styles.summaryValue, { color: todayUnits > 6 ? Colors.strain : Colors.textPrimary }]}>
                                {todayUnits.toFixed(1)}
                            </Text>
                            <Text style={styles.summaryUnit}>units</Text>
                        </View>
                        <View style={styles.summaryCard}>
                            <Text style={styles.summaryLabel}>THIS WEEK</Text>
                            <Text style={[styles.summaryValue, { color: getWeeklyColor() }]}>
                                {weeklyUnits.toFixed(1)}
                            </Text>
                            <Text style={styles.summaryUnit}>units</Text>
                        </View>
                    </View>
                )}

                {/* Drink Type Selection */}
                <Text style={styles.sectionLabel}>What did you drink?</Text>
                <View style={styles.drinkGrid}>
                    {DRINK_OPTIONS.map((drink) => (
                        <TouchableOpacity
                            key={drink.type}
                            style={[
                                styles.drinkChip,
                                selectedType === drink.type && styles.drinkChipSelected,
                            ]}
                            onPress={() => setSelectedType(drink.type)}
                        >
                            <Ionicons
                                name={drink.icon as any}
                                size={24}
                                color={selectedType === drink.type ? Colors.background : Colors.textSecondary}
                            />
                            <Text style={[
                                styles.drinkChipText,
                                selectedType === drink.type && styles.drinkChipTextSelected,
                            ]}>
                                {drink.label}
                            </Text>
                            <Text style={[
                                styles.drinkExample,
                                selectedType === drink.type && { color: Colors.background + 'aa' },
                            ]}>
                                {drink.example}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Drink Name */}
                {selectedType && (
                    <>
                        <Text style={styles.sectionLabel}>Name (optional)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={`e.g. ${DRINK_OPTIONS.find(d => d.type === selectedType)?.example.split(',')[0]}`}
                            placeholderTextColor={Colors.textTertiary}
                            value={drinkName}
                            onChangeText={setDrinkName}
                        />

                        {/* Quantity */}
                        <Text style={styles.sectionLabel}>How many?</Text>
                        <View style={styles.quantityRow}>
                            <TouchableOpacity
                                style={styles.quantityBtn}
                                onPress={() => setQuantity(Math.max(0.5, quantity - 0.5))}
                            >
                                <Ionicons name="remove" size={24} color={Colors.textPrimary} />
                            </TouchableOpacity>
                            <Text style={styles.quantityValue}>{quantity}</Text>
                            <TouchableOpacity
                                style={styles.quantityBtn}
                                onPress={() => setQuantity(quantity + 0.5)}
                            >
                                <Ionicons name="add" size={24} color={Colors.textPrimary} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.unitsPreview}>
                            <Text style={styles.unitsPreviewText}>
                                = {getUnitsForSelection().toFixed(1)} units
                            </Text>
                        </View>

                        {/* Notes */}
                        <Text style={styles.sectionLabel}>Notes (optional)</Text>
                        <TextInput
                            style={[styles.input, { minHeight: 60 }]}
                            placeholder="How did it make you feel?"
                            placeholderTextColor={Colors.textTertiary}
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                        />

                        {/* Save */}
                        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveButtonText}>{isEditing ? 'Update Drink' : 'Log Drink'}</Text>
                        </TouchableOpacity>
                    </>
                )}

                {/* Today's Drinks */}
                {!isEditing && todayEntries.length > 0 && (
                    <View style={styles.todaySection}>
                        <Text style={styles.sectionLabel}>Today's Drinks</Text>
                        {todayEntries.map((entry) => (
                            <TouchableOpacity
                                key={entry.id}
                                style={styles.entryRow}
                                onPress={() => router.push({ pathname: '/alcohol', params: { id: entry.id } })}
                            >
                                <Ionicons
                                    name={(DRINK_OPTIONS.find(d => d.type === entry.drink_type)?.icon || 'wine') as any}
                                    size={20}
                                    color={Colors.textSecondary}
                                />
                                <View style={styles.entryContent}>
                                    <Text style={styles.entryName}>{entry.drink_name}</Text>
                                    <Text style={styles.entryMeta}>
                                        {entry.quantity}x • {entry.units.toFixed(1)} units
                                        {entry.notes ? ` • ${entry.notes}` : ''}
                                    </Text>
                                </View>
                                <Text style={styles.entryTime}>
                                    {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Info */}
                {!isEditing && (
                    <View style={styles.infoCard}>
                        <Text style={styles.infoTitle}>UK Guidelines</Text>
                        <Text style={styles.infoText}>
                            The NHS recommends no more than 14 units per week, spread across 3+ days.
                            That's roughly 6 pints of beer or 6 glasses of wine per week.
                        </Text>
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
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    title: {
        ...Typography.title,
    },
    warningCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.sm,
        backgroundColor: Colors.warning + '15',
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.warning + '30',
    },
    warningText: {
        ...Typography.body,
        fontSize: 13,
        lineHeight: 20,
        color: Colors.warning,
        flex: 1,
    },
    summaryRow: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    summaryCard: {
        flex: 1,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    summaryLabel: {
        ...Typography.caption,
        fontSize: 10,
        marginBottom: Spacing.xs,
    },
    summaryValue: {
        ...Typography.metricSmall,
        fontSize: 32,
    },
    summaryUnit: {
        ...Typography.caption,
        fontSize: 12,
    },
    sectionLabel: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginBottom: Spacing.md,
        marginTop: Spacing.md,
    },
    drinkGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    drinkChip: {
        width: '31%',
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        alignItems: 'center',
        gap: Spacing.xs,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    drinkChipSelected: {
        backgroundColor: Colors.recovery,
        borderColor: Colors.recovery,
    },
    drinkChipText: {
        ...Typography.body,
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    drinkChipTextSelected: {
        color: Colors.background,
    },
    drinkExample: {
        ...Typography.caption,
        fontSize: 10,
        textAlign: 'center',
    },
    input: {
        backgroundColor: Colors.cardBackground,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        fontSize: 15,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    quantityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.xl,
    },
    quantityBtn: {
        width: 44,
        height: 44,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.cardBackground,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    quantityValue: {
        ...Typography.metricSmall,
        fontSize: 36,
        color: Colors.textPrimary,
        minWidth: 60,
        textAlign: 'center',
    },
    unitsPreview: {
        alignItems: 'center',
        marginTop: Spacing.sm,
    },
    unitsPreviewText: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    saveButton: {
        backgroundColor: Colors.recovery,
        padding: Spacing.lg,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        marginTop: Spacing.xl,
    },
    saveButtonText: {
        ...Typography.body,
        fontWeight: '600',
        color: Colors.background,
        fontSize: 16,
    },
    todaySection: {
        marginTop: Spacing.xl,
    },
    entryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    entryContent: {
        flex: 1,
    },
    entryName: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    entryMeta: {
        ...Typography.caption,
        fontSize: 12,
    },
    entryTime: {
        ...Typography.caption,
        fontSize: 12,
    },
    infoCard: {
        backgroundColor: Colors.surfaceElevated,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginTop: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    infoTitle: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    infoText: {
        ...Typography.body,
        fontSize: 13,
        lineHeight: 20,
        color: Colors.textSecondary,
    },
});
