import { dbRequest } from './index';

export const SettingsRepository = {
    async get(key: string): Promise<string | null> {
        const db = await dbRequest;
        const result = await db.getFirstAsync<{ value: string }>(
            'SELECT value FROM settings WHERE key = ?',
            [key]
        );
        return result?.value || null;
    },

    async set(key: string, value: string): Promise<void> {
        const db = await dbRequest;
        await db.runAsync(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
            [key, value]
        );
    }
};
