import React, { useState } from 'react';
import { Award, Trophy, Users, Shield, CheckCircle, Sparkles, Star, Zap, Eye, Gift, QrCode, Percent, RefreshCw } from 'lucide-react';
import { UserProfile, Badge, RedeemedVoucher } from '../types';
import { BADGES } from '../lib/constants';

interface GamificationProps {
  user: UserProfile;
  redeemedVouchers?: RedeemedVoucher[];
  onRedeemReward?: (itemId: string, name: string, cost: number) => Promise<void>;
}

const REWARD_SHOP_ITEMS = [
  {
    id: 'transit_pass_1d',
    name: 'Centerville Transit 1-Day Pass',
    description: 'Unlimited rides on all Centerville light rails and bus sectors for a full 24 hours.',
    cost: 100,
    category: 'transport',
    icon: 'Gift'
  },
  {
    id: 'pool_ticket',
    name: 'Municipal Pool Entry Ticket',
    description: 'Admit 1 adult to any Centerville community center swimming pool and wellness spa.',
    cost: 150,
    category: 'leisure',
    icon: 'Gift'
  },
  {
    id: 'library_waiver',
    name: 'Library Late-fee Pardon Voucher',
    description: 'Waiver ticket to completely clear up to $15 in accrued library book return penalties.',
    cost: 80,
    category: 'library',
    icon: 'Percent'
  },
  {
    id: 'garden_seeds',
    name: 'Community Garden Seed Pack',
    description: 'A rich set of heirloom tomato, basil, and capsicum seeds from Centerville Botanical nursery.',
    cost: 50,
    category: 'garden',
    icon: 'Sparkles'
  }
];

const LEADERBOARD_USERS = [
  { rank: 1, name: 'Carlos Rivera', points: 420, badge: 'Clean City Champion', avatar: 'C', isCurrentUser: false },
  { rank: 2, name: 'Emma Watson', points: 310, badge: 'Clean City Champion', avatar: 'E', isCurrentUser: false },
  { rank: 3, name: 'Sarah Jenkins', points: 260, badge: 'Neighborhood Hero', avatar: 'S', isCurrentUser: false },
  { rank: 4, name: 'Marcus Vance', points: 195, badge: 'Neighborhood Hero', avatar: 'M', isCurrentUser: false },
  { rank: 5, name: 'You (Civic Hero)', points: 125, badge: 'Community Guardian', avatar: 'Y', isCurrentUser: true },
  { rank: 6, name: 'Alex Mercer', points: 85, badge: 'Community Guardian', avatar: 'A', isCurrentUser: false },
];

