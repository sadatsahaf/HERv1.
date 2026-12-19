export interface ThresholdsConfig {
  heartRate: { low: number; high: number };
  oxygenLevel: { low: number; critical: number };
  stressLevel: { high: number };
  battery: { low: number; critical: number };
  eventHoldSec: number;
  cooldownSec: { VITALS: number; BATTERY: number };
  locationHistoryMax: number;
  staleAfterSec: number;
}

/**
 * Placeholder thresholds — NOT clinical guidance.
 * Tuned on hackathon day (Mon 14 Dec).
 */
export const THRESHOLDS: ThresholdsConfig = {
  heartRate: { low: 45, high: 120 },          // bpm
  oxygenLevel: { low: 92, critical: 88 },       // %
  stressLevel: { high: 80 },                    // 0–100
  battery: { low: 20, critical: 10 },           // %
  eventHoldSec: 600,                            // SOS/FALL keep status DANGER this long
  cooldownSec: { VITALS: 300, BATTERY: 900 },   // per condition bucket
  locationHistoryMax: 50,
  staleAfterSec: 300,                           // used by deviceStatus() helper
};
