import * as Crypto from 'expo-crypto';
import { FoodEntry } from '../types';
import { dbRequest } from './index';

export const FoodRepository = {
    async addFood(
        date: string,
        imagePath: string,
        descriptionAi: string,
        descriptionUser: string | null = null,
        mealType: string = 'snack'
    ): Promise<FoodEntry> {
        const db = await dbRequest;
        const id = Crypto.randomUUID();
        const timestamp = new Date().toISOString();

        // Ensure daily log exists for foreign key
        const existingLog = await db.getFirstAsync('SELECT * FROM daily_logs WHERE date = ?', [date]);
        if (!existingLog) {
            await db.runAsync('INSERT INTO daily_logs (date) VALUES (?)', [date]);
        }

        await db.runAsync(
            `INSERT INTO food_entries (id, date, timestamp, image_path, description_ai, description_user, meal_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [id, date, timestamp, imagePath, descriptionAi, descriptionUser, mealType]
        );

        return {
            id,
            date,
            timestamp,
            image_path: imagePath,
            description_ai: descriptionAi,
            description_user: descriptionUser || undefined,
            meal_type: mealType as any,
        };
    },

    async getFoodForDay(date: string): Promise<FoodEntry[]> {
        const db = await dbRequest;
        const result = await db.getAllAsync<FoodEntry>(
            'SELECT * FROM food_entries WHERE date = ? ORDER BY timestamp DESC',
            [date]
        );
        return result;
    },

    async getFoodById(id: string): Promise<FoodEntry | null> {
        const db = await dbRequest;
        return await db.getFirstAsync<FoodEntry>(
            'SELECT * FROM food_entries WHERE id = ?',
            [id]
        );
    },

    async updateFood(id: string, descriptionAi: string, descriptionUser: string | null = null): Promise<void> {
        const db = await dbRequest;
        await db.runAsync(
            'UPDATE food_entries SET description_ai = ?, description_user = ? WHERE id = ?',
            [descriptionAi, descriptionUser, id]
        );
    },

    async deleteFood(id: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync('DELETE FROM food_entries WHERE id = ?', [id]);
    },

    async getFoodInRange(startDate: string, endDate: string): Promise<FoodEntry[]> {
        const db = await dbRequest;
        return await db.getAllAsync<FoodEntry>(
            'SELECT * FROM food_entries WHERE date >= ? AND date <= ? ORDER BY date DESC, timestamp DESC',
            [startDate, endDate]
        );
    }
};
