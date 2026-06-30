import { Badge, Complaint, IssueCategory, SeverityLevel, DepartmentName } from '../types';

export const DEPARTMENTS: DepartmentName[] = [
  'Roads Department',
  'Water Department',
  'Electricity Department',
  'Sanitation Department',
  'Municipal Corporation'
];

export const BADGES: Badge[] = [
  {
    id: 'badge_newcomer',
    name: 'Civic Novice',
    description: 'Reported your very first civic issue.',
    icon: 'Shield',
    pointsRequired: 10,
    color: 'from-blue-400 to-cyan-500'
  },
  {
    id: 'badge_guardian',
    name: 'Community Guardian',
    description: 'Help verify 3 reports to keep our data accurate.',
    icon: 'Eye',
    pointsRequired: 50,
    color: 'from-purple-500 to-indigo-600'
  },
  {
    id: 'badge_hero',
    name: 'Neighborhood Hero',
    description: 'Accumulate 150 points through reports and resolutions.',
    icon: 'Sparkles',
    pointsRequired: 150,
    color: 'from-pink-500 to-rose-600'
  },
  {
    id: 'badge_champion',
    name: 'Clean City Champion',
    description: 'Get 5 sanitation reports successfully resolved.',
    icon: 'Trophy',
    pointsRequired: 300,
    color: 'from-amber-400 to-orange-500'
  }
];

// Seed complaints to initialize Firestore with if empty
export const SEED_COMPLAINTS: Partial<Complaint>[] = [
  {
    title: 'Severe Double Pothole near Intersection',
    description: 'Two deep potholes on the westbound lane, causing cars to swerve dangerously into oncoming traffic. They are about 15cm deep.',
    category: 'pothole',
    confidence: 0.96,
    department: 'Roads Department',
    severity: 'high',
    severityConfidence: 0.92,
    latitude: 40.7306,
    longitude: -74.0060,
    address: '82 W 3rd St, Greenwich Village, NY',
    status: 'assigned',
    reporterName: 'Sarah Jenkins',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    votes: 18,
    verifiedBy: ['uid_sarah', 'uid_tom', 'uid_lucas'],
    imageUrls: ['https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600'],
    isDuplicate: false,
    commentsCount: 3
  },
  {
    title: 'Illegal Industrial Dumping Site',
    description: 'Someone dumped several old batteries, chemical barrels, and construction waste right in the park buffer zone overnight.',
    category: 'illegal_dumping',
    confidence: 0.98,
    department: 'Sanitation Department',
    severity: 'critical',
    severityConfidence: 0.95,
    latitude: 40.7412,
    longitude: -73.9894,
    address: 'Madison Square Park Access Rd, NY',
    status: 'in_progress',
    reporterName: 'Marcus Vance',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    votes: 34,
    verifiedBy: ['uid_marcus', 'uid_lily', 'uid_jack', 'uid_emily'],
    imageUrls: ['https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600'],
    isDuplicate: false,
    commentsCount: 5
  },
  {
    title: 'Major Underground Pipe Leakage',
    description: 'Water has been bubbling up from under the sidewalk flagstones for 48 hours. The entire corner is flooded, causing severe icing and safety issues.',
    category: 'water_leakage',
    confidence: 0.94,
    department: 'Water Department',
    severity: 'high',
    severityConfidence: 0.89,
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'Broadway & Chambers St, NY',
    status: 'ai_verified',
    reporterName: 'Carlos Rivera',
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
    votes: 8,
    verifiedBy: ['uid_carlos'],
    imageUrls: ['https://images.unsplash.com/photo-1542013936693-8848e57423e3?auto=format&fit=crop&q=80&w=600'],
    isDuplicate: false,
    commentsCount: 1
  },
  {
    title: 'Flickering / Dead Streetlight Pole #402',
    description: 'Streetlight pole 402 is completely dead, leaving this entire residential block pitch black at night. Increases neighborhood safety concerns.',
    category: 'broken_streetlight',
    confidence: 0.91,
    department: 'Electricity Department',
    severity: 'medium',
    severityConfidence: 0.88,
    latitude: 40.7189,
    longitude: -74.0130,
    address: 'West St & Barclay St, Tribeca, NY',
    status: 'reported',
    reporterName: 'Alex Mercer',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    votes: 3,
    verifiedBy: [],
    imageUrls: ['https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&q=80&w=600'],
    isDuplicate: false,
    commentsCount: 0
  },
  {
    title: 'Fallen Elm Tree Blocking Bike Lane',
    description: 'A large elm branch snapped during the wind storm and is fully obstructing the bike lane and sidewalk near the canal path.',
    category: 'fallen_tree',
    confidence: 0.99,
    department: 'Municipal Corporation',
    severity: 'medium',
    severityConfidence: 0.97,
    latitude: 40.7250,
    longitude: -73.9980,
    address: 'Lafayette St & Houston St, NY',
    status: 'resolved',
    reporterName: 'Emma Watson',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    votes: 12,
    verifiedBy: ['uid_emma', 'uid_dan'],
    imageUrls: ['https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=600'],
    isDuplicate: false,
    commentsCount: 2,
    resolutionSummary: 'Municipal Corporation response crew arrived with chain saws, successfully chopped the fallen elm branch, cleared the bike lane, and swept up the debris.',
    resolutionImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=600'
  }
];

export const WARDS = [
  { id: 'ward_downtown', name: 'Downtown Ward', color: 'rgba(59, 130, 246, 0.15)' },
  { id: 'ward_tribeca', name: 'Tribeca District', color: 'rgba(16, 185, 129, 0.15)' },
  { id: 'ward_village', name: 'Greenwich Village', color: 'rgba(245, 158, 11, 0.15)' },
  { id: 'ward_midtown', name: 'Midtown Sector', color: 'rgba(139, 92, 246, 0.15)' }
];
