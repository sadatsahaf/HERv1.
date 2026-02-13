import React from 'react';
import { ThreatLevel } from '../types';
import { THEME_COLORS } from '../constants';

interface ThreatBadgeProps {
  level: ThreatLevel;
  pulsing?: boolean;
}

const ThreatBadge: React.FC<ThreatBadgeProps> = ({ level, pulsing = false }) => {
  let bgColor = 'bg-gray-500';
  let textColor = 'text-white';
  let borderColor = 'border-gray-400';
  let glowColor = 'shadow-none';

  switch (level) {
    case ThreatLevel.SAFE:
      bgColor = 'bg-guardian-safe/20';
      textColor = 'text-guardian-safe';
      borderColor = 'border-guardian-safe/50';
      glowColor = 'shadow-[0_0_10px_rgba(0,163,255,0.4)]';
      break;
    case ThreatLevel.WARNING:
      bgColor = 'bg-guardian-warning/20';
      textColor = 'text-guardian-warning';
      borderColor = 'border-guardian-warning/50';
      glowColor = 'shadow-[0_0_10px_rgba(255,214,0,0.4)]';
      break;
    case ThreatLevel.DANGER:
      bgColor = 'bg-guardian-danger/20';
      textColor = 'text-guardian-danger';
      borderColor = 'border-guardian-danger/50';
      glowColor = 'shadow-[0_0_15px_rgba(255,0,0,0.6)]';
      break;
  }

  return (
    <span className={`
      relative inline-flex items-center px-3 py-1 rounded-full border ${borderColor} ${bgColor} ${textColor} text-xs font-bold uppercase tracking-wider
      ${pulsing && level === ThreatLevel.DANGER ? 'animate-pulse' : ''}
      ${glowColor}
    `}>
      {pulsing && (
        <span className="absolute flex h-2 w-2 top-0 right-0 -mt-1 -mr-1">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${textColor === 'text-guardian-danger' ? 'bg-red-500' : 'bg-blue-400'}`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${textColor === 'text-guardian-danger' ? 'bg-red-500' : 'bg-blue-500'}`}></span>
        </span>
      )}
      {level}
    </span>
  );
};

export default ThreatBadge;