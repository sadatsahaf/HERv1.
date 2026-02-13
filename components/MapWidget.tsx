
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MonitoredIndividual, ThreatLevel, Coordinates, SafeZone, LocationPoint, UserRole } from '../types';
import { Icons } from '../constants';

interface MapWidgetProps {
  patient: MonitoredIndividual;
  onUpdatePatient: (updated: MonitoredIndividual) => void;
  userRole?: UserRole;
}

// Map Scale
const METERS_PER_PIXEL = 5;
const EARTH_RADIUS_METERS = 6378137;

type EditMode = 'NONE' | 'DRAW_POLYGON' | 'EDIT_ZONES';
type TimeWindow = '1H' | '24H' | '7D';

const MapWidget: React.FC<MapWidgetProps> = ({ patient, onUpdatePatient, userRole }) => {
  const [editMode, setEditMode] = useState<EditMode>('NONE');
  const [showHistory, setShowHistory] = useState(false);
  
  // History Filters
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('24H');
  const [showEventsOnly, setShowEventsOnly] = useState(false);
  
  // For Drawing
  const [newPolygonPoints, setNewPolygonPoints] = useState<Coordinates[]>([]);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  
  // The center of the "Viewport" - initially the patient's location
  const [viewCenter, setViewCenter] = useState<Coordinates>(patient.location);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight
      });
    }
  }, []);

  // Update view center when patient moves (unless we are editing)
  useEffect(() => {
    if (editMode === 'NONE') {
      setViewCenter(patient.location);
    }
  }, [patient.location, editMode]);

  // Coordinate math: Project Lat/Lng to Pixel coordinates relative to center
  const project = (coord: Coordinates) => {
    const dLat = coord.lat - viewCenter.lat;
    const dLng = coord.lng - viewCenter.lng;
    
    const dLatMeters = dLat * (Math.PI / 180) * EARTH_RADIUS_METERS;
    const dLngMeters = dLng * (Math.PI / 180) * EARTH_RADIUS_METERS * Math.cos(viewCenter.lat * Math.PI / 180);

    const x = (dLngMeters / METERS_PER_PIXEL) + (dimensions.width / 2);
    const y = -(dLatMeters / METERS_PER_PIXEL) + (dimensions.height / 2);
    
    return { x, y };
  };

  const inverseProject = (x: number, y: number) => {
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    
    const dxPixels = x - centerX;
    const dyPixels = y - centerY;
    
    const dLngMeters = dxPixels * METERS_PER_PIXEL;
    const dLatMeters = -dyPixels * METERS_PER_PIXEL;
    
    const dLat = (dLatMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
    const dLng = (dLngMeters / (EARTH_RADIUS_METERS * Math.cos(viewCenter.lat * Math.PI / 180))) * (180 / Math.PI);
    
    return {
      lat: viewCenter.lat + dLat,
      lng: viewCenter.lng + dLng
    };
  };

  const handleMapClick = (e: React.MouseEvent) => {
    if (editMode !== 'DRAW_POLYGON' || !containerRef.current || showDiscardConfirm) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const coord = inverseProject(x, y);
    setNewPolygonPoints(prev => [...prev, coord]);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (editMode === 'DRAW_POLYGON' && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCursorPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
  };

  const finishPolygon = () => {
    if (newPolygonPoints.length < 3) return; // Need at least 3 points
    
    const newZone: SafeZone = {
      id: `z-${Date.now()}`,
      type: 'POLYGON',
      points: newPolygonPoints
    };
    
    onUpdatePatient({
      ...patient,
      safeZones: [...patient.safeZones, newZone]
    });
    
    setNewPolygonPoints([]);
    setEditMode('NONE');
  };

  const addCircularZone = () => {
    // Adds a default circle at current view center
    const newZone: SafeZone = {
      id: `z-${Date.now()}`,
      type: 'CIRCLE',
      points: [viewCenter],
      radius: 300 // Default 300m
    };
    onUpdatePatient({
      ...patient,
      safeZones: [...patient.safeZones, newZone]
    });
  };

  const deleteZone = (id: string) => {
    onUpdatePatient({
      ...patient,
      safeZones: patient.safeZones.filter(z => z.id !== id)
    });
  };

  const cancelDraw = () => {
    if (newPolygonPoints.length > 1) {
      setShowDiscardConfirm(true);
    } else {
      setNewPolygonPoints([]);
      setEditMode('NONE');
    }
  };

  // --- Filtered History Logic ---
  const filteredHistory = useMemo(() => {
    const now = new Date();
    const cutoff = new Date();
    
    if (timeWindow === '1H') cutoff.setHours(now.getHours() - 1);
    else if (timeWindow === '24H') cutoff.setHours(now.getHours() - 24);
    else if (timeWindow === '7D') cutoff.setDate(now.getDate() - 7);

    return patient.locationHistory.filter(p => {
      const timeMatch = new Date(p.timestamp) >= cutoff;
      return timeMatch;
    });
  }, [patient.locationHistory, timeWindow]);

  // --- Rendering Helpers ---
  
  const getPolygonPath = (points: Coordinates[]) => {
    if (points.length === 0) return '';
    return points.map((p, i) => {
      const pos = project(p);
      return `${i === 0 ? 'M' : 'L'} ${pos.x},${pos.y}`;
    }).join(' ') + ' Z';
  };

  const getRoutePath = (points: Coordinates[]) => {
    if (points.length === 0) return '';
    return points.map((p, i) => {
      const pos = project(p);
      return `${i === 0 ? 'M' : 'L'} ${pos.x},${pos.y}`;
    }).join(' ');
  };

  const patientPos = project(patient.location);
  const isStandardUser = userRole === 'USER';

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full min-h-[300px] bg-[#0f141c] rounded-xl overflow-hidden border border-white/5 shadow-inner group select-none
        ${editMode === 'DRAW_POLYGON' ? 'cursor-crosshair' : 'cursor-default'}
      `}
      onClick={handleMapClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCursorPos({x: -1000, y: -1000})}
    >
      {/* Dynamic Grid Background (updates with center) */}
      <div className="absolute inset-0 opacity-20 pointer-events-none" 
           style={{ 
             backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', 
             backgroundSize: '40px 40px',
             backgroundPosition: `${-(viewCenter.lng * 20000) % 40}px ${(viewCenter.lat * 20000) % 40}px` 
           }}>
      </div>

      {/* SVG Overlay for Zones and Routes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        
        {/* Render Existing Safe Zones */}
        {patient.safeZones.map(zone => {
          if (zone.type === 'CIRCLE') {
            const center = project(zone.points[0]);
            const r = (zone.radius || 100) / METERS_PER_PIXEL;
            return (
              <circle 
                key={zone.id}
                cx={center.x} cy={center.y} r={r}
                fill="rgba(0, 163, 255, 0.1)"
                stroke="rgba(0, 163, 255, 0.4)"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
            );
          } else {
            return (
              <path 
                key={zone.id}
                d={getPolygonPath(zone.points)}
                fill="rgba(0, 163, 255, 0.1)"
                stroke="rgba(0, 163, 255, 0.4)"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
            );
          }
        })}

        {/* Render History Route (Hidden for Standard Users) */}
        {!isStandardUser && showHistory && (
          <>
            {/* The base route line (only if not filtering strictly by event points which are discrete) */}
            {!showEventsOnly && (
              <path 
                d={getRoutePath(filteredHistory)}
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="2"
                strokeDasharray="6 4"
                opacity="0.4"
              />
            )}

            {/* Event Markers or Points */}
            {filteredHistory.map((p, i) => {
              const pos = project(p);
              const isEvent = p.type !== 'NORMAL';
              if (showEventsOnly && !isEvent) return null;

              if (isEvent) {
                const color = p.type === 'GEOFENCE_BREACH' ? '#FFD600' : (p.type === 'SOS' || p.type === 'FALL') ? '#FF0000' : '#FFF';
                return (
                  <g key={i}>
                     <circle cx={pos.x} cy={pos.y} r={4} fill={color} stroke="white" strokeWidth="1" />
                     <circle cx={pos.x} cy={pos.y} r={8} fill={color} opacity="0.3" className="animate-pulse" />
                  </g>
                );
              }
              
              // Small dot for normal points if path is visible
              return !showEventsOnly && i % 2 === 0 ? <circle key={i} cx={pos.x} cy={pos.y} r={1.5} fill="#6B7280" /> : null;
            })}
          </>
        )}

        {/* Render Polygon currently being drawn */}
        {editMode === 'DRAW_POLYGON' && newPolygonPoints.length > 0 && (
          <>
            <path 
              d={getRoutePath(newPolygonPoints)} // Use open path while drawing
              fill="rgba(255, 214, 0, 0.1)"
              stroke="#FFD600"
              strokeWidth="2"
            />
            {newPolygonPoints.map((p, i) => {
              const pos = project(p);
              return <circle key={i} cx={pos.x} cy={pos.y} r={4} fill="#FFD600" />
            })}
          </>
        )}
      </svg>
      
      {/* Drawing Instructions Tooltip */}
      {editMode === 'DRAW_POLYGON' && (
        <div 
          className="absolute pointer-events-none z-50 px-2 py-1 rounded bg-black/90 border border-white/20 text-[10px] text-white shadow-xl whitespace-nowrap transform -translate-x-1/2 -translate-y-full mt-[-15px]"
          style={{ left: cursorPos.x, top: cursorPos.y }}
        >
            {newPolygonPoints.length === 0 && "Click to start polygon"}
            {newPolygonPoints.length > 0 && newPolygonPoints.length < 3 && "Click to add point"}
            {newPolygonPoints.length >= 3 && "Add point or click Finish"}
        </div>
      )}

      {/* Discard Confirmation Dialog */}
      {showDiscardConfirm && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#0A0E14] border border-white/10 p-4 rounded-xl shadow-2xl text-center w-48 animate-in zoom-in-95">
                <h4 className="text-sm font-bold text-white mb-1">Discard Shape?</h4>
                <p className="text-[10px] text-gray-400 mb-3">You have unsaved points.</p>
                <div className="flex gap-2 justify-center">
                    <button 
                        onClick={() => setShowDiscardConfirm(false)}
                        className="flex-1 px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-gray-300 transition-colors"
                    >
                        Keep
                    </button>
                    <button 
                        onClick={() => {
                            setNewPolygonPoints([]);
                            setEditMode('NONE');
                            setShowDiscardConfirm(false);
                        }}
                        className="flex-1 px-3 py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-xs text-red-400 border border-red-500/30 transition-colors"
                    >
                        Discard
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Patient Marker (Hidden for Standard Users) */}
      {!isStandardUser && (
        <div 
          className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out pointer-events-none z-10"
          style={{ left: patientPos.x, top: patientPos.y }}
        >
          <div className="relative">
             <div className={`absolute -inset-4 rounded-full ${patient.status === 'SAFE' ? 'bg-guardian-safe' : 'bg-red-500'} opacity-20 animate-ping`}></div>
             <div className={`w-8 h-8 rounded-full ${patient.status === 'SAFE' ? 'bg-guardian-safe' : 'bg-red-500'} border-2 border-white shadow-lg flex items-center justify-center`}>
               <img src={patient.photoUrl} alt="marker" className="w-full h-full object-cover rounded-full opacity-90" />
             </div>
          </div>
        </div>
      )}

      {/* Editing UI: Zone Deletion Overlays */}
      {editMode === 'EDIT_ZONES' && patient.safeZones.map(zone => {
         let pos = { x: 0, y: 0 };
         if (zone.type === 'CIRCLE') {
           pos = project(zone.points[0]);
         } else if (zone.points.length > 0) {
           pos = project(zone.points[0]);
         }
         return (
           <button
             key={zone.id}
             onClick={(e) => { e.stopPropagation(); deleteZone(zone.id); }}
             className="absolute w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white shadow-md z-20 hover:scale-110 transition-transform"
             style={{ left: pos.x, top: pos.y, transform: 'translate(-50%, -50%)' }}
           >
             <Icons.Trash className="w-3 h-3" />
           </button>
         );
      })}

      {/* Controls Bar (Limited for Standard Users) */}
      <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end pointer-events-none">
         
         {/* Left: History & Mode Indicators */}
         <div className="flex flex-col gap-2 pointer-events-auto">
            {(!isStandardUser && showHistory) && (
              <div className="bg-black/80 backdrop-blur rounded-xl border border-white/10 p-2 flex flex-col gap-2 animate-in slide-in-from-left-2 mb-1">
                 <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
                    {(['1H', '24H', '7D'] as TimeWindow[]).map(t => (
                      <button 
                        key={t}
                        onClick={() => setTimeWindow(t)}
                        className={`flex-1 px-2 py-1 text-[10px] rounded font-medium transition-colors ${timeWindow === t ? 'bg-guardian-safe text-white' : 'text-gray-400 hover:bg-white/10'}`}
                      >
                        {t}
                      </button>
                    ))}
                 </div>
                 <button 
                   onClick={() => setShowEventsOnly(!showEventsOnly)}
                   className={`flex items-center gap-2 px-2 py-1 rounded text-[10px] transition-colors ${showEventsOnly ? 'bg-guardian-warning/20 text-guardian-warning border border-guardian-warning/30' : 'text-gray-400 hover:bg-white/10'}`}
                 >
                   <Icons.Filter className="w-3 h-3" />
                   {showEventsOnly ? 'Events Only' : 'All Points'}
                 </button>
              </div>
            )}
            
            {!isStandardUser && (
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className={`p-2 rounded-lg backdrop-blur border transition-colors flex items-center gap-2 w-fit
                  ${showHistory ? 'bg-guardian-safe text-white border-guardian-safe' : 'bg-black/40 text-gray-400 border-white/10 hover:bg-white/10'}
                `}
              >
                <Icons.History className="w-4 h-4" />
                <span className="text-xs font-semibold">{showHistory ? 'Hide Route' : 'Show Route'}</span>
              </button>
            )}
         </div>

         {/* Right: Editing Controls */}
         {!isStandardUser && (
           <div className="flex flex-col gap-2 pointer-events-auto items-end">
              {editMode === 'NONE' ? (
                <button 
                  onClick={() => setEditMode('EDIT_ZONES')}
                  className="bg-black/60 backdrop-blur hover:bg-guardian-safe text-white px-3 py-2 rounded-lg transition-all border border-white/10 flex items-center gap-2"
                >
                  <Icons.Shield className="w-4 h-4" />
                  <span className="text-xs font-bold">Manage Zones</span>
                </button>
              ) : editMode === 'DRAW_POLYGON' ? (
                <div className="bg-black/80 backdrop-blur rounded-xl border border-white/10 p-2 flex flex-col gap-2 animate-in slide-in-from-bottom-2">
                   <p className="text-[10px] text-gray-400 text-center px-2">Click map to add points</p>
                   <div className="flex gap-2">
                      <button onClick={cancelDraw} className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs text-white">Cancel</button>
                      <button onClick={finishPolygon} className="px-3 py-1.5 rounded bg-guardian-warning hover:bg-yellow-400 text-xs text-black font-bold flex items-center gap-1">
                        <Icons.Plus className="w-3 h-3" /> Finish
                      </button>
                   </div>
                </div>
              ) : (
                // EDIT_ZONES Mode
                <div className="bg-black/80 backdrop-blur rounded-xl border border-white/10 p-2 flex flex-col gap-2 animate-in slide-in-from-bottom-2">
                   <div className="flex gap-2">
                      <button onClick={addCircularZone} className="flex-1 px-3 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-white flex items-center justify-center gap-2">
                         <Icons.Circle className="w-3 h-3" /> + Circle
                      </button>
                      <button onClick={() => setEditMode('DRAW_POLYGON')} className="flex-1 px-3 py-2 rounded bg-white/10 hover:bg-white/20 text-xs text-white flex items-center justify-center gap-2">
                         <Icons.Hexagon className="w-3 h-3" /> + Polygon
                      </button>
                   </div>
                   <button onClick={() => setEditMode('NONE')} className="w-full px-3 py-2 rounded bg-guardian-safe hover:bg-blue-600 text-xs text-white font-bold">
                      Done
                   </button>
                </div>
              )}
           </div>
         )}
      </div>
      
      {/* Top Left Status */}
      <div className="absolute top-4 left-4 flex gap-2 pointer-events-none">
         <div className="flex items-center gap-2 bg-black/40 backdrop-blur px-3 py-1 rounded-full border border-white/10">
            <Icons.MapPin className={`w-3 h-3 ${editMode !== 'NONE' ? 'text-guardian-warning' : 'text-guardian-safe'}`} />
            <span className="text-xs text-gray-300">
               {isStandardUser ? 'Safe Zone Map' : (editMode === 'DRAW_POLYGON' ? 'Drawing Custom Zone...' : editMode === 'EDIT_ZONES' ? 'Editing Safe Zones' : 'Live GPS Tracking')}
            </span>
         </div>
         {(!isStandardUser && showHistory) && (
           <div className="flex items-center gap-2 bg-black/40 backdrop-blur px-3 py-1 rounded-full border border-white/10 animate-in fade-in">
             <Icons.Calendar className="w-3 h-3 text-gray-400" />
             <span className="text-xs text-gray-300">History: {timeWindow}</span>
           </div>
         )}
      </div>

    </div>
  );
};

export default MapWidget;
