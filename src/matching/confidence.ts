import type { ConfidenceTier, ExtensionSettings, MatchSignals } from '@/shared/types';
import { clamp } from '@/shared/utils';

export function calculateConfidence(signals: MatchSignals, weights: ExtensionSettings['scoringWeights']): number {
  const score =
    signals.lexical * weights.lexical +
    signals.semantic * weights.semantic +
    signals.entity * weights.entity +
    signals.qualifier * weights.qualifier +
    signals.typeCompatibility * weights.typeCompatibility;

  if (signals.exactMatch) return clamp(Math.max(score, 0.95), 0, 1);
  if (signals.aliasMatch) return clamp(Math.max(score, 0.88), 0, 1);
  if (signals.canonicalMatch) return clamp(Math.max(score, 0.82), 0, 1);

  return clamp(score, 0, 1);
}

export function getConfidenceTier(
  confidence: number,
  thresholds: ExtensionSettings['confidenceThresholds'],
): ConfidenceTier {
  if (confidence >= thresholds.veryHigh) return 'very_high';
  if (confidence >= thresholds.high) return 'high';
  if (confidence >= thresholds.medium) return 'medium';
  return 'low';
}

export function shouldAutoFill(tier: ConfidenceTier, validated: boolean, isAmbiguous: boolean): boolean {
  if (isAmbiguous) return false;
  if (!validated) return false;
  return tier === 'very_high' || tier === 'high';
}

export function createEmptySignals(): MatchSignals {
  return {
    lexical: 0,
    semantic: 0,
    entity: 0,
    qualifier: 0,
    typeCompatibility: 0,
    exactMatch: false,
    aliasMatch: false,
    canonicalMatch: false,
  };
}
