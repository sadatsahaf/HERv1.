
import React from 'react';
import { MonitoredIndividual, UserRole } from '../types';
import ThreatBadge from './ThreatBadge';
import { Icons } from '../constants';

interface PatientCardProps {
  patient: MonitoredIndividual;
  isSelected: boolean;
  onClick?: () => void;
  userRole?: UserRole;
}

const PatientCard: React.FC<PatientCardProps> = ({ patient, isSelected, onClick, userRole }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SAFE': return 'bg-guardian-safe';
      case 'WARNING': return 'bg-guardian-warning';
      case 'DANGER': return 'bg-guardian-danger';
      default: return 'bg-gray-500';
    }
  };

  const statusColor = getStatusColor(patient.status);
  const isDanger = patient.status === 'DANGER';
  const isStandardUser = userRole === 'USER';

  return (
    <div 
      onClick={onClick}
      className={`
        glass-panel p-4 rounded-2xl transition-all duration-300 relative overflow-hidden group
        ${isSelected ? 'glass-card-active ring-1 ring-guardian-safe/50' : 'hover:bg-white/5'}
        ${onClick ? 'cursor-pointer' : 'cursor-default'}
      `}
    >
      <div className="flex items-start gap-4">
        <div className="relative">
          <div className={`relative rounded-full p-0.5 ${isDanger ? 'animate-pulse bg-red-500/50' : ''}`}>
             <img 
              src={patient.photoUrl} 
              alt={patient.name} 
              className={`w-16 h-16 rounded-full object-cover border-2 transition-colors ${isDanger ? 'border-red-500' : 'border-white/10 group-hover:border-white/30'}`}
            />
          </div>
          
          {/* Pulsing effect behind status dot for danger */}
          {isDanger && (
            <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full ${statusColor} animate-ping opacity-75`}></div>
          )}
          
          {/* Status Dot on Avatar */}
          <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-[#0A0E14] ${statusColor}`}></div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center mb-1">
             <div className="flex items-center gap-2 min-w-0">
                {/* Status Dot next to Name */}
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${statusColor} shadow-[0_0_8px_currentColor]`}></div>
                <h3 className="font-semibold text-white truncate">{patient.name}</h3>
             </div>
             
             {/* Status Badge */}
             <div className="flex-shrink-0 ml-2">
               <ThreatBadge level={patient.status} />
             </div>
          </div>
          
          {!isStandardUser ? (
             <>
                <p className="text-sm text-gray-400 mb-2">{patient.condition} • Age {patient.age}</p>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Icons.Heart className="w-3 h-3 text-red-400" />
                    <span>{patient.vitals.heartRate} BPM</span>
                  </div>
                  <div className="flex items-center gap-1">
                     <Icons.Battery className={`w-3 h-3 ${patient.vitals.batteryLevel < 20 ? 'text-red-500' : 'text-green-400'}`} />
                    <span>{patient.vitals.batteryLevel}%</span>
                  </div>
                </div>
             </>
          ) : (
            // Standard User View: Expanded Vitals, Limited Details
            <div className="mt-2 grid grid-cols-2 gap-2">
               <div className="flex items-center gap-1.5 text-xs text-gray-300 bg-white/5 p-1.5 rounded-lg">
                  <Icons.Heart className="w-3 h-3 text-red-400" />
                  <span className="font-mono">{patient.vitals.heartRate} BPM</span>
               </div>
               <div className="flex items-center gap-1.5 text-xs text-gray-300 bg-white/5 p-1.5 rounded-lg">
                  <Icons.Activity className="w-3 h-3 text-blue-400" />
                  <span className="font-mono">{patient.vitals.oxygenLevel}% O2</span>
               </div>
               <div className="flex items-center gap-1.5 text-xs text-gray-300 bg-white/5 p-1.5 rounded-lg">
                  <Icons.Brain className="w-3 h-3 text-yellow-400" />
                  <span className="font-mono">{patient.vitals.stressLevel} STR</span>
               </div>
               <div className="flex items-center gap-1.5 text-xs text-gray-300 bg-white/5 p-1.5 rounded-lg">
                  <Icons.Battery className={`w-3 h-3 ${patient.vitals.batteryLevel < 20 ? 'text-red-500' : 'text-green-400'}`} />
                  <span className="font-mono">{patient.vitals.batteryLevel}%</span>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientCard;
