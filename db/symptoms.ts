import * as Crypto from 'expo-crypto';
import { Symptom } from '../types';
import { dbRequest } from './index';

export const SymptomRepository = {
    async addSymptom(
        date: string,
        type: string,
        severity: string,
        notes: string = ''
    ): Promise<Symptom> {
        const db = await dbRequest;
        const id = Crypto.randomUUID();
        const timestamp = new Date().toISOString();

        // Ensure daily log exists
        const existingLog = await db.getFirstAsync('SELECT * FROM daily_logs WHERE date = ?', [date]);
        if (!existingLog) {
            await db.runAsync('INSERT INTO daily_logs (date) VALUES (?)', [date]);
        }

        await db.runAsync(
            `INSERT INTO symptoms (id, date, timestamp, type, severity, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [id, date, timestamp, type, severity, notes]
        );

        return {
            id,
            date,
            timestamp,
            type: type as any,
            severity: severity as any,
            notes,
        };
    },

    async getSymptomById(id: string): Promise<Symptom | null> {
        const db = await dbRequest;
        return await db.getFirstAsync<Symptom>(
            'SELECT * FROM symptoms WHERE id = ?',
            [id]
        );
    },

    async updateSymptom(id: string, type: string, severity: string, notes: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync(
            'UPDATE symptoms SET type = ?, severity = ?, notes = ? WHERE id = ?',
            [type, severity, notes, id]
        );
    },

    async deleteSymptom(id: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync('DELETE FROM symptoms WHERE id = ?', [id]);
    },

    async getSymptomsForDay(date: string): Promise<Symptom[]> {
        const db = await dbRequest;
        return await db.getAllAsync<Symptom>(
            'SELECT * FROM symptoms WHERE date = ? ORDER BY timestamp DESC',
            [date]
        );
    },

    async getSymptomsInRange(startDate: string, endDate: string): Promise<Symptom[]> {
        const db = await dbRequest;
        return await db.getAllAsync<Symptom>(
            'SELECT * FROM symptoms WHERE date >= ? AND date <= ? ORDER BY date DESC, timestamp DESC',
            [startDate, endDate]
        );
    }
};
