import React from 'react';
import { Shield, Sparkles, LogOut, Award, User, Settings, LayoutDashboard, MapPin, BarChart3, Bot, CheckCircle2 } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  user: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onSwitchRole: () => void;
}

export default function Navbar({ user, activeTab, setActiveTab, onLogout, onSwitchRole }: NavbarProps) {
  return (
    <nav id="app-nav" className="sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between transition-all">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-sans font-bold tracking-tight text-slate-800 leading-none">
            Civilians
          </h1>
          <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-wider">CivicHero AI Platform</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
        <button
          id="tab-dashboard"
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'dashboard'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Dashboard
        </button>
        <button
          id="tab-report"
          onClick={() => setActiveTab('report')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'report'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Report Issue
        </button>
        <button
          id="tab-map"
          onClick={() => setActiveTab('map')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'map'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Interactive Map
        </button>
        <button
          id="tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'analytics'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Predictive Analytics
        </button>
        <button
          id="tab-rewards"
          onClick={() => setActiveTab('rewards')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'rewards'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Gamification
        </button>
        <button
          id="tab-chatbot"
          onClick={() => setActiveTab('chatbot')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
            activeTab === 'chatbot'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          AI Copilot
        </button>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <div className="flex items-center gap-2 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200">
              <Award className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-800">{user.points} pts</span>
            </div>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800">{user.displayName}</p>
                <button 
                  onClick={onSwitchRole}
                  className="text-[10px] font-semibold text-blue-600 hover:text-blue-500 transition-all block text-right hover:underline capitalize"
                >
                  Role: {user.role} ({user.role === 'official' ? 'Switch to Citizen' : 'Switch to Official'})
                </button>
              </div>

              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-700 border border-slate-200 capitalize">
                {user.displayName ? user.displayName.charAt(0) : 'U'}
              </div>

              <button
                id="btn-logout"
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-50 transition-all duration-200"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <span className="text-xs text-slate-500 font-semibold uppercase">Centerville Civic Portal</span>
        )}
      </div>
    </nav>
  );
}
