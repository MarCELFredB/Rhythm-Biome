import * as SQLite from 'expo-sqlite';
import { Cycle } from '../types';
import { dbRequest } from './index';
import * as Crypto from 'expo-crypto';

export const CycleRepository = {
    async getCurrentCycle(): Promise<Cycle | null> {
        const db = await dbRequest;
        const result = await db.getFirstAsync<Cycle>(
            'SELECT * FROM cycles WHERE end_date IS NULL OR end_date = "" ORDER BY start_date DESC LIMIT 1'
        );
        return result || null;
    },

    async startCycle(date: string): Promise<Cycle> {
        const db = await dbRequest;
        // Close any open cycle first
        await db.runAsync(
            'UPDATE cycles SET end_date = ?, updated_at = ? WHERE end_date IS NULL',
            [date, Date.now()]
        );

        const id = Crypto.randomUUID();
        const now = Date.now();
        await db.runAsync(
            'INSERT INTO cycles (id, start_date, created_at, updated_at) VALUES (?, ?, ?, ?)',
            [id, date, now, now]
        );

        return {
            id,
            start_date: date,
            end_date: undefined,
            created_at: now,
            updated_at: now,
        };
    },

    async endCycle(cycleId: string, date: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync(
            'UPDATE cycles SET end_date = ?, updated_at = ? WHERE id = ?',
            [date, Date.now(), cycleId]
        );
    },

    async getRecentCycles(limit: number = 6): Promise<Cycle[]> {
        const db = await dbRequest;
        const result = await db.getAllAsync<Cycle>(
            'SELECT * FROM cycles ORDER BY start_date DESC LIMIT ?',
            [limit]
        );
        return result;
    },

    async deleteCycle(id: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync('DELETE FROM cycles WHERE id = ?', [id]);
    }
};
