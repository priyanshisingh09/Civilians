import React, { useState, useMemo } from 'react';
import { 
  SlidersHorizontal, MapPin, Compass, Search, ShieldCheck, CheckCircle, 
  Flame, Filter, Info, Eye, ThumbsUp, Building2, Activity, Users, Wind, Zap, AlertTriangle, HelpCircle
} from 'lucide-react';
import { Complaint, IssueCategory, SeverityLevel, ComplaintStatus } from '../types';
import { formatCategory, getSeverityBadgeColor, getStatusBadgeColor, getDistanceInMeters } from '../lib/utils';
import { WARDS } from '../lib/constants';

interface InteractiveMapProps {
  complaints: Complaint[];
  userLocation: { latitude: number; longitude: number };
  onVote: (complaintId: string) => void;
  onVerify: (complaintId: string) => void;
  currentUserUid: string;
}

const SVG_WIDTH = 800;
const SVG_HEIGHT = 450;

const WARD_PROFILES: Record<string, {
  name: string;
  councillor: string;
  party: string;
  health: number;
  failureRisk: string;
  crew: string;
  volunteers: number;
  areaSize: string;
  budgetAllocation: string;
  priorityConcern: string;
}> = {
  ward_midtown: {
    name: 'Midtown Sector',
    councillor: 'Carlos Rivera',
    party: 'Civic Modern Coalition',
    health: 81,
    failureRisk: 'Asphalt Heat Fractures & Sidewalk Cracking',
    crew: 'Midtown Repair Crew - Squad 4',
    volunteers: 142,
    areaSize: '12.4 sq. km',
    budgetAllocation: '$240,000 Annual',
    priorityConcern: 'Road Defect Prevention & Pedestrian Signage'
  },
  ward_downtown: {
    name: 'Downtown Ward',
    councillor: 'Councilman Marcus Vance',
    party: 'Progressive Urban Alliance',
    health: 76,
    failureRisk: 'Undergrade Storm Drain Silt Blockages',
    crew: 'Downtown Heavy Cleanup - Sector B',
    volunteers: 95,
    areaSize: '18.1 sq. km',
    budgetAllocation: '$310,000 Annual',
    priorityConcern: 'Sewer Line Hydraulic Outflows'
  },
  ward_tribeca: {
    name: 'Tribeca District',
    councillor: 'Councilwoman Sarah Jenkins',
    party: 'Green Infrastructure Alliance',
    health: 89,
    failureRisk: 'Lux Lumens Power Grid Fluctuations',
    crew: 'Safe Streets Luminary - Squad 10',
    volunteers: 118,
    areaSize: '9.6 sq. km',
    budgetAllocation: '$180,000 Annual',
    priorityConcern: 'Streetlight Coverage & Patrols'
  },
  ward_village: {
    name: 'Greenwich Village',
    councillor: 'Councilwoman Emma Watson',
    party: 'Historic Preservation Guild',
    health: 94,
    failureRisk: 'Tree Root Soil Uplifts',
    crew: 'Botanical Municipal Arborists - Zone A',
    volunteers: 210,
    areaSize: '11.2 sq. km',
    budgetAllocation: '$150,000 Annual',
    priorityConcern: 'Parks Tree Trimming & Eco-Conservation'
  }
};

// Coordinate bounding boxes for linear interpolation to SVG space
const LAT_MIN = 40.70;
const LAT_MAX = 40.75;
const LNG_MIN = -74.02;
const LNG_MAX = -73.98;

