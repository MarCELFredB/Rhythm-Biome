import * as Crypto from 'expo-crypto';
import { dbRequest } from './index';

export type DrinkType = 'beer' | 'wine' | 'spirit' | 'cocktail' | 'cider' | 'other';

export interface AlcoholEntry {
    id: string;
    date: string;
    timestamp: string;
    drink_type: DrinkType;
    drink_name: string;
    quantity: number; // number of drinks
    units: number; // alcohol units
    notes?: string;
}

// Standard units per drink type (UK units approximation)
export const DRINK_UNITS: Record<DrinkType, number> = {
    beer: 2.0,      // pint of beer ~2 units
    wine: 2.1,      // glass of wine ~2.1 units
    spirit: 1.0,    // single measure ~1 unit
    cocktail: 2.5,  // cocktail ~2.5 units
    cider: 2.0,     // pint of cider ~2 units
    other: 1.5,     // default
};

export class AlcoholRepository {
    static async addEntry(
        date: string,
        drinkType: DrinkType,
        drinkName: string,
        quantity: number,
        units: number,
        notes?: string,
    ): Promise<AlcoholEntry> {
        const db = await dbRequest;
        const id = Crypto.randomUUID();
        const timestamp = new Date().toISOString();

        // Ensure daily log exists for foreign key
        const existingLog = await db.getFirstAsync('SELECT * FROM daily_logs WHERE date = ?', [date]);
        if (!existingLog) {
            await db.runAsync('INSERT INTO daily_logs (date) VALUES (?)', [date]);
        }

        await db.runAsync(
            `INSERT INTO alcohol_entries (id, date, timestamp, drink_type, drink_name, quantity, units, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, date, timestamp, drinkType, drinkName, quantity, units, notes || null]
        );

        return { id, date, timestamp, drink_type: drinkType, drink_name: drinkName, quantity, units, notes };
    }

    static async getEntriesForDay(date: string): Promise<AlcoholEntry[]> {
        const db = await dbRequest;
        return await db.getAllAsync<AlcoholEntry>(
            'SELECT * FROM alcohol_entries WHERE date = ? ORDER BY timestamp DESC',
            [date]
        );
    }

    static async getTotalUnitsForDay(date: string): Promise<number> {
        const db = await dbRequest;
        const result = await db.getFirstAsync<{ total: number }>(
            'SELECT COALESCE(SUM(units), 0) as total FROM alcohol_entries WHERE date = ?',
            [date]
        );
        return result?.total || 0;
    }

    static async getWeeklyUnits(): Promise<number> {
        const db = await dbRequest;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const startDate = sevenDaysAgo.toISOString().split('T')[0];

        const result = await db.getFirstAsync<{ total: number }>(
            'SELECT COALESCE(SUM(units), 0) as total FROM alcohol_entries WHERE date >= ?',
            [startDate]
        );
        return result?.total || 0;
    }

    static async getRecentEntries(limit: number = 10): Promise<AlcoholEntry[]> {
        const db = await dbRequest;
        return await db.getAllAsync<AlcoholEntry>(
            'SELECT * FROM alcohol_entries ORDER BY date DESC, timestamp DESC LIMIT ?',
            [limit]
        );
    }

    static async getEntryById(id: string): Promise<AlcoholEntry | null> {
        const db = await dbRequest;
        return await db.getFirstAsync<AlcoholEntry>(
            'SELECT * FROM alcohol_entries WHERE id = ?',
            [id]
        );
    }

    static async updateEntry(id: string, drinkType: DrinkType, drinkName: string, quantity: number, units: number, notes?: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync(
            `UPDATE alcohol_entries SET drink_type = ?, drink_name = ?, quantity = ?, units = ?, notes = ? WHERE id = ?`,
            [drinkType, drinkName, quantity, units, notes || null, id]
        );
    }

    static async deleteEntry(id: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync('DELETE FROM alcohol_entries WHERE id = ?', [id]);
    }
}
