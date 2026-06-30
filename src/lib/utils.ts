import { db, collection, getDocs, addDoc, doc, setDoc } from './firebase';
import { SEED_COMPLAINTS } from './constants';
import { Complaint } from '../types';

// Calculate distance in meters between two GPS coordinates using Haversine formula
export function getDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // metres
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

// Seed initial database data if empty
export async function seedDatabaseIfEmpty() {
  try {
    const querySnapshot = await getDocs(collection(db, 'complaints'));
    if (querySnapshot.empty) {
      console.log('Complaints database is empty. Seeding initial civic issues...');
      for (const partialComplaint of SEED_COMPLAINTS) {
        // Create actual complaints
        const complaintData = {
          ...partialComplaint,
          createdAt: new Date(),
          verifiedBy: partialComplaint.verifiedBy || [],
          votes: partialComplaint.votes || 0,
          status: partialComplaint.status || 'reported',
          isDuplicate: false,
          commentsCount: partialComplaint.commentsCount || 0
        };
        await addDoc(collection(db, 'complaints'), complaintData);
      }
      console.log('Successfully seeded database!');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

// Formatting utilities
export function formatRelativeTime(dateInput: any): string {
  if (!dateInput) return 'just now';
  
  let date: Date;
  if (dateInput.toDate && typeof dateInput.toDate === 'function') {
    date = dateInput.toDate();
  } else if (dateInput instanceof Date) {
    date = dateInput;
  } else {
    date = new Date(dateInput);
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.round(diffMs / (1000 * 60));
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatCategory(category: string): string {
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getSeverityBadgeColor(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'bg-red-50 text-red-700 border-red-250';
    case 'high':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'medium':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'low':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-750 border-slate-200';
  }
}

export function getStatusBadgeColor(status: string): string {
  switch (status) {
    case 'reported':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'ai_verified':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'assigned':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'in_progress':
      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case 'resolved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'closed':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
}