export default function Gamification({ user, redeemedVouchers = [], onRedeemReward }: GamificationProps) {
  const [rewardsTab, setRewardsTab] = useState<'status' | 'shop'>('status');
  const [isRedeemingId, setIsRedeemingId] = useState<string | null>(null);

  // Replace rank 5 points with user points dynamically
  const dynamicLeaderboard = LEADERBOARD_USERS.map((l) => {
    if (l.isCurrentUser) {
      return {
        ...l,
        name: user.displayName || 'You (Civic Hero)',
        points: user.points,
        badge: user.points >= 300 ? 'Clean City Champion' :
               user.points >= 150 ? 'Neighborhood Hero' :
               user.points >= 50 ? 'Community Guardian' : 'Civic Novice'
      };
    }
    return l;
  }).sort((a, b) => b.points - a.points).map((l, idx) => ({ ...l, rank: idx + 1 }));

  // Determine user current badge progress
  const getNextBadge = (points: number): { nextBadge: Badge | null; progress: number } => {
    const sortedBadges = [...BADGES].sort((a, b) => a.pointsRequired - b.pointsRequired);
    const next = sortedBadges.find(b => points < b.pointsRequired);
    if (!next) return { nextBadge: null, progress: 100 };
    
    // Find the previous points bracket
    const prevBadge = sortedBadges.slice().reverse().find(b => points >= b.pointsRequired);
    const prevPoints = prevBadge ? prevBadge.pointsRequired : 0;
    
    const requiredInBracket = next.pointsRequired - prevPoints;
    const earnedInBracket = points - prevPoints;
    const progress = Math.min(Math.max((earnedInBracket / requiredInBracket) * 100, 0), 100);
    
    return { nextBadge: next, progress };
  };

  const { nextBadge, progress } = getNextBadge(user.points);

  return (
    <div id="gamification-view" className="max-w-6xl mx-auto space-y-6 px-4 py-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            Civic Gamification & Rewards
          </h2>
          <p className="text-xs text-slate-500 mt-1">Earn rewards, unlock high-status badges, and join the leaderboards by reporting civic hazards and verifying community logs.</p>
        </div>

        {/* Tab selector */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setRewardsTab('status')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              rewardsTab === 'status'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            My Badges & Standings
          </button>
          <button
            onClick={() => setRewardsTab('shop')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              rewardsTab === 'shop'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-blue-500 animate-bounce" style={{ animationDuration: '3s' }} />
            Interactive Rewards Shop
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {rewardsTab === 'shop' ? (
          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Gift className="w-4 h-4 text-blue-600 animate-pulse" />
                Available Centerville Community Vouchers
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {REWARD_SHOP_ITEMS.map((item) => {
                  const canAfford = user.points >= item.cost;
                  return (
                    <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between hover:shadow-md transition-all">
                      <div className="space-y-1.5 text-left">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wide bg-slate-100 px-1.5 py-0.5 rounded">
                            {item.category}
                          </span>
                          <span className="text-xs font-bold text-amber-600 font-mono">
                            {item.cost} points
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 leading-tight">{item.name}</h4>
                        <p className="text-[10px] text-slate-500 leading-relaxed">{item.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          if (!canAfford || !onRedeemReward) return;
                          setIsRedeemingId(item.id);
                          try {
                            await onRedeemReward(item.id, item.name, item.cost);
                          } finally {
                            setIsRedeemingId(null);
                          }
                        }}
                        disabled={!canAfford || isRedeemingId === item.id}
                        className={`w-full text-xs font-bold mt-4 py-2 rounded-lg transition-all border ${
                          isRedeemingId === item.id ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-wait' :
                          canAfford
                            ? 'bg-blue-600 border-blue-500 hover:bg-blue-505 text-white cursor-pointer hover:scale-[1.01]'
                            : 'bg-slate-50 border-slate-200 text-slate-350 cursor-not-allowed'
                        }`}
                      >
                        {isRedeemingId === item.id ? 'Processing...' : canAfford ? 'Redeem Ticket' : 'Need More Points'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* My Active Redeemed Vouchers */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                My Redeemed Vouchers ({redeemedVouchers.length})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {redeemedVouchers.map((voucher) => (
                  <div key={voucher.id} className="bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border border-emerald-250/60 rounded-xl p-4 flex gap-4 text-left shadow-xs relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                    
                    <div className="bg-white border border-emerald-150 p-2 rounded-lg shrink-0 flex items-center justify-center h-14 w-14 shadow-xs">
                      <QrCode className="w-10 h-10 text-emerald-600 animate-pulse" />
                    </div>

                    <div className="space-y-1 w-full">
                      <div className="flex justify-between items-center w-full">
                        <span className="text-[8px] font-mono font-extrabold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.5 rounded border border-emerald-200 uppercase">
                          Active Coupon
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {voucher.redeemedAt?.toDate ? voucher.redeemedAt.toDate().toLocaleDateString() : new Date(voucher.redeemedAt).toLocaleDateString()}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-800 leading-snug">{voucher.itemName}</h4>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[10px] font-mono font-extrabold text-slate-800 tracking-wider bg-white border border-slate-200 px-2 py-0.5 rounded shadow-2xs select-all">
                          {voucher.code}
                        </span>
                        <span className="text-[8px] text-slate-450 uppercase font-bold">Code</span>
                      </div>
                    </div>
                  </div>
                ))}

                {redeemedVouchers.length === 0 && (
                  <div className="sm:col-span-2 text-center py-8 bg-white border border-slate-200 rounded-xl">
                    <Gift className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">No active vouchers yet</p>
                    <p className="text-[10px] text-slate-400 mt-1">Submit visual verification proofs to earn points and redeem them here!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 space-y-6">
            {/* Points Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-xs relative overflow-hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
              <div className="space-y-2">
                <span className="text-[10px] font-mono font-bold text-blue-600 uppercase tracking-widest block">Active Citizen Profile</span>
                <h3 className="text-lg font-bold text-slate-850 capitalize">{user.displayName}</h3>
                <p className="text-xs text-slate-500">Thank you for making Centerville cleaner, safer, and better for everyone.</p>
                
                <div className="flex gap-4 pt-2">
                  <div className="bg-white rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-mono text-slate-600 shadow-xs">
                    Daily Streak: <strong className="text-amber-600 font-bold">5 Days</strong>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-mono text-slate-600 shadow-xs">
                    Rank: <strong className="text-blue-600 font-bold">#5 in Ward</strong>
                  </div>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0 bg-white px-6 py-4 rounded-xl border border-slate-200 w-full sm:w-auto shadow-xs">
                <span className="text-[10px] font-mono text-slate-400 block uppercase">Balance Points</span>
                <span className="text-4xl font-extrabold font-mono text-amber-500 tracking-tight">{user.points} <span className="text-sm font-normal text-slate-450">pts</span></span>
                <span className="text-[9px] text-emerald-600 font-bold font-mono block mt-1">+25 pts pending review</span>
              </div>
            </div>

            {/* Badge Progress Bracket */}
            {nextBadge && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-xs">
                <div className="flex justify-between items-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <span>Next Badge Bracket</span>
                  <span className="text-blue-600 font-bold font-mono">{Math.round(progress)}% Complete</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between items-start text-[11px] text-slate-500 leading-normal">
                  <div>
                    Next Badge: <strong className="text-slate-700 font-bold">{nextBadge.name}</strong> • requires <strong className="text-slate-700 font-bold">{nextBadge.pointsRequired} pts</strong>
                  </div>
                  <div>
                    Need {nextBadge.pointsRequired - user.points} more points
                  </div>
                </div>
              </div>
            )}

            {/* Badges Display Grid */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" />
                Community Status Badges
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {BADGES.map((badge) => {
                  const isUnlocked = user.points >= badge.pointsRequired;
                  return (
                    <div 
                      key={badge.id} 
                      className={`rounded-xl border p-4 flex gap-4 transition-all duration-200 shadow-xs text-left ${
                        isUnlocked 
                          ? 'bg-white border-slate-200' 
                          : 'bg-slate-50 border-slate-200 opacity-50'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${badge.color} p-[1.5px] shrink-0 flex items-center justify-center`}>
                        <div className="w-full h-full bg-slate-550 rounded-[10px] flex items-center justify-center">
                          {badge.icon === 'Shield' && <Shield className="w-6 h-6 text-white" />}
                          {badge.icon === 'Eye' && <Eye className="w-6 h-6 text-white" />}
                          {badge.icon === 'Sparkles' && <Sparkles className="w-6 h-6 text-white" />}
                          {badge.icon === 'Trophy' && <Trophy className="w-6 h-6 text-white" />}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-800">{badge.name}</h4>
                          {isUnlocked && (
                            <span className="text-[8px] font-bold font-mono text-emerald-600 uppercase bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-normal">{badge.description}</p>
                        <span className="text-[9px] font-mono text-slate-400 block">Requires {badge.pointsRequired} Points</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Global Leaderboard Column with Monthly Hero Showcase */}
        <div className="space-y-6 h-full flex flex-col">
          {/* Community Hero of the Month Golden Showcase */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-5 shadow-sm relative overflow-hidden text-left">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-400/10 rounded-full blur-xl pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-20 h-20 bg-orange-400/5 rounded-full blur-lg pointer-events-none" />
            
            <div className="flex items-center gap-1.5 text-amber-700 text-[10px] font-bold uppercase tracking-wider mb-3">
              <Trophy className="w-4 h-4 text-amber-500 animate-pulse" />
              Community Hero of the Month
            </div>
            
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 p-[2px] flex items-center justify-center shadow-md">
                  <div className="w-full h-full bg-amber-100 rounded-full flex items-center justify-center text-base font-extrabold text-amber-800">
                    CR
                  </div>
                </div>
                <div className="absolute -top-2 -right-1 bg-amber-400 text-amber-950 p-0.5 rounded-full shadow-xs border border-white text-[10px]">
                  👑
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-extrabold text-slate-800">Carlos Rivera</h4>
                <p className="text-[10px] text-amber-800 font-semibold bg-amber-100/70 border border-amber-200/50 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                  Clean City Champion • Midtown Sector
                </p>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-600 leading-normal mt-3 italic">
              "Carlos logged and verified 14 infrastructure hazards in Midtown Ward this month alone, triggering critical road and safety repairs that saved 72 hours of SLA delay!"
            </p>
            
            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-amber-200/50 text-center">
              <div className="bg-white/80 rounded-lg p-1.5 border border-amber-200/30">
                <span className="text-[8px] text-slate-400 uppercase font-mono block">Reports</span>
                <span className="text-xs font-bold text-slate-700">12 Filed</span>
              </div>
              <div className="bg-white/80 rounded-lg p-1.5 border border-amber-200/30">
                <span className="text-[8px] text-slate-400 uppercase font-mono block">Verifications</span>
                <span className="text-xs font-bold text-slate-700">24 Approved</span>
              </div>
              <div className="bg-white/80 rounded-lg p-1.5 border border-amber-200/30">
                <span className="text-[8px] text-slate-400 uppercase font-mono block">Points</span>
                <span className="text-xs font-bold text-amber-600">420 pts</span>
              </div>
            </div>
          </div>

          {/* Global Ward Leaderboard */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-4 shadow-sm h-full">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-4 text-left">
              <Users className="w-4 h-4 text-amber-500" />
              Ward Leaderboard
            </h3>

            <div className="space-y-2.5">
              {dynamicLeaderboard.map((leader) => (
                <div 
                  key={leader.rank} 
                  className={`rounded-lg p-2.5 border flex items-center justify-between gap-4 transition-all shadow-xs text-left ${
                    leader.isCurrentUser 
                      ? 'bg-blue-50 border-blue-200' 
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Rank Node */}
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                      leader.rank === 1 ? 'bg-amber-400 text-slate-900 shadow-xs' :
                      leader.rank === 2 ? 'bg-slate-300 text-slate-900' :
                      leader.rank === 3 ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {leader.rank}
                    </div>

                    {/* Avatar Initials */}
                    <div className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700 uppercase">
                      {leader.avatar}
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        {leader.name}
                        {leader.isCurrentUser && <span className="text-[8px] bg-blue-600 text-white font-mono px-1 rounded">You</span>}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-mono capitalize">{leader.badge}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono font-bold text-amber-600">{leader.points}</span>
                    <span className="text-[8px] font-mono text-slate-400 block">pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 text-center">
            <span className="text-[10px] font-mono text-slate-400 block">Weekly leaderboard resets in 4 days</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
