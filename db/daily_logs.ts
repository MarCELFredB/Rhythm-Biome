import { DailyLog } from '../types';
import { dbRequest } from './index';

export const DailyLogRepository = {
    async getLog(date: string): Promise<DailyLog | null> {
        const db = await dbRequest;
        const result = await db.getFirstAsync<DailyLog>(
            'SELECT * FROM daily_logs WHERE date = ?',
            [date]
        );
        return result || null;
    },

    async upsertBBT(date: string, value: number, time: string): Promise<void> {
        const db = await dbRequest;
        // Check if exists
        const existing = await this.getLog(date);
        if (existing) {
            await db.runAsync(
                'UPDATE daily_logs SET bbt_value = ?, bbt_time = ? WHERE date = ?',
                [value, time, date]
            );
        } else {
            await db.runAsync(
                'INSERT INTO daily_logs (date, bbt_value, bbt_time) VALUES (?, ?, ?)',
                [date, value, time]
            );
        }
    },

    async updateNotes(date: string, notes: string): Promise<void> {
        const db = await dbRequest;
        const existing = await this.getLog(date);
        if (existing) {
            await db.runAsync('UPDATE daily_logs SET notes = ? WHERE date = ?', [notes, date]);
        } else {
            await db.runAsync('INSERT INTO daily_logs (date, notes) VALUES (?, ?)', [date, notes]);
        }
    }
};
