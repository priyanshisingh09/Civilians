export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'citizen' | 'official';
  points: number;
  badges: string[];
  joinedAt: any;
  ward?: string;
}

export type IssueCategory = 
  | 'pothole' 
  | 'garbage' 
  | 'water_leakage' 
  | 'broken_streetlight' 
  | 'road_damage' 
  | 'illegal_dumping' 
  | 'drain_blockage' 
  | 'fallen_tree' 
  | 'open_manhole'
  | 'other';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export type DepartmentName = 
  | 'Roads Department' 
  | 'Water Department' 
  | 'Electricity Department' 
  | 'Sanitation Department' 
  | 'Municipal Corporation';

export type ComplaintStatus = 
  | 'reported' 
  | 'ai_verified' 
  | 'assigned' 
  | 'in_progress' 
  | 'resolved' 
  | 'closed';

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  confidence: number;
  department: DepartmentName;
  severity: SeverityLevel;
  severityConfidence: number;
  latitude: number;
  longitude: number;
  address: string;
  status: ComplaintStatus;
  reporterId: string;
  reporterName: string;
  createdAt: any;
  imageUrls: string[];
  votes: number;
  verifiedBy: string[]; // User IDs who verified this
  resolutionSummary?: string;
  resolutionImage?: string;
  isDuplicate: boolean;
  duplicateOf?: string; // ID of the original complaint
  feedbackRating?: number;
  feedbackText?: string;
  feedbackTags?: string[]; // Citizen satisfaction tags
  commentsCount?: number;
  // Drone Scanning values
  droneScanAltitude?: number;
  droneScanResolution?: string;
  droneScanHeatmapArea?: string;
  droneVisualScan?: boolean;
  // AI Engineering Estimates
  estimatedCostMaterial?: number;
  estimatedCostLabor?: number;
  estimatedCostEquipment?: number;
  allocatedBudgetTotal?: number;
  estimatedActiveRepairHours?: number;
  // IoT Sensor Telemetry
  iotSensorId?: string;
  iotTelemetryReading?: string;
  // AI Veracity Checks
  aiVeracityScore?: number;
  metadataAuthentic?: boolean;
  duplicateIndexCheck?: string;
  // Before / After Restored photos
  beforeImageUrl?: string;
  afterImageUrl?: string;
  // Volunteer & NGO matching
  ngoMatchedName?: string;
  ngoActivityDescription?: string;
  registeredVolunteersCount?: number;
  registeredVolunteersList?: string[]; // User IDs who signed up
}

export interface Comment {
  id: string;
  complaintId: string;
  userId: string;
  userName: string;
  userRole: 'citizen' | 'official';
  text: string;
  createdAt: any;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'status_change' | 'nearby_issue' | 'verification_request' | 'reward' | 'comment';
  isRead: boolean;
  createdAt: any;
  linkId?: string; // ID of the related complaint
}

export interface RewardTransaction {
  id: string;
  userId: string;
  pointsAdded: number;
  reason: string;
  createdAt: any;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name
  pointsRequired: number;
  color: string;
}

export interface VerificationProof {
  id: string;
  complaintId: string;
  userId: string;
  userName: string;
  userRole: 'citizen' | 'official';
  mediaUrl: string;
  mediaType: 'image' | 'video';
  comment: string;
  createdAt: any;
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  description: string;
  icon: string;
  category: 'transit' | 'community' | 'recreation' | 'utility';
}

export interface RedeemedVoucher {
  id: string;
  userId: string;
  itemId: string;
  itemName: string;
  cost: number;
  code: string;
  redeemedAt: any;
  status: 'active' | 'used';
}

