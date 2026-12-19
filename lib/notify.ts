import type { Alert } from '../types.js';

/**
 * Notification seam (T-024).
 * Base implementation logs a redacted line only; FCM delivery is hackathon-day backlog.
 */
export async function notifyCircle(circleId: string, alert: Alert): Promise<void> {
  console.info(
    JSON.stringify({
      event: 'notifyCircle',
      circleId,
      alertId: alert.id,
      type: alert.type,
      severity: alert.severity,
    })
  );
}
