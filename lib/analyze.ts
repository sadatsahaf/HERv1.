import { GoogleGenAI } from '@google/genai';
import type { Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';
import type { AiInsight, MonitoredIndividual } from '../types.js';
import { getAdminDb } from './firebaseAdmin.js';
import { HttpError } from './http.js';

export const analyzeBodySchema = z
  .object({
    circleId: z.string().min(1),
    patientId: z.string().min(1),
  })
  .strict();

export const aiOutputSchema = z.object({
  summary: z.string().min(1),
  threatAnalysis: z.string().min(1),
  recommendations: z.array(z.string().min(1)).length(3),
});

export interface AnalyzeResponse extends AiInsight {
  source: 'gemini' | 'fallback';
}

export const FALLBACK_INSIGHT: AnalyzeResponse = {
  summary: 'Automated insight is unavailable right now.',
  threatAnalysis: 'Review vitals and location manually.',
  recommendations: [
    'Check on the person directly.',
    'Confirm the device is charged and connected.',
    'Contact their doctor if you are concerned.',
  ],
  source: 'fallback',
};

export interface MinimalPatientPayload {
  name: string;
  age: number;
  condition: string;
  status: string;
  geofenceState: string;
  notes: string;
  vitals: {
    heartRate: number;
    oxygenLevel: number;
    stressLevel: number;
    batteryLevel: number;
  };
}

export function buildMinimalPayload(patient: MonitoredIndividual): MinimalPatientPayload {
  return {
    name: patient.name,
    age: patient.age,
    condition: patient.condition,
    status: patient.status,
    geofenceState: patient.geofenceState ?? 'UNKNOWN',
    notes: (patient.notes ?? '').slice(0, 500),
    vitals: {
      heartRate: patient.vitals.heartRate,
      oxygenLevel: patient.vitals.oxygenLevel,
      stressLevel: patient.vitals.stressLevel,
      batteryLevel: patient.vitals.batteryLevel,
    },
  };
}

function buildPrompt(payload: MinimalPatientPayload): string {
  return [
    'You are the HERCULES caregiver-safety assistant. You are NOT a doctor and must NOT provide medical diagnosis or treatment.',
    'Include one brief line noting that these insights are informational only.',
    'Return valid JSON only with keys: "summary" (string), "threatAnalysis" (string), "recommendations" (array of exactly 3 practical caregiver recommendations).',
    '',
    `Monitored person summary: ${JSON.stringify(payload)}`,
  ].join('\n');
}

export type GenerateContentFn = (prompt: string, model: string, apiKey: string) => Promise<string | undefined>;

async function defaultGenerateContent(
  prompt: string,
  model: string,
  apiKey: string
): Promise<string | undefined> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });
  return response.text;
}

export interface AnalyzeOptions {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  generateFn?: GenerateContentFn;
}

export async function analyzePatient(
  patient: MonitoredIndividual,
  options: AnalyzeOptions = {}
): Promise<AnalyzeResponse> {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY;
  const model = options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const timeoutMs = options.timeoutMs ?? 15_000;
  const generateFn = options.generateFn ?? defaultGenerateContent;

  if (!apiKey) {
    return FALLBACK_INSIGHT;
  }

  const payload = buildMinimalPayload(patient);
  const prompt = buildPrompt(payload);

  try {
    const rawText = await Promise.race([
      generateFn(prompt, model, apiKey),
      new Promise<undefined>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini request timed out')), timeoutMs)
      ),
    ]);

    if (!rawText) return FALLBACK_INSIGHT;

    const parsedJson = JSON.parse(rawText) as unknown;
    const validated = aiOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return FALLBACK_INSIGHT;
    }

    return {
      ...validated.data,
      source: 'gemini',
    };
  } catch {
    return FALLBACK_INSIGHT;
  }
}

const userWindowMap = new Map<string, number[]>();

export function enforceAnalyzeRateLimit(uid: string, nowMs = Date.now()): void {
  const windowStart = nowMs - 60_000;
  const recent = (userWindowMap.get(uid) ?? []).filter((t) => t > windowStart);
  if (recent.length >= 10) {
    throw new HttpError(429, 'rate_limited', 'Too many analysis requests; try again shortly');
  }
  recent.push(nowMs);
  userWindowMap.set(uid, recent);
}

export async function loadCirclePatient(
  circleId: string,
  patientId: string,
  db: Firestore = getAdminDb()
): Promise<MonitoredIndividual> {
  const snap = await db
    .collection('circles')
    .doc(circleId)
    .collection('patients')
    .doc(patientId)
    .get();

  if (!snap.exists) {
    throw new HttpError(404, 'not_found', 'Patient not found');
  }

  return {
    id: snap.id,
    ...(snap.data() as Omit<MonitoredIndividual, 'id'>),
  };
}
