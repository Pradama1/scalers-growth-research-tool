export interface TechStack {
  name: string;
  category: string;
  tag?: string;
}

export interface NewsItem {
  title: string;
  url: string;
  date: string;
  snippet: string;
  source: string;
}

export interface Competitor {
  name: string;
  url: string;
  snippet: string;
}

export interface ReviewPlatform {
  platform: string;
  rating: string;
  count: string;
  url: string;
  sentiment: string;
}

export interface SocialProfile {
  platform: string;
  url: string;
  followers: string;
  present: boolean;
}

export interface JobPosting {
  title: string;
  url: string;
  snippet: string;
}

export interface CompanyProfile {
  legalName?: string;
  founded?: string;
  headquarters?: string;
  employees?: string;
  revenue?: string;
  founders?: string[];
  industry?: string;
  description?: string;
  funding?: string;
  appStore?: string;
  playStore?: string;
}

export interface SWOTItem {
  point: string;
  detail: string;
}

export interface SWOT {
  strengths: SWOTItem[];
  weaknesses: SWOTItem[];
  opportunities: SWOTItem[];
  threats: SWOTItem[];
}

export interface GrowthScore {
  score: number;
  breakdown: {
    webPresence: number;
    techMaturity: number;
    growthSignals: number;
    marketPosition: number;
  };
  verdict: string;
}

export interface SalesTrigger {
  type: "hiring" | "funding" | "expansion" | "tech-gap" | "news" | "other";
  signal: string;
  action: string;
}

export interface Contact {
  name: string;
  title: string;
  email: string;
  linkedin: string;
  phone: string;
  photoUrl: string;
  source: "apollo" | "hunter";
  confidence: number | null;
}

export interface ResearchReport {
  company: string;
  url: string;
  overview: string;
  profile: CompanyProfile;
  contacts: Contact[];
  emailPattern: string;
  reviews: ReviewPlatform[];
  socialProfiles: SocialProfile[];
  jobPostings: JobPosting[];
  techStack: TechStack[];
  recentNews: NewsItem[];
  competitors: Competitor[];
  growthSignals: string[];
  swot: SWOT;
  growthScore: GrowthScore;
  salesTriggers: SalesTrigger[];
  generatedAt: string;
}

// Lead Finder types
export type SocialScore = "none" | "low" | "active";
export type RevenueRange = "any" | "under100k" | "100k-500k" | "500k-2m" | "2m-10m" | "10m+";
export type LeadMode = "local" | "highprofile";

export interface LeadBusiness {
  name: string;
  address: string;
  phone: string;
  website: string;
  rating: string;
  reviewCount: string;
  category: string;
  estimatedRevenue: string;
  revenueRange: RevenueRange;
  socialScore: SocialScore;
  socialDetails: {
    facebook: boolean;
    instagram: boolean;
    linkedin: boolean;
    twitter: boolean;
    runningAds: boolean;
  };
  mapsUrl: string;
  isHighProfile: boolean;
  snippet: string;
}

// Financial model types
export interface FinancialQuestion {
  id: string;
  question: string;
  type: "text" | "select" | "number";
  options?: string[];
}

export interface AdChannel {
  name: string;
  budget: number;
  percentage: number;
  rationale: string;
  expectedResults: string;
  adTypes: string[];
}

export interface FinancialPlan {
  totalBudget: number;
  summary: string;
  channels: AdChannel[];
  timeline: string;
  creativeRecommendations: string[];
  warnings: string[];
}
