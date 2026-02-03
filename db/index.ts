import * as SQLite from 'expo-sqlite';

export const dbRequest = SQLite.openDatabaseAsync('cycle_health.db');

export async function initDatabase() {
    const db = await dbRequest;
    await db.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      created_at INTEGER,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS daily_logs (
      date TEXT PRIMARY KEY NOT NULL,
      bbt_value REAL,
      bbt_time TEXT,
      sleep_score INTEGER,
      recovery_score INTEGER,
      resting_hr INTEGER,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS food_entries (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      image_path TEXT,
      description_ai TEXT,
      description_user TEXT,
      meal_type TEXT,
      FOREIGN KEY (date) REFERENCES daily_logs (date)
    );

    CREATE TABLE IF NOT EXISTS symptoms (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      type TEXT NOT NULL,
      severity TEXT,
      notes TEXT,
      FOREIGN KEY (date) REFERENCES daily_logs (date)
    );

    CREATE TABLE IF NOT EXISTS alcohol_entries (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      drink_type TEXT NOT NULL,
      drink_name TEXT,
      quantity REAL NOT NULL DEFAULT 1,
      units REAL NOT NULL DEFAULT 1,
      notes TEXT,
      FOREIGN KEY (date) REFERENCES daily_logs (date)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS health_metrics (
      date TEXT PRIMARY KEY NOT NULL,
      recovery_score INTEGER,
      strain_score REAL,
      sleep_hours REAL,
      sleep_deep_hours REAL,
      sleep_rem_hours REAL,
      sleep_light_hours REAL,
      hrv INTEGER,
      resting_hr INTEGER,
      stress_level INTEGER,
      synced_at TEXT,
      polar_user_id TEXT
    );

    CREATE TABLE IF NOT EXISTS polar_auth (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      user_id TEXT,
      access_token TEXT,
      token_type TEXT,
      expires_at INTEGER,
      created_at TEXT
    );
  `);
}
