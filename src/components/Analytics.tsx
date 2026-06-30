import React, { useState } from 'react';
import { 
  BarChart3, TrendingUp, Clock, AlertTriangle, Building2, Activity, Zap, Compass,
  Calendar, Check, ShieldCheck, MapPin, Calculator, Cpu, Users, ChevronRight
} from 'lucide-react';
import { Complaint } from '../types';

interface AnalyticsProps {
  complaints: Complaint[];
}

export default function Analytics({ complaints }: AnalyticsProps) {
  // Interactive prediction states
  const [selectedPrediction, setSelectedPrediction] = useState<number | null>(null);
  const [dispatchingIdx, setDispatchingIdx] = useState<number | null>(null);
  const [dispatchedPredictions, setDispatchedPredictions] = useState<Record<number, boolean>>({});

  // Compute basic stats
  const total = complaints.length;
  const resolved = complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length;
  const inProgress = complaints.filter(c => c.status === 'in_progress' || c.status === 'assigned').length;
  const activeCount = total - resolved;

  // Department load counts
  const deptPerformance = [
    { name: 'Roads Department', count: complaints.filter(c => c.department === 'Roads Department').length, speed: '1.4 Days', status: 'Optimal' },
    { name: 'Water Department', count: complaints.filter(c => c.department === 'Water Department').length, speed: '2.5 Days', status: 'Moderate' },
    { name: 'Electricity Department', count: complaints.filter(c => c.department === 'Electricity Department').length, speed: '0.8 Days', status: 'Excellent' },
    { name: 'Sanitation Department', count: complaints.filter(c => c.department === 'Sanitation Department').length, speed: '1.1 Days', status: 'Excellent' },
    { name: 'Municipal Corporation', count: complaints.filter(c => c.department === 'Municipal Corporation').length, speed: '3.1 Days', status: 'Understaffed' },
  ];

  const maxDeptCount = Math.max(...deptPerformance.map(d => d.count), 1);

  // Predictions definitions (Infrastructure failure predictions)
  const PREDICTIONS = [
    {
      location: 'Industrial Parkway (Section B)',
      issue: 'Pothole Development Risk',
      probability: '94%',
      urgency: 'Critical',
      factors: 'Excessive cargo freight load + structural water accumulation on pavement subgrade.',
      recommendedAction: 'Preemptive micro-surfacing asphalt seal coat before winter freeze.'
    },
    {
      location: 'East Village (Greenwich Section)',
      issue: 'Water Main Fracture Pipeline Leak',
      probability: '82%',
      urgency: 'High',
      factors: 'Aging underground cast-iron mains (built 1978) + sudden pressure surges.',
      recommendedAction: 'Install smart acoustic transit sensors for early pinhole pressure detection.'
    },
    {
      location: 'Centerville Commercial Ward',
      issue: 'Drain Blockage Overflow',
      probability: '76%',
      urgency: 'Medium',
      factors: 'Accumulated leaf litter + heavy upcoming storm forecasts next week.',
      recommendedAction: 'Deploy sanitation sweep crew to clean storm drain grates on grid block 4.'
    }
  ];

  return (
    <div id="analytics-view" className="max-w-6xl mx-auto space-y-6 px-4 py-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          Predictive City Analytics
        </h2>
        <p className="text-xs text-slate-500 mt-1">AI-driven infrastructure health forecasts, active municipal department throughputs, and localized hotspot alerts.</p>
      </div>

      {/* Top Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Resolved Complaints</span>
            <div className="text-xl font-bold text-slate-800">{resolved} <span className="text-xs text-slate-400">/ {total}</span></div>
            <span className="text-[9px] text-emerald-600 font-bold font-mono">+{total > 0 ? Math.round((resolved/total)*100) : 0}% Completion rate</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Avg Resolution Time</span>
            <div className="text-xl font-bold text-slate-800">1.6 Days</div>
            <span className="text-[9px] text-cyan-600 font-bold font-mono">18% faster than last month</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Weekly Velocity</span>
            <div className="text-xl font-bold text-slate-800">32 resolved</div>
            <span className="text-[9px] text-amber-600 font-bold font-mono">Active verification high</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">AI Duplicate Prevention</span>
            <div className="text-xl font-bold text-slate-800">48 instances</div>
            <span className="text-[9px] text-purple-600 font-bold font-mono">Reduced double-dispatching by 35%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department performance & resolution speed */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              Department Response Index
            </h3>
            <span className="text-[9px] font-mono text-slate-400">REAL-TIME</span>
          </div>

          <div className="space-y-4 pt-2">
            {deptPerformance.map((dept) => {
              const percentage = (dept.count / maxDeptCount) * 100;
              return (
                <div key={dept.name} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-700 font-semibold">{dept.name}</span>
                    <span className="text-slate-500 font-mono">{dept.count} cases • <strong className="text-slate-800">{dept.speed}</strong></span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.max(percentage, 5)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[9px] font-mono text-slate-400">
                    <span>Performance Status</span>
                    <span className={dept.status === 'Excellent' || dept.status === 'Optimal' ? 'text-emerald-600 font-bold' : 'text-yellow-600 font-bold'}>
                      {dept.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Predictive Infrastructure Failure Forecast */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
              Preemptive AI Infrastructure Failure Forecast
            </h3>
            <span className="bg-blue-600/10 text-blue-600 text-[9px] font-bold font-mono px-2 py-0.5 rounded border border-blue-500/20 uppercase">
              Predictive Models Active
            </span>
          </div>

          <p className="text-[10px] text-slate-500 leading-normal">
            By correlating historical complaint densities with road age matrices, water pipeline pressure logs, and transit freight tonnage models, our neural engine identifies sections requiring prophylactic civil maintenance:
          </p>

          <div className="space-y-3 pt-2">
            {PREDICTIONS.map((pred, idx) => (
              <div key={idx} className="space-y-2">
                <div
                  onClick={() => setSelectedPrediction(selectedPrediction === idx ? null : idx)}
                  className={`bg-slate-50 hover:bg-slate-100 rounded-xl p-4 border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs ${
                    selectedPrediction === idx ? 'border-blue-300 ring-1 ring-blue-200 bg-blue-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-800">{pred.location}</span>
                      <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold border ${
                        pred.urgency === 'Critical' ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-amber-100 text-amber-700 border-amber-200'
                      }`}>
                        {pred.urgency} Risk
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-700 font-bold">{pred.issue}</div>
                    <div className="text-[9px] text-slate-500 leading-relaxed max-w-[420px]">
                      <strong className="text-slate-600 font-semibold">Trigger Factors:</strong> {pred.factors}
                    </div>
                    <div className="text-[9px] text-blue-600 font-mono leading-relaxed mt-1">
                      <strong className="text-blue-700 font-semibold">Preemptive Action:</strong> {pred.recommendedAction}
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 shrink-0 self-end sm:self-auto text-right">
                    <div>
                      <span className="text-[9px] text-slate-400 font-mono block uppercase">Probability</span>
                      <span className={`text-xl font-bold font-mono ${
                        pred.urgency === 'Critical' ? 'text-rose-600' : 'text-amber-600'
                      }`}>
                        {pred.probability}
                      </span>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${selectedPrediction === idx ? 'rotate-90' : ''}`} />
                  </div>
                </div>

                {selectedPrediction === idx && (
                  <div className="bg-slate-100/60 border border-slate-200/80 rounded-xl p-5 space-y-4 text-left animate-fadeIn shadow-inner" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <h4 className="text-[10px] font-mono font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-blue-600" />
                        Neural Failure Proximity Parameters
                      </h4>
                      <span className="text-[8px] font-mono text-slate-450 uppercase">Diagnostic Dossier</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Wear index */}
                      <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-1">
                        <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Material Age index</span>
                        <p className="text-sm font-black text-slate-800">42 Years Active</p>
                        <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                          <div className="bg-rose-500 h-full rounded-full" style={{ width: '84%' }} />
                        </div>
                        <span className="text-[8px] text-rose-600 font-mono font-bold">84% Wear degradation</span>
                      </div>

                      {/* Precipitation hazard */}
                      <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-1">
                        <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Seasonal Hydrological Pressure</span>
                        <p className="text-sm font-black text-slate-800">Storm Peak Alert</p>
                        <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full" style={{ width: '72%' }} />
                        </div>
                        <span className="text-[8px] text-amber-600 font-mono font-bold">72% Precipitation risk multiplier</span>
                      </div>

                      {/* Cost & Dispatch */}
                      <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-1 flex flex-col justify-between">
                        <div>
                          <span className="text-[7.5px] font-mono text-slate-400 uppercase block">Prophylactic Outlay Plan</span>
                          <p className="text-sm font-black text-slate-800">$1,450 Est.</p>
                        </div>
                        <span className="text-[8px] text-indigo-600 font-mono font-bold">75% cost reduction vs failure</span>
                      </div>
                    </div>

                    {/* Map pin simulation */}
                    <div className="bg-white rounded-xl p-3 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-[10px]">
                      <div className="space-y-1">
                        <p className="font-extrabold text-slate-800 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          Preemptive Geofence coordinates
                        </p>
                        <p className="text-slate-500 font-mono">Latitude: 40.7589N | Longitude: -73.9851W</p>
                      </div>
                      <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 text-right shrink-0">
                        <span className="text-[7px] text-slate-400 uppercase block">Trigger Factor Weights</span>
                        <span className="font-mono font-bold text-slate-700">Subgrade: 0.45 | Precipitation: 0.35</span>
                      </div>
                    </div>

                    {/* Preemptive dispatch simulator control */}
                    <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold text-slate-700">Action status for dispatch crew:</p>
                        <p className="text-[9px] text-slate-400">Dispatching preempts the failure, saving civic assets.</p>
                      </div>

                      {dispatchedPredictions[idx] ? (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg px-3 py-2 text-[10px] font-bold font-mono flex items-center gap-1.5 shadow-sm animate-fadeIn">
                          <Check className="w-4 h-4 text-emerald-600" />
                          PREEMPTIVE MAINTENANCE TASK DISPATCHED! ID: PM-{830 + idx}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDispatchingIdx(idx);
                            setTimeout(() => {
                              setDispatchedPredictions(prev => ({ ...prev, [idx]: true }));
                              setDispatchingIdx(null);
                            }, 1500);
                          }}
                          disabled={dispatchingIdx === idx}
                          className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 text-white text-xs font-black uppercase px-4 py-2.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm font-sans"
                        >
                          {dispatchingIdx === idx ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              Transmitting telemetry dispatch...
                            </>
                          ) : (
                            <>
                              <Zap className="w-3.5 h-3.5 text-white" />
                              Dispatch Prophylactic Repair Crew
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
