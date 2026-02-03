export type Cycle = {
    id: string;
    start_date: string; // ISO 8601 YYYY-MM-DD
    end_date?: string;  // null if current
    created_at: number;
    updated_at: number;
};

export type DailyLog = {
    date: string; // YYYY-MM-DD
    bbt_value?: number;
    bbt_time?: string;
    sleep_score?: number;
    recovery_score?: number;
    resting_hr?: number;
    notes?: string;
};

export type FoodEntry = {
    id: string;
    date: string;
    timestamp: string;
    image_path: string;
    description_ai: string;
    description_user?: string;
    meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
};

export type SymptomType = 'bloating' | 'abdominal_pain' | 'fatigue' | 'mood_change' | 'bowel_change' | 'other';
export type Severity = 'mild' | 'moderate' | 'severe';

export type Symptom = {
    id: string;
    date: string;
    timestamp: string;
    type: SymptomType;
    severity: Severity;
    notes?: string;
};
