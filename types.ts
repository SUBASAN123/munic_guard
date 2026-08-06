
export enum ReportMode {
  INFRASTRUCTURE = 'City Repair',
  SECURITY = 'Public Safety'
}

export enum Category {
  // Infrastructure
  LAMP = 'Street Lamp',
  WATER_TANK = 'Water Tank',
  ROAD = 'Road/Pavement',
  SEWAGE = 'Sewage/Drainage',
  
  // Security
  VIOLENCE = 'Violent Action',
  THEFT = 'Theft/Robbery',
  VANDALISM = 'Vandalism',
  SUSPICIOUS = 'Suspicious Activity',
  
  // General
  OTHER = 'Other Concern'
}

export enum ReportStatus {
  SUBMITTED = 'Submitted',
  VERIFIED = 'Verified by AI',
  IN_PROGRESS = 'Work in Progress',
  ESCALATED = 'Escalated to Authorities',
  RESOLVED = 'Resolved'
}

export type AppTab = 'report' | 'history' | 'sentinel' | 'emergency';

export interface Report {
  id: string;
  mode: ReportMode;
  category: Category;
  description: string;
  images: string[];
  video?: string;
  location: {
    latitude?: number;
    longitude?: number;
    manualAddress: string;
  };
  status: ReportStatus;
  timestamp: number;
  aiAnalysis?: string;
  urgencyLevel?: 'Low' | 'Medium' | 'High' | 'CRITICAL';
  environmentalImpact?: {
    wastedResources: string;
    safetyRiskScore: number;
  };
  escalationReason?: string;
  escalatedTimestamp?: number;
}