export default function InteractiveMap({ complaints, userLocation, onVote, onVerify, currentUserUid }: InteractiveMapProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [distanceFilter, setDistanceFilter] = useState<number>(3000); // meters, default high for all
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  // Interactive Ward Dossier states
  const [selectedWardDetail, setSelectedWardDetail] = useState<string>('ward_midtown');
  const [ambientSimulating, setAmbientSimulating] = useState<Record<string, boolean>>({});
  const [simulatedValues, setSimulatedValues] = useState<Record<string, { noise: number; aqi: number; humidity: number }>>({
    ward_midtown: { noise: 68, aqi: 45, humidity: 55 },
    ward_downtown: { noise: 74, aqi: 52, humidity: 50 },
    ward_tribeca: { noise: 52, aqi: 28, humidity: 62 },
    ward_village: { noise: 45, aqi: 22, humidity: 65 }
  });

  // User manual location picker on the map
  const [customUserLocation, setCustomUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Active user location for distance computations
  const activeLocation = customUserLocation || userLocation;

  // Convert GPS Coordinates to SVG X, Y
  const getSvgCoords = (lat: number, lng: number) => {
    // Linear scale longitude to X (0 to SVG_WIDTH)
    const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * SVG_WIDTH;
    // Linear scale latitude to Y (SVG_HEIGHT to 0 because SVG Y is down)
    const y = (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * SVG_HEIGHT;
    return { x, y };
  };

  // Convert SVG X, Y click back to GPS Coordinates
  const getGpsCoords = (x: number, y: number) => {
    const lng = LNG_MIN + (x / SVG_WIDTH) * (LNG_MAX - LNG_MIN);
    const lat = LAT_MIN + (1 - y / SVG_HEIGHT) * (LAT_MAX - LAT_MIN);
    return { latitude: lat, longitude: lng };
  };

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    // Get click coordinates relative to SVG
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const clickY = ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT;

    // Set as new custom location
    const gps = getGpsCoords(clickX, clickY);
    setCustomUserLocation(gps);
  };

  // Filter complaints
  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      // Category Filter
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      // Severity Filter
      if (selectedSeverity !== 'all' && c.severity !== selectedSeverity) return false;
      // Status Filter
      if (selectedStatus !== 'all' && c.status !== selectedStatus) return false;
      
      // Distance Filter
      const dist = getDistanceInMeters(activeLocation.latitude, activeLocation.longitude, c.latitude, c.longitude);
      if (dist > distanceFilter) return false;

      // Ward Filter (Assign based on coordinates bounds roughly)
      if (selectedWard !== 'all') {
        const coords = getSvgCoords(c.latitude, c.longitude);
        const inWard = checkCoordsInWard(coords.x, coords.y, selectedWard);
        if (!inWard) return false;
      }

      return true;
    });
  }, [complaints, selectedCategory, selectedSeverity, selectedStatus, selectedWard, distanceFilter, activeLocation]);

  // Rough Ward shape polygons/boxes on SVG map for representation
  const checkCoordsInWard = (x: number, y: number, wardId: string) => {
    switch (wardId) {
      case 'ward_downtown': // Bottom right quadrant
        return x >= SVG_WIDTH / 2 && y >= SVG_HEIGHT / 2;
      case 'ward_tribeca': // Bottom left quadrant
        return x < SVG_WIDTH / 2 && y >= SVG_HEIGHT / 2;
      case 'ward_village': // Top left quadrant
        return x < SVG_WIDTH / 2 && y < SVG_HEIGHT / 2;
      case 'ward_midtown': // Top right quadrant
        return x >= SVG_WIDTH / 2 && y < SVG_HEIGHT / 2;
      default:
        return true;
    }
  };

  // User location marker SVG coordinates
  const userCoords = getSvgCoords(activeLocation.latitude, activeLocation.longitude);

  return (
    <div id="map-view" className="max-w-6xl mx-auto space-y-6 px-4 py-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Compass className="w-6 h-6 text-blue-600" />
          Interactive City Vector Map
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Click anywhere on the map to set your **simulated current location** (marked in blue). Adjust the slider to query duplicates or inspect nearby issues.
        </p>
      </div>

      {/* Filter Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 shadow-sm">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Issue Category</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Categories</option>
            <option value="pothole">Potholes</option>
            <option value="garbage">Garbage Pile</option>
            <option value="water_leakage">Water Leakage</option>
            <option value="broken_streetlight">Streetlight Out</option>
            <option value="road_damage">Road Damage</option>
            <option value="illegal_dumping">Illegal Dumping</option>
            <option value="drain_blockage">Drain Blockage</option>
            <option value="fallen_tree">Fallen Tree</option>
            <option value="open_manhole">Open Manhole</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Severity Level</label>
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="critical">🔴 Critical</option>
            <option value="high">🟠 High</option>
            <option value="medium">🟡 Medium</option>
            <option value="low">🟢 Low</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Status</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="reported">Reported</option>
            <option value="ai_verified">AI Verified</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ward District</label>
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Wards</option>
            {WARDS.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Radius Query</label>
            <span className="text-[10px] font-mono text-blue-600 font-bold">{distanceFilter >= 2500 ? 'Any distance' : `${distanceFilter}m`}</span>
          </div>
          <input
            type="range"
            min="250"
            max="3000"
            step="250"
            value={distanceFilter}
            onChange={(e) => setDistanceFilter(Number(e.target.value))}
            className="w-full accent-blue-600 mt-2 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SVG Map Area */}
        <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-sm relative">
          <div className="absolute top-3 left-3 bg-white/95 border border-slate-200 backdrop-blur-md rounded-lg px-2.5 py-1 text-[10px] font-semibold text-slate-500 z-10 shadow-xs">
            Centerville Vector Space • Blueprint View
          </div>

          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            onClick={handleMapClick}
            className="w-full h-auto cursor-crosshair select-none bg-slate-50"
          >
            {/* Background Map Styling */}
            <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="#f8fafc" />

            {/* Wards Boundary Shading */}
            <rect x="0" y="0" width={SVG_WIDTH / 2} height={SVG_HEIGHT / 2} fill={WARDS[2].color} opacity="0.05" /> {/* Village */}
            <rect x={SVG_WIDTH / 2} y="0" width={SVG_WIDTH / 2} height={SVG_HEIGHT / 2} fill={WARDS[3].color} opacity="0.05" /> {/* Midtown */}
            <rect x="0" y={SVG_HEIGHT / 2} width={SVG_WIDTH / 2} height={SVG_HEIGHT / 2} fill={WARDS[1].color} opacity="0.05" /> {/* Tribeca */}
            <rect x={SVG_WIDTH / 2} y={SVG_HEIGHT / 2} width={SVG_WIDTH / 2} height={SVG_HEIGHT / 2} fill={WARDS[0].color} opacity="0.05" /> {/* Downtown */}

            {/* River */}
            <path
              d="M 0,100 Q 200,120 300,200 T 500,300 T 800,420 L 800,450 L 0,450 Z"
              fill="#e0f2fe"
              opacity="0.6"
            />
            <path
              d="M 0,100 Q 200,120 300,200 T 500,300 T 800,420"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="10"
              opacity="0.8"
            />

            {/* Grid Lines for tech aesthetic */}
            <g stroke="#e2e8f0" strokeWidth="0.5" opacity="0.8">
              <line x1={SVG_WIDTH / 2} y1="0" x2={SVG_WIDTH / 2} y2={SVG_HEIGHT} strokeDasharray="5,5" strokeWidth="1.5" stroke="#3b82f6" opacity="0.5" />
              <line x1="0" y1={SVG_HEIGHT / 2} x2={SVG_WIDTH} y2={SVG_HEIGHT / 2} strokeDasharray="5,5" strokeWidth="1.5" stroke="#3b82f6" opacity="0.5" />
              {[...Array(8)].map((_, i) => (
                <line key={`v-${i}`} x1={(SVG_WIDTH / 8) * i} y1="0" x2={(SVG_WIDTH / 8) * i} y2={SVG_HEIGHT} />
              ))}
              {[...Array(6)].map((_, i) => (
                <line key={`h-${i}`} x1="0" y1={(SVG_HEIGHT / 6) * i} x2={SVG_WIDTH} y2={(SVG_HEIGHT / 6) * i} />
              ))}
            </g>

            {/* Road Networks */}
            <g stroke="#cbd5e1" opacity="0.8" strokeLinecap="round">
              {/* Main Arterial Road (Diagonal Highway) */}
              <line x1="0" y1="50" x2={SVG_WIDTH} y2={SVG_HEIGHT - 50} strokeWidth="6" />
              <line x1="0" y1="50" x2={SVG_WIDTH} y2={SVG_HEIGHT - 50} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />

              {/* Vertical grids */}
              <line x1="120" y1="0" x2="120" y2={SVG_HEIGHT} strokeWidth="3" />
              <line x1="280" y1="0" x2="280" y2={SVG_HEIGHT} strokeWidth="3" />
              <line x1="450" y1="0" x2="450" y2={SVG_HEIGHT} strokeWidth="3" />
              <line x1="680" y1="0" x2="680" y2={SVG_HEIGHT} strokeWidth="3" />

              {/* Horizontal grids */}
              <line x1="0" y1="80" x2={SVG_WIDTH} y2="80" strokeWidth="3" />
              <line x1="0" y1="220" x2={SVG_WIDTH} y2="220" strokeWidth="3" />
              <line x1="0" y1="360" x2={SVG_WIDTH} y2="360" strokeWidth="3" />
            </g>

            {/* Ward Labels */}
            <g fill="#64748b" fontSize="10" fontFamily="monospace" fontWeight="bold" letterSpacing="2" opacity="0.6">
              <text x="50" y="40">GREENWICH VILLAGE</text>
              <text x={SVG_WIDTH - 180} y="40">MIDTOWN SECTOR</text>
              <text x="50" y={SVG_HEIGHT - 30}>TRIBECA DISTRICT</text>
              <text x={SVG_WIDTH - 180} y={SVG_HEIGHT - 30}>DOWNTOWN WARD</text>
            </g>

            {/* Distance Query Circle */}
            {distanceFilter < 3000 && (
              <circle
                cx={userCoords.x}
                cy={userCoords.y}
                // Convert meters to approximate SVG coordinate radius
                // 3000m roughly equals full width of 800 SVG units. So 800/3000 SVG units per meter
                r={distanceFilter * (SVG_WIDTH / 3000)}
                fill="rgba(59, 130, 246, 0.04)"
                stroke="#3b82f6"
                strokeWidth="1.2"
                strokeDasharray="4,4"
                className="animate-pulse"
              />
            )}

            {/* User Location Node */}
            <g>
              <circle
                cx={userCoords.x}
                cy={userCoords.y}
                r="18"
                fill="rgba(59, 130, 246, 0.15)"
                className="animate-ping"
              />
              <circle
                cx={userCoords.x}
                cy={userCoords.y}
                r="6"
                fill="#3b82f6"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <path
                d={`M ${userCoords.x} ${userCoords.y - 12} L ${userCoords.x - 4} ${userCoords.y - 4} L ${userCoords.x + 4} ${userCoords.y - 4} Z`}
                fill="#3b82f6"
              />
            </g>

            {/* Complaint Markers */}
            {filteredComplaints.map((c) => {
              const coords = getSvgCoords(c.latitude, c.longitude);
              const isSelected = selectedComplaint?.id === c.id;

              // Color determination
              let color = '#10b981'; // low (green)
              if (c.severity === 'critical') color = '#f43f5e'; // red
              else if (c.severity === 'high') color = '#f59e0b'; // orange
              else if (c.severity === 'medium') color = '#eab308'; // yellow

              return (
                <g
                  key={c.id}
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedComplaint(c);
                  }}
                >
                  {/* Outer Pulsing Glow for Critical/High issues */}
                  {(c.severity === 'critical' || c.severity === 'high') && (
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r={isSelected ? '14' : '10'}
                      fill="none"
                      stroke={color}
                      strokeWidth="1.5"
                      opacity="0.6"
                      className="animate-pulse"
                    />
                  )}

                  {/* Pin Circle */}
                  <circle
                    cx={coords.x}
                    cy={coords.y}
                    r={isSelected ? '8' : '5'}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? '2' : '1'}
                    className="transition-all duration-200 group-hover:scale-125"
                  />

                  {/* Minimal Title Hover Card on SVG Map */}
                  <g className="opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none">
                    <rect
                      x={coords.x + 10}
                      y={coords.y - 15}
                      width="140"
                      height="24"
                      rx="4"
                      fill="#ffffff"
                      stroke="#cbd5e1"
                      strokeWidth="1"
                    />
                    <text
                      x={coords.x + 16}
                      y={coords.y}
                      fill="#1e293b"
                      fontSize="8"
                      fontFamily="sans-serif"
                      fontWeight="bold"
                    >
                      {c.title.slice(0, 22)}...
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Complaint / Status Card Sidebar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-4 shadow-sm">
          {selectedComplaint ? (
            <div className="space-y-4 animate-fadeIn">
              <div className="flex justify-between items-start">
                <span className={`text-[9px] font-bold font-mono tracking-wider uppercase px-2 py-0.5 rounded border ${getSeverityBadgeColor(selectedComplaint.severity)}`}>
                  {selectedComplaint.severity}
                </span>
                <span className={`text-[9px] font-bold font-mono tracking-wider uppercase px-2 py-0.5 rounded border ${getStatusBadgeColor(selectedComplaint.status)}`}>
                  {selectedComplaint.status.replace('_', ' ')}
                </span>
              </div>

              {selectedComplaint.imageUrls?.[0] && (
                <div className="relative h-28 w-full rounded-lg overflow-hidden border border-slate-150">
                  <img referrerPolicy="no-referrer" src={selectedComplaint.imageUrls[0]} alt={selectedComplaint.title} className="w-full h-full object-cover" />
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold text-slate-800 leading-snug">{selectedComplaint.title}</h3>
                <p className="text-[10px] text-slate-500 mt-1 line-clamp-3 leading-relaxed">{selectedComplaint.description}</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-150 space-y-1.5 text-[10px] font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Department:</span>
                  <span className="text-indigo-600 font-bold">{selectedComplaint.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reported By:</span>
                  <span className="text-slate-700 font-semibold">{selectedComplaint.reporterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Distance:</span>
                  <span className="text-blue-600 font-bold">
                    {Math.round(getDistanceInMeters(activeLocation.latitude, activeLocation.longitude, selectedComplaint.latitude, selectedComplaint.longitude))}m away
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Votes/Verified:</span>
                  <span className="text-emerald-600 font-bold">{selectedComplaint.votes} supporting</span>
                </div>
              </div>

              {/* Action row */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onVote(selectedComplaint.id)}
                  disabled={selectedComplaint.verifiedBy?.includes(currentUserUid)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedComplaint.verifiedBy?.includes(currentUserUid)
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  {selectedComplaint.verifiedBy?.includes(currentUserUid) ? 'Upvoted' : 'Upvote'}
                </button>

                <button
                  type="button"
                  onClick={() => onVerify(selectedComplaint.id)}
                  disabled={selectedComplaint.verifiedBy?.includes(currentUserUid)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedComplaint.verifiedBy?.includes(currentUserUid)
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow shadow-blue-500/10'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {selectedComplaint.verifiedBy?.includes(currentUserUid) ? 'Verified' : 'Verify'}
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-3">
              <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
                <Filter className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">No Map Pin Selected</p>
                <p className="text-[10px] text-slate-400 max-w-[180px] mx-auto mt-1 leading-normal">
                  Click on any color-coded pin on the vector map to display issue details, support upvotes, or verify reports.
                </p>
              </div>
            </div>
          )}

          {/* Quick Summary Counts at bottom */}
          <div className="border-t border-slate-150 pt-3">
            <h4 className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1.5">Query Results</h4>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="bg-slate-50 px-2 py-1 rounded border border-slate-150">
                <span className="text-slate-400 block">Filtered:</span>
                <span className="text-slate-800 font-bold">{filteredComplaints.length} issues</span>
              </div>
              <div className="bg-slate-50 px-2 py-1 rounded border border-slate-150">
                <span className="text-slate-400 block">Total Active:</span>
                <span className="text-blue-600 font-bold">{complaints.length} issues</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Ward Profiles Dossier */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-indigo-600" />
              Interactive District Profiles & Municipal Priorities
            </h3>
            <p className="text-[10px] text-slate-500">Click a municipal sector option below to query local demographics, infrastructure health indexes, and councillor workloads.</p>
          </div>
          <span className="text-[9px] font-mono font-bold bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded-lg shrink-0 uppercase tracking-wider self-start sm:self-auto">
            District Administration Desk
          </span>
        </div>

        {/* Quick selection options */}
        <div className="flex flex-wrap gap-2">
          {Object.entries(WARD_PROFILES).map(([key, w]) => {
            const isActive = selectedWardDetail === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedWardDetail(key)}
                className={`text-xs font-black px-4 py-2 rounded-lg transition-all border flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                  isActive
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-indigo-600/10'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {w.name}
              </button>
            );
          })}
        </div>

        {/* Selected Ward Detail Card */}
        {selectedWardDetail && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 animate-fadeIn">
            {/* Column 1: Leadership Profile */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between text-left">
              <div className="space-y-2">
                <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Ward Leadership</span>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-sm font-extrabold text-indigo-700">
                    {WARD_PROFILES[selectedWardDetail].councillor.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{WARD_PROFILES[selectedWardDetail].councillor}</h4>
                    <p className="text-[9px] text-slate-400 font-medium">{WARD_PROFILES[selectedWardDetail].party}</p>
                  </div>
                </div>
                
                <div className="pt-2 border-t border-slate-200/60 space-y-1 text-[10px] font-mono text-slate-500">
                  <div className="flex justify-between">
                    <span>District Area:</span>
                    <span className="text-slate-700 font-bold">{WARD_PROFILES[selectedWardDetail].areaSize}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Annual Budget:</span>
                    <span className="text-slate-700 font-bold">{WARD_PROFILES[selectedWardDetail].budgetAllocation}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-slate-150 text-[10px]">
                <span className="text-[8px] font-mono text-slate-400 block uppercase font-bold mb-0.5">Top Ward Priority</span>
                <p className="text-slate-700 font-semibold">{WARD_PROFILES[selectedWardDetail].priorityConcern}</p>
              </div>
            </div>

            {/* Column 2: Health Index & Risks */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-left">
              <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Structural Metrics</span>
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">Infrastructure Health:</span>
                  <span className={`${
                    WARD_PROFILES[selectedWardDetail].health >= 90 ? 'text-emerald-600' :
                    WARD_PROFILES[selectedWardDetail].health >= 80 ? 'text-indigo-600' : 'text-amber-600'
                  } font-mono font-bold`}>{WARD_PROFILES[selectedWardDetail].health}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${
                    WARD_PROFILES[selectedWardDetail].health >= 90 ? 'bg-emerald-500' :
                    WARD_PROFILES[selectedWardDetail].health >= 80 ? 'bg-indigo-500' : 'bg-amber-500'
                  }`} style={{ width: `${WARD_PROFILES[selectedWardDetail].health}%` }} />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200/60 text-[10px]">
                <div>
                  <span className="text-slate-400 font-mono block">Primary Failure Risk Point:</span>
                  <p className="text-rose-700 font-bold flex items-center gap-1 mt-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {WARD_PROFILES[selectedWardDetail].failureRisk}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-mono block">Assigned Remedial Unit:</span>
                  <p className="text-slate-800 font-bold mt-0.5">{WARD_PROFILES[selectedWardDetail].crew}</p>
                </div>
              </div>
            </div>

            {/* Column 3: Ambient IoT Telemetry simulation */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between text-left">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest block">IoT Air & Noise Sensors</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-lg p-2 border border-slate-150">
                    <span className="text-[7px] text-slate-450 uppercase font-mono block">AQI</span>
                    <span className="text-xs font-bold text-slate-800">{simulatedValues[selectedWardDetail]?.aqi} µg</span>
                    <span className="text-[6.5px] text-emerald-600 block font-mono">Healthy</span>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-150">
                    <span className="text-[7px] text-slate-450 uppercase font-mono block">Ambient Noise</span>
                    <span className="text-xs font-bold text-slate-800">{simulatedValues[selectedWardDetail]?.noise} dB</span>
                    <span className="text-[6.5px] text-slate-500 block font-mono">Moderate</span>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-150">
                    <span className="text-[7px] text-slate-450 uppercase font-mono block">Humidity</span>
                    <span className="text-xs font-bold text-slate-800">{simulatedValues[selectedWardDetail]?.humidity}%</span>
                    <span className="text-[6.5px] text-blue-500 block font-mono">Optimal</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/60">
                {ambientSimulating[selectedWardDetail] ? (
                  <button
                    disabled
                    className="w-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    Querying Ward IoT Grid...
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAmbientSimulating(prev => ({ ...prev, [selectedWardDetail]: true }));
                      setTimeout(() => {
                        setSimulatedValues(prev => ({
                          ...prev,
                          [selectedWardDetail]: {
                            aqi: Math.max(10, Math.round(prev[selectedWardDetail].aqi + (Math.random() - 0.5) * 8)),
                            noise: Math.max(30, Math.round(prev[selectedWardDetail].noise + (Math.random() - 0.5) * 12)),
                            humidity: Math.min(100, Math.max(10, Math.round(prev[selectedWardDetail].humidity + (Math.random() - 0.5) * 6)))
                          }
                        }));
                        setAmbientSimulating(prev => ({ ...prev, [selectedWardDetail]: false }));
                      }, 1200);
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-550 text-white text-[10px] font-bold uppercase py-2 rounded-lg cursor-pointer transition-all shadow-2xs flex items-center justify-center gap-1.5"
                  >
                    <Activity className="w-3.5 h-3.5 text-indigo-200" />
                    Pulse Live Telemetry
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
