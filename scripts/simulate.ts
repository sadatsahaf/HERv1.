import { deriveDeviceKey } from '../lib/deviceAuth.js';

type Scenario = 'normal' | 'wander' | 'highhr' | 'lowbattery' | 'sos' | 'fall';

interface CliArgs {
  device: string;
  scenario: Scenario;
  url: string;
  intervalMs: number;
  key?: string;
}

const VALID_SCENARIOS: Scenario[] = ['normal', 'wander', 'highhr', 'lowbattery', 'sos', 'fall'];

function parseArgs(argv: string[]): CliArgs {
  let device = '';
  let scenario: Scenario | '' = '';
  let url = 'http://localhost:3000';
  let intervalMs = 1000;
  let key: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--device' && argv[i + 1]) {
      device = argv[++i];
    } else if (arg === '--scenario' && argv[i + 1]) {
      scenario = argv[++i] as Scenario;
    } else if (arg === '--url' && argv[i + 1]) {
      url = argv[++i];
    } else if (arg === '--interval' && argv[i + 1]) {
      intervalMs = Number(argv[++i]);
    } else if (arg === '--key' && argv[i + 1]) {
      key = argv[++i];
    }
  }

  if (!device || !VALID_SCENARIOS.includes(scenario as Scenario)) {
    console.error(
      `Usage: npm run simulate -- --device <id> --scenario <${VALID_SCENARIOS.join('|')}> [--url <base>] [--interval <ms>] [--key <hex>]`
    );
    process.exit(1);
  }

  if (!Number.isFinite(intervalMs) || intervalMs < 500) {
    intervalMs = 600; // Respect 500ms per-device rate limit
  }

  return {
    device,
    scenario: scenario as Scenario,
    url: url.replace(/\/+$/, ''),
    intervalMs,
    key,
  };
}

function buildScenarioPayloads(scenario: Scenario): Array<Record<string, unknown>> {
  const inside = { lat: 34.0522, lng: -118.2437 };
  const outside = { lat: 34.065, lng: -118.2437 };

  switch (scenario) {
    case 'normal':
      return [
        {
          location: inside,
          vitals: { heartRate: 74, oxygenLevel: 98, stressLevel: 22 },
          batteryLevel: 85,
        },
      ];
    case 'wander':
      return [
        { location: inside, vitals: { heartRate: 76, oxygenLevel: 97, stressLevel: 25 } },
        { location: outside, vitals: { heartRate: 88, oxygenLevel: 97, stressLevel: 45 } },
        { location: outside, vitals: { heartRate: 90, oxygenLevel: 96, stressLevel: 48 } },
        { location: inside, vitals: { heartRate: 75, oxygenLevel: 97, stressLevel: 28 } },
      ];
    case 'highhr':
      return [
        {
          location: inside,
          vitals: { heartRate: 138, oxygenLevel: 96, stressLevel: 55 },
        },
      ];
    case 'lowbattery':
      return [{ batteryLevel: 15 }];
    case 'sos':
      return [{ location: inside, event: 'SOS' }];
    case 'fall':
      return [{ location: inside, event: 'FALL' }];
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const secret = process.env.DEVICE_KEY_SECRET;
  const deviceKey = args.key ?? (secret ? deriveDeviceKey(args.device, 1, secret) : undefined);

  if (!deviceKey) {
    console.error('Provide --key or set DEVICE_KEY_SECRET');
    process.exit(1);
  }

  const payloads = buildScenarioPayloads(args.scenario);
  const endpoint = `${args.url}/api/ingest`;

  for (let i = 0; i < payloads.length; i++) {
    const body = {
      ts: new Date().toISOString(),
      ...payloads[i],
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-id': args.device,
        'x-device-key': deviceKey,
      },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    if (!res.ok) {
      console.error(`Step ${i + 1}/${payloads.length} HTTP ${res.status}: ${text}`);
      process.exit(1);
    }

    console.log(`Step ${i + 1}/${payloads.length} (${args.scenario}): ${text}`);
    if (i < payloads.length - 1) {
      await sleep(args.intervalMs);
    }
  }
}

main().catch((err) => {
  console.error('Simulator failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
