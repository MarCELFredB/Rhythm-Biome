/**
 * Polar Data Service
 *
 * Uses Polar AccessLink API v3 to fetch health data.
 * - Sleep and Nightly Recharge use direct GET endpoints (NOT transactions)
 * - Exercise uses GET /v3/exercises
 * - These endpoints use Bearer token auth, no user ID in path.
 */

import { PolarConfig } from '../config/polar';
import { PolarAuthService } from './polar-auth';
import { HealthMetrics, HealthMetricsRepository } from '../db/health_metrics';

interface SyncResult {
  dayssynced: number;
  sleepRecords: number;
  rechargeRecords: number;
  exerciseRecords: number;
  activityRecords: number;
  errors: string[];
  userId: string;
}

interface PolarSleepNight {
  date: string;
  sleep_start_time: string;
  sleep_end_time: string;
  light_sleep: number;   // seconds
  deep_sleep: number;    // seconds
  rem_sleep: number;     // seconds
  sleep_score?: number;
}

interface PolarRechargeNight {
  date: string;
  ans_charge: number;       // 0-100
  sleep_charge: number;     // 0-100
  hrv_avg: number;
  heart_rate_avg: number;
  nightly_recharge_status: number; // 1=compromised, 2=ok, 3=good
}

interface PolarExercise {
  id: number;
  start_time: string;
  duration: string;
  calories: number;
  distance: number;
  training_load: number;
  sport: string;
  heart_rate: { average: number; maximum: number };
}

interface PolarActivity {
  start_time: string;
  end_time?: string;
  date?: string;
  calories: number;
  active_calories: number;
  duration?: string;
  active_duration?: string;
  steps?: number;
  active_steps?: number;
  daily_activity?: number;
}

interface PolarContinuousHR {
  date: string;
  samples: { [time: string]: number };
}

