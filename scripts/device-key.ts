import { deriveDeviceKey } from '../lib/deviceAuth.js';

const deviceId = process.argv[2];
const keyVersion = Number(process.argv[3] ?? '1');
const secret = process.env.DEVICE_KEY_SECRET;

if (!deviceId) {
  console.error('Usage: tsx scripts/device-key.ts <deviceId> [keyVersion]');
  process.exit(1);
}

if (!secret) {
  console.error('DEVICE_KEY_SECRET environment variable is required');
  process.exit(1);
}

if (!Number.isInteger(keyVersion) || keyVersion < 1) {
  console.error('keyVersion must be a positive integer');
  process.exit(1);
}

console.log(deriveDeviceKey(deviceId, keyVersion, secret));
