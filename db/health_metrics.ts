import { dbRequest } from './index';

export interface HealthMetrics {
  date: string;
  recovery_score: number | null;
  strain_score: number | null;
  sleep_hours: number | null;
  sleep_deep_hours: number | null;
  sleep_rem_hours: number | null;
  sleep_light_hours: number | null;
  hrv: number | null;
  resting_hr: number | null;
  stress_level: number | null;
  synced_at: string | null;
  polar_user_id: string | null;
}

export class HealthMetricsRepository {
  /**
   * Get health metrics for a specific date
   */
  static async getMetrics(date: string): Promise<HealthMetrics | null> {
    const db = await dbRequest;
    const result = await db.getFirstAsync<HealthMetrics>(
      'SELECT * FROM health_metrics WHERE date = ?',
      [date]
    );
    return result || null;
  }

  /**
   * Get the most recent health metrics
   */
  static async getLatestMetrics(): Promise<HealthMetrics | null> {
    const db = await dbRequest;
    const result = await db.getFirstAsync<HealthMetrics>(
      'SELECT * FROM health_metrics ORDER BY date DESC LIMIT 1'
    );
    return result || null;
  }

  /**
   * Get health metrics for a date range
   */
  static async getMetricsRange(
    startDate: string,
    endDate: string
  ): Promise<HealthMetrics[]> {
    const db = await dbRequest;
    const results = await db.getAllAsync<HealthMetrics>(
      'SELECT * FROM health_metrics WHERE date BETWEEN ? AND ? ORDER BY date DESC',
      [startDate, endDate]
    );
    return results;
  }

  /**
   * Save or update health metrics for a date
   */
  static async saveMetrics(metrics: HealthMetrics): Promise<void> {
    const db = await dbRequest;
    await db.runAsync(
      `INSERT OR REPLACE INTO health_metrics (
        date, recovery_score, strain_score, sleep_hours,
        sleep_deep_hours, sleep_rem_hours, sleep_light_hours,
        hrv, resting_hr, stress_level, synced_at, polar_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        metrics.date,
        metrics.recovery_score,
        metrics.strain_score,
        metrics.sleep_hours,
        metrics.sleep_deep_hours,
        metrics.sleep_rem_hours,
        metrics.sleep_light_hours,
        metrics.hrv,
        metrics.resting_hr,
        metrics.stress_level,
        metrics.synced_at,
        metrics.polar_user_id,
      ]
    );
  }

  /**
   * Get the last sync timestamp
   */
  static async getLastSyncTime(): Promise<string | null> {
    const db = await dbRequest;
    const result = await db.getFirstAsync<{ synced_at: string }>(
      'SELECT synced_at FROM health_metrics WHERE synced_at IS NOT NULL ORDER BY synced_at DESC LIMIT 1'
    );
    return result?.synced_at || null;
  }

  /**
   * Delete all health metrics (for testing/reset)
   */
  static async deleteAll(): Promise<void> {
    const db = await dbRequest;
    await db.runAsync('DELETE FROM health_metrics');
  }
}