export class PolarDataServiceSimple {
  /**
   * Make authenticated API request
   */
  private static async makeRequest<T>(endpoint: string): Promise<T | null> {
    const accessToken = await PolarAuthService.getAccessToken();
    if (!accessToken) {
      throw new Error('Not authenticated with Polar');
    }

    const response = await fetch(`${PolarConfig.apiBaseUrl}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (response.status === 204) {
      return null;
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Polar API ${response.status}: ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Sync health data from Polar.
   * Uses direct GET endpoints for sleep and nightly recharge (no transactions needed).
   */
  static async syncHealthData(): Promise<SyncResult> {
    const userId = await PolarAuthService.getPolarUserId();
    if (!userId) throw new Error('No Polar user ID');

    const dataByDate = new Map<string, Partial<HealthMetrics>>();
    let sleepRecords = 0;
    let rechargeRecords = 0;
    let exerciseRecords = 0;
    let activityRecords = 0;
    const errors: string[] = [];

    // Step 0: Verify user is properly registered with Polar AccessLink
    try {
      const userInfo = await PolarAuthService.verifyUserRegistration();
      if (userInfo) {
        errors.push(`User verified: ${userInfo.polarUserId} (registered: ${userInfo.registrationDate || 'unknown'})`);
      } else {
        // User not registered — attempt to register now
        errors.push('User not found in Polar, attempting registration...');
        const accessToken = await PolarAuthService.getAccessToken();
        if (accessToken) {
          try {
            const regResult = await PolarAuthService.registerUser(accessToken);
            if (regResult.isNewRegistration) {
              errors.push(`New registration successful: ${regResult.polarUserId}`);
            } else {
              errors.push('Registration returned 409 (already registered)');
            }
          } catch (regError) {
            errors.push(`Registration failed: ${regError instanceof Error ? regError.message : String(regError)}`);
          }
        }
      }
    } catch (verifyError) {
      errors.push(`User verification failed: ${verifyError instanceof Error ? verifyError.message : String(verifyError)}`);
    }

    // 1. Fetch sleep data (last 28 days) — direct endpoint, no transactions
    try {
      const sleepResponse = await this.makeRequest<any>('/users/sleep');
      if (sleepResponse) {
        // Discover the response shape
        const keys = Object.keys(sleepResponse);
        errors.push(`Sleep keys: ${keys.join(', ')} | isArray: ${Array.isArray(sleepResponse)}`);

        // Try to find the array of sleep nights
        const nights: PolarSleepNight[] = Array.isArray(sleepResponse)
          ? sleepResponse
          : sleepResponse.nights || sleepResponse.sleep || sleepResponse[keys[0]];

        if (Array.isArray(nights)) {
          for (const night of nights) {
            const date = night.date;
            if (!date) continue;
            const existing = dataByDate.get(date) || {};
            dataByDate.set(date, {
              ...existing,
              date,
              sleep_hours: (night.light_sleep + night.deep_sleep + night.rem_sleep) / 3600,
              sleep_deep_hours: night.deep_sleep / 3600,
              sleep_rem_hours: night.rem_sleep / 3600,
              sleep_light_hours: night.light_sleep / 3600,
            });
            sleepRecords++;
          }
          if (nights.length > 0) {
            errors.push(`Sleep sample: ${JSON.stringify(nights[0]).slice(0, 200)}`);
          }
        }
      } else {
        errors.push('Sleep: response was null (204)');
      }
    } catch (e) {
      errors.push(`Sleep: ${e instanceof Error ? e.message : String(e)}`);
    }

    // 2. Fetch nightly recharge data (last 28 days) — direct endpoint, no transactions
    try {
      const rechargeResponse = await this.makeRequest<any>('/users/nightly-recharge');
      if (rechargeResponse) {
        const keys = Object.keys(rechargeResponse);
        errors.push(`Recharge keys: ${keys.join(', ')} | isArray: ${Array.isArray(rechargeResponse)}`);

        const recharges: PolarRechargeNight[] = Array.isArray(rechargeResponse)
          ? rechargeResponse
          : rechargeResponse.recharges || rechargeResponse[keys[0]];

        if (Array.isArray(recharges)) {
          for (const recharge of recharges) {
            const date = recharge.date;
            if (!date) continue;
            const existing = dataByDate.get(date) || {};
            const recoveryScore = Math.round((recharge.ans_charge + recharge.sleep_charge) / 2);
            const stressLevel = Math.max(0, Math.min(100, 100 - (recharge.hrv_avg / 2)));

            dataByDate.set(date, {
              ...existing,
              date,
              recovery_score: recoveryScore,
              hrv: Math.round(recharge.hrv_avg),
              resting_hr: Math.round(recharge.heart_rate_avg),
              stress_level: Math.round(stressLevel),
            });
            rechargeRecords++;
          }
          if (recharges.length > 0) {
            errors.push(`Recharge sample: ${JSON.stringify(recharges[0]).slice(0, 200)}`);
          }
        }
      } else {
        errors.push('Recharge: response was null (204)');
      }
    } catch (e) {
      errors.push(`Recharge: ${e instanceof Error ? e.message : String(e)}`);
    }

    // 3. Fetch exercises — direct endpoint
    try {
      const exerciseResponse = await this.makeRequest<any>('/exercises');
      if (exerciseResponse) {
        errors.push(`Exercise keys: ${Array.isArray(exerciseResponse) ? 'array' : Object.keys(exerciseResponse).join(', ')}`);

        const exercises: PolarExercise[] = Array.isArray(exerciseResponse)
          ? exerciseResponse
          : exerciseResponse.exercises || exerciseResponse[Object.keys(exerciseResponse)[0]];

        if (Array.isArray(exercises)) {
          for (const exercise of exercises) {
            const date = exercise.start_time?.split('T')[0];
            if (!date) continue;
            const existing = dataByDate.get(date) || {};

            const trainingLoad = exercise.training_load || 0;
            const strainScore = Math.min(21, Math.round((trainingLoad / 300) * 21 * 10) / 10);

            const existingStrain = existing.strain_score || 0;
            dataByDate.set(date, {
              ...existing,
              date,
              strain_score: Math.min(21, Math.round((existingStrain + strainScore) * 10) / 10),
            });
            exerciseRecords++;
          }
        }
      } else {
        errors.push('Exercise: response was null (204)');
      }
    } catch (e) {
      errors.push(`Exercise: ${e instanceof Error ? e.message : String(e)}`);
    }

    // 4. Fetch daily activity data (last 28 days)
    try {
      // Use the correct endpoint: /users/activities (plural, no params needed)
      const activityResponse = await this.makeRequest<any>('/users/activities');
      if (activityResponse) {
        const keys = Object.keys(activityResponse);
        errors.push(`Activity keys: ${keys.join(', ')} | isArray: ${Array.isArray(activityResponse)}`);

        const activities: PolarActivity[] = Array.isArray(activityResponse)
          ? activityResponse
          : activityResponse.activity || activityResponse.activities || activityResponse.activity_log || activityResponse[keys[0]];

        if (Array.isArray(activities)) {
          for (const activity of activities) {
            // Activity uses start_time, not date
            const date = activity.date || (activity.start_time ? activity.start_time.split('T')[0] : null);
            if (!date) continue;
            const existing = dataByDate.get(date) || {};

            // Activity can contribute to strain estimate if no exercise data
            // More steps/active calories = higher estimated strain
            const activeCalories = activity.active_calories || 0;
            const estimatedStrain = Math.min(21, Math.round((activeCalories / 500) * 10) / 10);

            dataByDate.set(date, {
              ...existing,
              date,
              // Only set strain if not already set from exercise
              strain_score: existing.strain_score ?? estimatedStrain,
            });
            activityRecords++;
          }
          if (activities.length > 0) {
            errors.push(`Activity sample: ${JSON.stringify(activities[0]).slice(0, 200)}`);
          }
        }
      } else {
        errors.push('Activity: response was null (204)');
      }
    } catch (e) {
      errors.push(`Activity: ${e instanceof Error ? e.message : String(e)}`);
    }

    // 5. Fetch continuous heart rate (can provide resting HR estimate)
    try {
      // ContinuousHR with range requires BOTH from AND to query parameters
      const today = new Date();
      const fromDate = today.toISOString().split('T')[0];
      const toDate = fromDate; // Same day
      const hrResponse = await this.makeRequest<any>(`/users/continuous-heart-rate?from=${fromDate}&to=${toDate}`);
      if (hrResponse) {
        const keys = Object.keys(hrResponse);
        errors.push(`ContinuousHR keys: ${keys.join(', ')} | isArray: ${Array.isArray(hrResponse)}`);

        // The response contains date and samples object
        const hrData = hrResponse;
        if (hrData.date && hrData.samples) {
          const date = hrData.date;
          const samples = hrData.samples;
          const hrValues = Object.values(samples) as number[];

          if (hrValues.length > 0) {
            // Calculate resting HR as the lowest values (typically during rest/sleep)
            const sortedHR = [...hrValues].sort((a, b) => a - b);
            const restingHR = Math.round(sortedHR.slice(0, Math.ceil(sortedHR.length * 0.1)).reduce((a, b) => a + b, 0) / Math.ceil(sortedHR.length * 0.1));

            const existing = dataByDate.get(date) || {};
            if (!existing.resting_hr) {
              dataByDate.set(date, {
                ...existing,
                date,
                resting_hr: restingHR,
              });
              errors.push(`ContinuousHR: calculated resting HR ${restingHR} from ${hrValues.length} samples`);
            }
          }
        }
      } else {
        errors.push('ContinuousHR: response was null (204)');
      }
    } catch (e) {
      errors.push(`ContinuousHR: ${e instanceof Error ? e.message : String(e)}`);
    }

    // 6. Save all fetched data to database
    const syncedAt = new Date().toISOString();
    for (const [date, metrics] of dataByDate) {
      const completeMetrics: HealthMetrics = {
        date,
        recovery_score: metrics.recovery_score ?? null,
        strain_score: metrics.strain_score ?? null,
        sleep_hours: metrics.sleep_hours ?? null,
        sleep_deep_hours: metrics.sleep_deep_hours ?? null,
        sleep_rem_hours: metrics.sleep_rem_hours ?? null,
        sleep_light_hours: metrics.sleep_light_hours ?? null,
        hrv: metrics.hrv ?? null,
        resting_hr: metrics.resting_hr ?? null,
        stress_level: metrics.stress_level ?? null,
        synced_at: syncedAt,
        polar_user_id: userId,
      };

      await HealthMetricsRepository.saveMetrics(completeMetrics);
    }

    return {
      dayssynced: dataByDate.size,
      sleepRecords,
      rechargeRecords,
      exerciseRecords,
      activityRecords,
      errors,
      userId,
    };
  }
}
