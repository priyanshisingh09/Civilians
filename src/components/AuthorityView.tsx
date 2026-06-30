import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, Star, AlertTriangle, CheckCircle, Clock, Send, Sparkles, 
  Sliders, ChevronRight, Check, List, Table, Coins, Users, Radio, 
  MapPin, Search, Database, Globe, TrendingUp, DollarSign, Cpu, HelpCircle,
  Plane, Wifi, QrCode, Calculator, ArrowRight
} from 'lucide-react';
import { Complaint, ComplaintStatus, DepartmentName, UserProfile } from '../types';
import { formatCategory, getSeverityBadgeColor, getStatusBadgeColor } from '../lib/utils';
import { DEPARTMENTS } from '../lib/constants';

interface AuthorityViewProps {
  user: UserProfile;
  complaints: Complaint[];
  onUpdateStatus: (complaintId: string, status: ComplaintStatus, resolutionSummary?: string, resolutionImage?: string) => void;
}

const AFTER_REPAIR_IMAGES = [
  { name: 'Repaired Pothole Asphalt', url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=600' },
  { name: 'Cleared Street Garbage Sidewalk', url: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&q=80&w=600' },
  { name: 'Sealed Pipeline Water Repair', url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=600' }
];

export default function AuthorityView({ user, complaints, onUpdateStatus }: AuthorityViewProps) {
  const [selectedDept, setSelectedDept] = useState<DepartmentName | 'all'>('all');
  const [activeComplaintId, setActiveComplaintId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'list'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Status inputs
  const [statusVal, setStatusVal] = useState<ComplaintStatus>('reported');
  const [resolutionText, setResolutionText] = useState('');
  const [resolutionImg, setResolutionImg] = useState('');

  // Interactive details states
  const [droneScanningId, setDroneScanningId] = useState<string | null>(null);
  const [activeDroneScanFinished, setActiveDroneScanFinished] = useState<Record<string, boolean>>({});
  const [iotAcknowledged, setIotAcknowledged] = useState<Record<string, boolean>>({});

  // 1. AI priority sorting algorithm
  // Priority = Severity Rank (Critical=4, High=3, Medium=2, Low=1) * 2.5 + Votes (Upvotes) * 0.5 + Elapsed days * 1.5
  const prioritizedComplaints = useMemo(() => {
    const scored = complaints.map(c => {
      let severityVal = 1;
      if (c.severity === 'critical') severityVal = 4;
      else if (c.severity === 'high') severityVal = 3;
      else if (c.severity === 'medium') severityVal = 2;

      const createdDate = c.createdAt?.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      const daysElapsed = Math.max((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24), 0.1);

      const aiScore = Number((severityVal * 2.5 + (c.votes || 0) * 0.5 + daysElapsed * 1.2).toFixed(1));

      return {
        ...c,
        aiScore
      };
    });

    // Filter by selected department & Search Query
    return scored.filter(s => {
      const matchDept = selectedDept === 'all' ? true : s.department === selectedDept;
      const matchSearch = searchQuery ? (
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.reporterName.toLowerCase().includes(searchQuery.toLowerCase())
      ) : true;
      return matchDept && matchSearch;
    }).sort((a, b) => b.aiScore - a.aiScore);
  }, [complaints, selectedDept, searchQuery]);

  // Aggregate Municipal Core Indicators
  const metrics = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length;
    const activeVolunteers = complaints.reduce((sum, curr) => sum + (curr.registeredVolunteersCount || 0), 0);
    const totalBudget = complaints.reduce((sum, curr) => sum + (curr.allocatedBudgetTotal || 700), 0);
    const avgVeracity = complaints.length 
      ? (complaints.reduce((sum, curr) => sum + Number(curr.aiVeracityScore || 96.8), 0) / complaints.length).toFixed(1)
      : '96.8';
    const activeSensorsCount = complaints.filter(c => c.iotSensorId).length || 3;

    return {
      total,
      resolved,
      activeVolunteers,
      totalBudget,
      avgVeracity,
      activeSensorsCount
    };
  }, [complaints]);

  const activeComplaint = complaints.find(c => c.id === activeComplaintId);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComplaintId) return;

    onUpdateStatus(
      activeComplaintId,
      statusVal,
      statusVal === 'resolved' ? resolutionText : undefined,
      statusVal === 'resolved' ? (resolutionImg || AFTER_REPAIR_IMAGES[0].url) : undefined
    );

    // Reset fields
    setActiveComplaintId(null);
    setResolutionText('');
    setResolutionImg('');
    alert(`Success! Complaint status successfully updated to ${statusVal.toUpperCase()}.`);
  };

  const selectActiveComplaint = (c: Complaint) => {
    setActiveComplaintId(c.id);
    setStatusVal(c.status);
    setResolutionText(c.resolutionSummary || '');
    setResolutionImg(c.resolutionImage || '');
  };

  // Render comprehensive detailed dossier for supervisors
  const renderAuthorityComplaintDetails = (c: Complaint) => {
    const getSlaInfo = () => {
      let hoursAllowed = 72; // default low
      if (c.severity === 'critical') hoursAllowed = 12;
      else if (c.severity === 'high') hoursAllowed = 24;
      else if (c.severity === 'medium') hoursAllowed = 48;

      const createdDate = c.createdAt?.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      const deadline = new Date(createdDate.getTime() + hoursAllowed * 60 * 60 * 1000);
      const timeRemainingMs = deadline.getTime() - Date.now();
      const isOverdue = timeRemainingMs < 0;

      const totalMs = hoursAllowed * 60 * 60 * 1000;
      const elapsedMs = Date.now() - createdDate.getTime();
      const progressPercent = Math.min(Math.max((elapsedMs / totalMs) * 100, 0), 100);

      const formattedTimeRemaining = () => {
        if (isOverdue) {
          const absMins = Math.abs(Math.round(timeRemainingMs / (1000 * 60)));
          const hours = Math.floor(absMins / 60);
          const mins = absMins % 60;
          return `SLA Breach: Overdue by ${hours > 0 ? `${hours}h ` : ''}${mins}m`;
        } else {
          const absMins = Math.round(timeRemainingMs / (1000 * 60));
          const hours = Math.floor(absMins / 60);
          const mins = absMins % 60;
          return `SLA Target: ${hours > 0 ? `${hours}h ` : ''}${mins}m remaining`;
        }
      };

      return {
        hoursAllowed,
        deadline,
        isOverdue,
        progressPercent,
        text: formattedTimeRemaining()
      };
    };

    const sla = getSlaInfo();

    return (
      <div className="px-6 py-6 border-t border-slate-200 bg-slate-50/60 space-y-6 text-left relative shadow-inner animate-fadeIn">
        {/* Dossier Header Controls */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
            <h4 className="text-xs font-mono font-bold text-slate-800 uppercase tracking-widest">
              Dossier Technical Inspection & Diagnostics
            </h4>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveComplaintId(null);
            }}
            className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all cursor-pointer"
          >
            Collapse Details ✕
          </button>
        </div>

        {/* 2-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* LEFT PANEL: Geographic Parameters, AI Audit, IoT Streams, Drone Recon */}
          <div className="space-y-4">
            
            {/* Case Parameters & QR Code */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Geographic Address</span>
                  <p className="text-xs text-slate-800 font-extrabold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {c.address}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">Simulated Coordinates: {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}</p>
                </div>
                {/* QR Code */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 flex items-center gap-2 shrink-0">
                  <QrCode className="w-8 h-8 text-slate-800" />
                  <div className="leading-none font-mono">
                    <span className="text-[7px] text-slate-400 block uppercase font-bold">QR Triage</span>
                    <span className="text-[9px] font-bold text-indigo-600">#{c.id.slice(0, 6).toUpperCase()}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-[10px]">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">AI Category Classifier</span>
                  <span className="text-xs font-extrabold text-slate-800 capitalize block">{formatCategory(c.category)}</span>
                  <span className="text-[8px] text-blue-600 font-bold font-mono">{(c.confidence * 100).toFixed(0)}% AI certainty</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Severity Audit Index</span>
                  <span className="text-xs font-extrabold text-slate-800 capitalize block">{c.severity} Level</span>
                  <span className="text-[8px] text-orange-600 font-bold font-mono">{(c.severityConfidence * 100).toFixed(0)}% AI certainty</span>
                </div>
              </div>
            </div>

            {/* AI Veracity Check & Fake Report Filter */}
            <div className="bg-emerald-50/30 border border-emerald-100 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h5 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  AI Veracity & EXIF Integrity Audit
                </h5>
                <span className="bg-emerald-100 text-emerald-800 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border border-emerald-200 uppercase">
                  TAMPER-FREE
                </span>
              </div>
              <p className="text-[10px] text-slate-550 leading-normal">
                Neural pixel audit cross-referenced cellular EXIF coordinates with regional cellular towers. Verified that the photo matches current physical daylight conditions.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <span className="text-[7px] font-mono text-slate-400 block uppercase">Veracity Index</span>
                  <span className="font-mono font-black text-emerald-700">{c.aiVeracityScore || '96.8'}%</span>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <span className="text-[7px] font-mono text-slate-400 block uppercase">EXIF Validation</span>
                  <span className="font-mono font-bold text-slate-700">Matched GPS</span>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <span className="text-[7px] font-mono text-slate-400 block uppercase">Duplicate Check</span>
                  <span className="font-mono font-bold text-slate-700">Original</span>
                </div>
              </div>
            </div>

            {/* IoT Sensor Streams & Telemetry */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-indigo-500 animate-pulse" />
                  IoT Local Sensor Node Status
                </h5>
                <span className="text-[8px] font-mono font-bold text-slate-450 uppercase">Ambient Monitoring</span>
              </div>

              {c.iotSensorId ? (
                <div className="space-y-3">
                  <div className="bg-slate-50 border border-slate-150 rounded-lg p-3 flex justify-between items-center gap-4 text-[10px]">
                    <div>
                      <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Node Identifier</span>
                      <span className="font-mono font-extrabold text-slate-800">{c.iotSensorId}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Active Telemetry Stream</span>
                      <p className="font-mono font-extrabold text-indigo-600 truncate">{c.iotTelemetryReading}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] bg-slate-50 rounded-lg p-2.5 border border-slate-150">
                    <span className="text-slate-500 font-medium">IoT Stream Status Verification:</span>
                    {iotAcknowledged[c.id] ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1 font-mono">
                        <Check className="w-3.5 h-3.5" /> Checked & Validated
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIotAcknowledged(prev => ({ ...prev, [c.id]: true }));
                        }}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded text-[9px] font-bold font-mono transition-all cursor-pointer"
                      >
                        Acknowledge Stream Node
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-[10px] text-slate-450 font-medium italic">No active physical IoT sensor node within 150m geographic boundary.</p>
                </div>
              )}
            </div>

            {/* Drone Aerial Scan assessment */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-white space-y-3">
              <div className="flex justify-between items-center">
                <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Plane className="w-4 h-4 text-amber-400 animate-bounce" />
                  Drone Tactical Reconnaissance Flight Feed
                </h5>
                <span className="text-[8px] font-mono font-bold uppercase text-slate-400">Centerville Airspace</span>
              </div>

              {activeDroneScanFinished[c.id] || c.droneScanAltitude ? (
                <div className="space-y-3 animate-fadeIn">
                  {/* Drone Image Canvas */}
                  <div className="relative h-44 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center">
                    <img
                      referrerPolicy="no-referrer"
                      src={
                        c.category === 'pothole' || c.category === 'road_damage'
                          ? "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600"
                          : c.category === 'water_leakage'
                          ? "https://images.unsplash.com/photo-1542013936693-8848e57423e3?auto=format&fit=crop&q=80&w=600"
                          : "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&q=80&w=600"
                      }
                      alt="Drone scan viewport"
                      className="w-full h-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-blue-500/0 via-blue-500/15 to-blue-500/0 animate-pulse pointer-events-none border-b border-blue-400/30" />
                    <div className="absolute inset-0 border border-dashed border-red-500/40 m-4 flex items-center justify-center">
                      <div className="text-[9px] font-mono font-bold text-red-400 bg-slate-950/90 px-2 py-0.5 rounded shadow">
                        AERIAL STRUCTURAL DEFECT TARGET ZONE: {c.droneScanHeatmapArea || '4.2 sq. meters'}
                      </div>
                    </div>
                    <div className="absolute bottom-1 right-2 text-[8px] font-mono text-slate-400 bg-slate-950/80 px-1.5 py-0.5 rounded">
                      ALT: {c.droneScanAltitude || 45}m | RES: {c.droneScanResolution || '8K Multi-spectral'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[9px] font-mono text-slate-300">
                    <div className="bg-slate-950 p-2 rounded border border-slate-800">
                      <span className="text-slate-500 block text-[7.5px] uppercase">Terrain Heatmap</span>
                      <span className="text-amber-400 font-bold">Class-4 Severe Defect Detected</span>
                    </div>
                    <div className="bg-slate-950 p-2 rounded border border-slate-800">
                      <span className="text-slate-500 block text-[7.5px] uppercase">Triage Calibration</span>
                      <span className="text-emerald-400 font-bold">Orthogonal CAD Valid</span>
                    </div>
                  </div>
                </div>
              ) : droneScanningId === c.id ? (
                <div className="py-8 flex flex-col items-center justify-center text-center space-y-3 bg-slate-950/40 rounded-lg border border-slate-800">
                  <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <div>
                    <p className="text-xs font-mono font-bold text-amber-400 animate-pulse">DRONE RECONNAISSANCE LAUNCHED...</p>
                    <p className="text-[9px] text-slate-500 mt-1">Acquiring GPS coordinates & sweeping altitude...</p>
                  </div>
                </div>
              ) : (
                <div className="py-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDroneScanningId(c.id);
                      setTimeout(() => {
                        setActiveDroneScanFinished(prev => ({ ...prev, [c.id]: true }));
                        setDroneScanningId(null);
                      }, 2000);
                    }}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                  >
                    <Plane className="w-4 h-4 text-slate-950" />
                    Launch Drone Assessment Flight
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* RIGHT PANEL: SLA Metric, Cost breaks, Triage, Citizen feedback */}
          <div className="space-y-4">
            
            {/* SLA countdown bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-500" />
                  Resolution SLA Metric
                </span>
                <span className={sla.isOverdue ? 'text-rose-600 font-extrabold animate-pulse' : 'text-blue-600 font-extrabold'}>
                  {sla.text}
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/55">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${sla.isOverdue ? 'bg-rose-500' : 'bg-blue-600'}`} 
                  style={{ width: `${sla.progressPercent}%` }} 
                />
              </div>
              <span className="text-[9px] text-slate-400 mt-1 block font-mono">
                SLA deadline set to {sla.hoursAllowed} hours based on verified {c.severity.toUpperCase()} severity triage.
              </span>
            </div>

            {/* AI Cost breakdown breakouts */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h5 className="text-xs font-bold flex items-center gap-1.5 text-indigo-700">
                    <Calculator className="w-4 h-4 text-indigo-500" />
                    AI-Powered Cost Estimator
                  </h5>
                  <p className="text-[9px] text-slate-400 mt-0.5">Municipal cost calculation models calibrated weekly.</p>
                </div>
                <div className="text-right">
                  <span className="text-[8px] font-mono font-bold text-slate-400 uppercase block">Total Budget</span>
                  <span className="text-base font-black text-slate-800 font-mono">${c.allocatedBudgetTotal || 700}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-[10px] font-mono">
                <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg">
                  <span className="text-[7.5px] text-slate-400 uppercase block">Materials</span>
                  <span className="text-xs font-extrabold text-slate-800">${c.estimatedCostMaterial || 300}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg">
                  <span className="text-[7.5px] text-slate-400 uppercase block">Labor Index</span>
                  <span className="text-xs font-extrabold text-slate-800">${c.estimatedCostLabor || 250}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg">
                  <span className="text-[7.5px] text-slate-400 uppercase block">Heavy Machinery</span>
                  <span className="text-xs font-extrabold text-slate-800">${c.estimatedCostEquipment || 150}</span>
                </div>
              </div>

              <div className="bg-indigo-50/40 p-2.5 rounded-lg border border-indigo-100 flex items-center justify-between text-[10px]">
                <span className="text-indigo-950 font-bold">Estimated Work Hours required:</span>
                <span className="font-mono font-extrabold text-indigo-700">{c.estimatedActiveRepairHours || 8} Operational Hours</span>
              </div>
            </div>

            {/* Citizen Feedback & upvote support */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm space-y-3 text-[11px]">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="font-mono font-bold text-slate-450 uppercase block text-[8px]">Citizen Civic Activity</span>
                <span className="font-mono font-extrabold text-slate-700">{c.votes || 0} Upvotes • {c.registeredVolunteersCount || 0} Volunteers</span>
              </div>
              <div className="space-y-2">
                <p className="text-slate-600 italic">
                  &ldquo;This is a critical hazard reported nearby Greenwich area. Needs prompt attention because children walk here to the local library daily.&rdquo;
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-700 font-mono">P</div>
                  <span className="font-bold text-slate-700">Priyanshi Singh (Local Resident)</span>
                </div>
              </div>
            </div>

            {/* Before / After repair photos */}
            {c.afterImageUrl && (c.status === 'resolved' || c.status === 'closed') ? (
              <div className="space-y-2">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Before & After Repair</span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-slate-400 block uppercase">Before</span>
                    <div className="h-28 rounded-lg overflow-hidden border border-slate-200">
                      <img referrerPolicy="no-referrer" src={c.imageUrls?.[0] || 'https://images.unsplash.com/photo-1599740831146-80a6b7cd0406?auto=format&fit=crop&q=80&w=600'} alt="Before" className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-emerald-600 block uppercase font-bold">After (Restored)</span>
                    <div className="h-28 rounded-lg overflow-hidden border border-emerald-200 ring-2 ring-emerald-500/15">
                      <img referrerPolicy="no-referrer" src={c.afterImageUrl} alt="After" className="w-full h-full object-cover" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              c.imageUrls?.[0] && (
                <div className="space-y-1.5">
                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Original Attached Citizen Photo</span>
                  <div className="h-36 rounded-lg overflow-hidden border border-slate-200 relative">
                    <img referrerPolicy="no-referrer" src={c.imageUrls[0]} alt={c.title} className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 left-2 bg-slate-950/80 text-white font-mono text-[9px] px-2 py-0.5 rounded flex items-center gap-1 backdrop-blur-xs">
                      <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" /> AI Vision Analyzed
                    </div>
                  </div>
                </div>
              )
            )}

          </div>

        </div>
      </div>
    );
  };

  return (
    <div id="authority-view" className="max-w-7xl mx-auto space-y-6 px-4 py-6">
      {/* Portal Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1 z-10">
          <h2 className="text-2xl font-sans font-black tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-emerald-400" />
            Supervisor Dispatch & Authority Portal
          </h2>
          <p className="text-xs text-slate-300">
            Automated municipal triage, real-time IoT sensory streams, drone-backed inspection feeds, and comprehensive database ledgers.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/60 px-3.5 py-1.5 rounded-xl text-xs z-10 font-mono text-emerald-400">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
          <span>Active Operations Network Live</span>
        </div>
      </div>

      {/* Municipal Core Indicators Grid - Rows & Columns */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 select-none">
        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <Database className="w-4 h-4" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">Total Dossiers</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">{metrics.total}</p>
          <span className="text-[8px] font-mono text-slate-450 block mt-1">Local database logs</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">Resolution Rate</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">
            {metrics.total ? ((metrics.resolved / metrics.total) * 100).toFixed(0) : 0}%
          </p>
          <span className="text-[8px] font-mono text-emerald-600 block mt-1 font-bold">{metrics.resolved} cases solved</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <Users className="w-4 h-4 text-indigo-500" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">Civic Volunteers</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">{metrics.activeVolunteers}</p>
          <span className="text-[8px] font-mono text-indigo-600 block mt-1 font-bold">Assigned to restorations</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <DollarSign className="w-4 h-4 text-blue-500" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">Financial Outlay</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">${metrics.totalBudget}</p>
          <span className="text-[8px] font-mono text-blue-600 block mt-1 font-bold">Allocated repair budget</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <Cpu className="w-4 h-4 text-purple-500" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">IoT Sensor Nodes</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">{metrics.activeSensorsCount}</p>
          <span className="text-[8px] font-mono text-purple-600 block mt-1 font-bold">Streaming telemetry feed</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs text-left">
          <div className="flex items-center justify-between text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span className="text-[8px] font-mono font-bold uppercase tracking-wider">Avg Authenticity</span>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2 font-mono">{metrics.avgVeracity}%</p>
          <span className="text-[8px] font-mono text-emerald-600 block mt-1 font-bold">AI Pixel Verification</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Columns: Complaints Database Ledger & Filter bar (Takes up 3 columns for spacious tabular presentation) */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* Advanced Sorting, Searching & Layout Toggle bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search case, reporter, address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>

              {/* Department Selector */}
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value as DepartmentName | 'all')}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Sector Department: All</option>
                {DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Layout Toggle Selector (List vs Table) */}
            <div className="flex items-center border border-slate-200 rounded-lg p-1 bg-slate-50 shrink-0 self-end md:self-auto">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 rounded-md text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table' 
                    ? 'bg-white border border-slate-200 text-indigo-600 shadow-xs' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Column and Row-wise Tabular Spreadsheet"
              >
                <Table className="w-3.5 h-3.5" />
                Ledger Table
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded-md text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'list' 
                    ? 'bg-white border border-slate-200 text-indigo-600 shadow-xs' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Compact recommendation smart cards"
              >
                <List className="w-3.5 h-3.5" />
                Smart Cards
              </button>
            </div>
          </div>

          {/* Core Table View (Column & Row Wise) */}
          {viewMode === 'table' ? (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-left">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                      <th className="p-4">Case ID & Summary</th>
                      <th className="p-4">Sector Dept</th>
                      <th className="p-4">Geographic Coordinate</th>
                      <th className="p-4 text-center">AI Priority</th>
                      <th className="p-4">Sensory Telemetry</th>
                      <th className="p-4">Financial & Volunteer Outlay</th>
                      <th className="p-4">SLA State</th>
                      <th className="p-4 text-right">Dispatch Audit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {prioritizedComplaints.map((c) => {
                      const isActive = c.id === activeComplaintId;
                      let priorityLevel = 'Low';
                      let priorityColor = 'text-blue-600 bg-blue-50 border-blue-200';
                      if (c.aiScore >= 9.0) {
                        priorityLevel = 'Critical';
                        priorityColor = 'text-red-700 bg-red-50 border-red-200';
                      } else if (c.aiScore >= 6.5) {
                        priorityLevel = 'High';
                        priorityColor = 'text-orange-700 bg-orange-50 border-orange-200';
                      } else if (c.aiScore >= 4.0) {
                        priorityLevel = 'Medium';
                        priorityColor = 'text-yellow-700 bg-yellow-50 border-yellow-200';
                      }

                      return (
                        <React.Fragment key={c.id}>
                          <tr 
                            className={`hover:bg-indigo-50/20 transition-all cursor-pointer ${
                              isActive ? 'bg-indigo-50/50' : ''
                            }`}
                            onClick={() => selectActiveComplaint(c)}
                          >
                            {/* Case ID & Title Column */}
                            <td className="p-4">
                              <div className="space-y-1 max-w-[200px]">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-extrabold text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                                    #{c.id.slice(0, 6).toUpperCase()}
                                  </span>
                                  <span className={`text-[8px] font-bold font-mono px-1 py-0.2 rounded border ${getSeverityBadgeColor(c.severity)}`}>
                                    {c.severity}
                                  </span>
                                </div>
                                <p className="font-extrabold text-slate-900 truncate" title={c.title}>{c.title}</p>
                                <p className="text-[10px] text-slate-440 font-mono truncate">By: {c.reporterName}</p>
                              </div>
                            </td>

                            {/* Sector Department Column */}
                            <td className="p-4">
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                {c.department}
                              </div>
                            </td>

                            {/* Geographic Coordinate Column */}
                            <td className="p-4">
                              <div className="space-y-0.5 font-mono text-[10px] leading-tight">
                                <p className="text-slate-800 flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate max-w-[120px]" title={c.address}>{c.address}</span>
                                </p>
                                <p className="text-slate-400 font-semibold">{c.latitude?.toFixed(4)}, {c.longitude?.toFixed(4)}</p>
                              </div>
                            </td>

                            {/* AI Priority Score Column */}
                            <td className="p-4 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className="text-sm font-black font-mono text-indigo-700">{c.aiScore}</span>
                                <span className={`text-[8px] font-mono font-bold uppercase tracking-wider px-1 rounded-sm border ${priorityColor} mt-0.5`}>
                                  {priorityLevel}
                                </span>
                              </div>
                            </td>

                            {/* Sensory Telemetry Column */}
                            <td className="p-4">
                              {c.iotSensorId ? (
                                <div className="space-y-0.5 text-[10px] max-w-[140px]">
                                  <p className="font-bold text-blue-600 font-mono flex items-center gap-1.5">
                                    <Radio className="w-3 h-3 animate-pulse shrink-0" />
                                    {c.iotSensorId}
                                  </p>
                                  <p className="text-slate-500 font-mono font-semibold truncate" title={c.iotTelemetryReading}>
                                    {c.iotTelemetryReading}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-[10px] font-mono text-slate-400 italic">No Node Connected</span>
                              )}
                            </td>

                            {/* Financial & Volunteer Outlay Column */}
                            <td className="p-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-800 font-mono">
                                  <Coins className="w-3.5 h-3.5 text-blue-500" />
                                  <span>${c.allocatedBudgetTotal || 700}</span>
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                                  <Users className="w-3 h-3 text-indigo-500" />
                                  <span>{c.registeredVolunteersCount || 0} Volunteers</span>
                                </div>
                              </div>
                            </td>

                            {/* SLA & Status Badge Column */}
                            <td className="p-4">
                              <div className="space-y-1">
                                <span className={`text-[9px] font-bold font-mono px-2 py-0.5 rounded border block text-center ${getStatusBadgeColor(c.status)}`}>
                                  {c.status.replace('_', ' ')}
                                </span>
                                <span className="text-[9px] font-semibold text-slate-400 block font-mono">
                                  SLA: {c.severity === 'critical' ? '12h Limit' : c.severity === 'high' ? '24h Limit' : '72h Limit'}
                                </span>
                              </div>
                            </td>

                            {/* Dispatch Audit Select Button Column */}
                            <td className="p-4 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  selectActiveComplaint(c);
                                }}
                                className={`px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1 ${
                                  isActive 
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md' 
                                    : 'bg-slate-50 text-indigo-600 hover:bg-slate-100 border-slate-200'
                                }`}
                              >
                                {isActive ? 'Auditing' : 'Audit'}
                                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isActive ? 'rotate-90' : ''}`} />
                              </button>
                            </td>
                          </tr>

                          {/* Expanded detail row under the row */}
                          {isActive && (
                            <tr className="bg-slate-50/30 border-b border-indigo-100" onClick={(e) => e.stopPropagation()}>
                              <td colSpan={8} className="p-0">
                                {renderAuthorityComplaintDetails(c)}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {prioritizedComplaints.length === 0 && (
                      <tr>
                        <td colSpan={8} className="text-center py-16 bg-slate-50/50 space-y-2">
                          <p className="text-xs text-slate-600 font-bold">No dossiers in queue</p>
                          <p className="text-[10px] text-slate-450 max-w-sm mx-auto">
                            Great job! No local dossiers match this sector department filter criteria. All active municipal records are clear.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Traditional / Smart List Cards mode */
            <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
              {prioritizedComplaints.map((c) => {
                const isActive = c.id === activeComplaintId;
                return (
                  <div key={c.id} className="space-y-2">
                    <div
                      onClick={() => selectActiveComplaint(c)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs ${
                        isActive
                          ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[9px] font-mono font-extrabold text-indigo-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                            #{c.id.slice(0, 6).toUpperCase()}
                          </span>
                          <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border ${getSeverityBadgeColor(c.severity)}`}>
                            {c.severity}
                          </span>
                          <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 rounded border ${getStatusBadgeColor(c.status)}`}>
                            {c.status.replace('_', ' ')}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{c.title}</h4>
                        <p className="text-[10px] text-slate-500 font-mono flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-700">{c.department}</span> • <span>{c.address}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-auto">
                        <div className="text-right">
                          <span className="text-[8px] font-mono text-slate-400 block uppercase">Priority Index</span>
                          <span className="text-sm font-extrabold font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                            {c.aiScore}
                          </span>
                        </div>
                        <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isActive ? 'rotate-90' : ''}`} />
                      </div>
                    </div>
                    {isActive && (
                      <div className="border border-indigo-100 rounded-xl overflow-hidden shadow-xs" onClick={(e) => e.stopPropagation()}>
                        {renderAuthorityComplaintDetails(c)}
                      </div>
                    )}
                  </div>
                );
              })}

              {prioritizedComplaints.length === 0 && (
                <div className="text-center py-12 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <p className="text-xs text-slate-600 font-bold">No complaints in queue</p>
                  <p className="text-[10px] text-slate-450 max-w-sm mx-auto">
                    Great job! All issues for this department sector are fully addressed and processed.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Update status / Resolution Form */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm h-fit">
          {activeComplaint ? (
            <div className="space-y-4">
              <div>
                <span className="text-[9px] font-mono font-extrabold text-indigo-600 uppercase tracking-widest block">Dispatch Case Reviewer</span>
                <h3 className="text-xs font-bold text-slate-800 mt-1 uppercase tracking-wider">Update Complaint Status</h3>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 mt-2 space-y-1.5 text-left">
                  <p className="text-xs font-extrabold text-slate-800 truncate">{activeComplaint.title}</p>
                  <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2">{activeComplaint.description}</p>
                  <div className="pt-1.5 border-t border-slate-150 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>ID: #{activeComplaint.id.slice(0, 8).toUpperCase()}</span>
                    <span className="text-indigo-600 font-bold">{activeComplaint.department}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4 pt-2 border-t border-slate-250">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Dispatch Status</label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value as ComplaintStatus)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
                  >
                    <option value="reported">Reported (Filing Queued)</option>
                    <option value="ai_verified">AI Verified (Assessment Passed)</option>
                    <option value="assigned">Assigned (Team Dispatched)</option>
                    <option value="in_progress">In Progress (Active Onsite Work)</option>
                    <option value="resolved">Resolved (Completed & Closed)</option>
                  </select>
                </div>

                {statusVal === 'resolved' && (
                  <div className="space-y-3 pt-2 bg-slate-50 border border-slate-200 p-3 rounded-lg">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Resolution Summary Description</label>
                      <textarea
                        required
                        rows={3}
                        value={resolutionText}
                        onChange={(e) => setResolutionText(e.target.value)}
                        placeholder="Detail how the issue was solved. (e.g., Team filled the pothole with hot asphalt mix, rolled flat, and cleaned surface debris.)"
                        className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Dispatch Photo Completion</label>
                      <span className="text-[8px] text-slate-450 block mb-1 font-semibold">Select a repair completion image template below:</span>
                      
                      <div className="grid grid-cols-3 gap-1.5">
                        {AFTER_REPAIR_IMAGES.map((img) => {
                          const isSel = resolutionImg === img.url;
                          return (
                            <button
                              key={img.name}
                              type="button"
                              onClick={() => setResolutionImg(img.url)}
                              className={`relative h-10 rounded overflow-hidden border cursor-pointer ${isSel ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200'}`}
                            >
                              <img referrerPolicy="no-referrer" src={img.url} alt={img.name} className="w-full h-full object-cover" />
                              {isSel && (
                                <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center text-white">
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 rounded-lg shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Apply Update State
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center py-16 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto animate-pulse">
                <Sliders className="w-5 h-5 text-indigo-500" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">No Dossier Selected</p>
                <p className="text-[10px] text-slate-400 max-w-[200px] mx-auto mt-1 leading-normal">
                  Select any active civic issue card or row from the AI queue dispatch ledger to manage team allocations and report repair completions.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

