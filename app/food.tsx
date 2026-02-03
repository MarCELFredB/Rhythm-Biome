import { StyleSheet, View, Text, TouchableOpacity, Image, TextInput, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { analyzeFoodImage } from '../services/vision';
import { FoodRepository } from '../db/food';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';

export default function FoodScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const [image, setImage] = useState<string | null>(null);
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (id) {
            setIsEditing(true);
            loadFood(id as string);
        }
    }, [id]);

    const loadFood = async (foodId: string) => {
        const food = await FoodRepository.getFoodById(foodId);
        if (food) {
            setImage(food.image_path);
            setDescription(food.description_user || food.description_ai);
        }
    };

    const pickImage = async (useCamera: boolean) => {
        let resultSource;
        if (useCamera) {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Camera access is required to take photos.');
                return;
            }
            resultSource = await ImagePicker.launchCameraAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.5,
            });
        } else {
            resultSource = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.5,
            });
        }

        if (!resultSource.canceled) {
            setImage(resultSource.assets[0].uri);
            analyze(resultSource.assets[0].uri);
        }
    };

    const analyze = async (uri: string) => {
        const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
        if (!key) {
            setDescription(''); // Manual entry if no API key
            return;
        }
        setLoading(true);
        try {
            const result = await analyzeFoodImage(uri, key);
            if (result.includes('unavailable') || result.includes('Error') || result.includes('Failed')) {
                setDescription('');
            } else {
                setDescription(result);
            }
        } catch (e) {
            setDescription('');
        }
        setLoading(false);
    };

    const save = async () => {
        if (!isEditing && !image) {
            Alert.alert('Image required', 'Please take or pick a photo of your food.');
            return;
        }

        if (isEditing && id) {
            // In editing mode, we only update descriptions
            await FoodRepository.updateFood(id as string, description, description); // description User/Ai
            Alert.alert('Updated', 'Meal updated successfully');
        } else {
            const today = new Date().toISOString().split('T')[0];
            await FoodRepository.addFood(today, image!, description, description, 'snack');
            Alert.alert('Saved', 'Food logged successfully');
        }
        router.back();
    };

    const deleteEntry = async () => {
        Alert.alert(
            'Delete Entry',
            'Are you sure you want to delete this food log?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await FoodRepository.deleteFood(id as string);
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
                        <Text style={styles.title}>{isEditing ? 'Edit Meal' : 'Log Food'}</Text>
                        {isEditing && (
                            <TouchableOpacity onPress={deleteEntry}>
                                <Ionicons name="trash-outline" size={24} color={Colors.strain} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {!image && (
                        <View style={styles.buttonRow}>
                            <TouchableOpacity style={styles.button} onPress={() => pickImage(true)}>
                                <Ionicons name="camera" size={24} color={Colors.background} />
                                <Text style={styles.buttonText}>Camera</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.buttonAlt} onPress={() => pickImage(false)}>
                                <Ionicons name="images" size={24} color={Colors.textPrimary} />
                                <Text style={styles.buttonTextAlt}>Gallery</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {image && (
                        <View style={styles.previewContainer}>
                            <Image source={{ uri: image }} style={styles.image} />
                            {!isEditing && (
                                <TouchableOpacity style={styles.retakeBtn} onPress={() => setImage(null)}>
                                    <Ionicons name="close-circle" size={30} color={Colors.textPrimary} />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    {loading && <ActivityIndicator size="large" color={Colors.recovery} style={{ marginTop: 20 }} />}

                    {(image || isEditing) && !loading && (
                        <View style={styles.form}>
                            <Text style={styles.label}>Description</Text>
                            <TextInput
                                style={styles.input}
                                multiline
                                numberOfLines={4}
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Food description..."
                                placeholderTextColor={Colors.textTertiary}
                            />

                            <TouchableOpacity style={styles.saveButton} onPress={save}>
                                <Text style={styles.saveButtonText}>{isEditing ? 'Update Entry' : 'Save Entry'}</Text>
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
    buttonRow: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    button: {
        flex: 1,
        backgroundColor: Colors.recovery,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.sm,
    },
    buttonAlt: {
        flex: 1,
        backgroundColor: Colors.cardBackground,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    buttonText: {
        color: Colors.background,
        fontWeight: '600',
    },
    buttonTextAlt: {
        color: Colors.textPrimary,
        fontWeight: '600',
    },
    previewContainer: {
        marginTop: 20,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: 300,
        borderRadius: 16,
    },
    retakeBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
    },
    form: {
        marginTop: 20,
    },
    label: {
        ...Typography.caption,
        fontSize: 14,
        marginBottom: Spacing.sm,
    },
    input: {
        backgroundColor: Colors.cardBackground,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        fontSize: 16,
        minHeight: 120,
        textAlignVertical: 'top',
        color: Colors.textPrimary,
    },
    saveButton: {
        backgroundColor: Colors.recovery,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        marginTop: Spacing.lg,
    },
    saveButtonText: {
        color: Colors.background,
        fontWeight: '600',
        fontSize: 16,
    }
});
