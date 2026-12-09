export type Category = string;

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  targetCpc: string;
  color?: string;
}


export interface Author {
  name: string;
  role: string;
  avatar: string;
  bio: string;
  verified: boolean;
}

export type StaffRole = 'Writer' | 'Editor' | 'Supervisor' | 'Manager';

export interface RolePermissions {
  canDraft: boolean;
  canUseAi: boolean;
  canReview: boolean;
  canPublish: boolean;
  canManageTeam: boolean;
  canManageAdSense: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  title: string;
  category?: string;
  avatar: string;
  bio: string;
  specialty: string[];
  articlesCount: number;
  verified: boolean;
  status: 'active' | 'on_leave';
  permissions: RolePermissions;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface CommentItem {
  id: string;
  author: string;
  date: string;
  content: string;
  likes: number;
}

/** Fields of an article that exist in another language (written/translated at authoring time). */
export interface LocalizedArticleFields {
  title: string;
  metaDescription: string;
  readingTime: string;
  keyTakeaways: string[];
  faqs: FAQItem[];
  content: string;
}

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  authorName: string;
  authorUrl?: string;
  thumbnailUrl: string;
  embedUrl: string;
  watchUrl: string;
}

export interface ArticleVisualizationData {
  type: 'workflow' | 'comparison' | 'checklist' | 'architecture';
  domain: string;
  title: string;
  subtitle: string;
  nodes: { label: string; detail: string; badge?: string }[];
  bars: { label: string; value: number; displayValue?: string; note?: string; source?: string }[];
  sourceSummary?: string;
  sourceUrl?: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category: Category;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  /** Semantically related (LSI) terms present in the article body; used for emphasis and structured data. */
  lsiKeywords?: string[];
  readingTime: string;
  publishDate: string;
  author: Author;
  featuredImage: string;
  imageAlt: string;
  keyTakeaways: string[];
  content: string;
  faqs: FAQItem[];
  youtubeVideos?: YouTubeVideoItem[];
  visualization?: ArticleVisualizationData;
  /** ISO time; artikel baru tampil untuk publik setelah waktu ini. */
  scheduledAt?: string;
  /** true = draf, tidak tampil untuk publik. */
  draft?: boolean;
  /** ISO time perubahan terakhir. */
  updatedAt?: string;
  views: number;
  shares: number;
  tags: string[];
  seoScore: number;
  estimatedCpc: string;
  comments: CommentItem[];
  featured?: boolean;
  /** Full native translations produced by the admin editor (es/de/fr/ja/id/ar). English is the master. */
  translations?: Partial<Record<'es' | 'de' | 'fr' | 'ja' | 'id' | 'ar', LocalizedArticleFields>>;
}

export type Language = 'en' | 'es' | 'de' | 'fr' | 'ja' | 'id' | 'ar';

export type AdSlotType = 
  | 'header_leaderboard'
  | 'sidebar_rectangle'
  | 'in_article'
  | 'in_feed'
  | 'sticky_sidebar'
  | 'anchor_bottom'
  | 'multiplex';

export interface KeywordAnalysis {
  keyword: string;
  volume: number;
  difficulty: number;
  cpc: string;
  trend: string;
  competition: 'Low' | 'Medium' | 'High';
  intent: 'Informational' | 'Commercial' | 'Transactional';
  tier1Demographics: Record<string, string>;
  suggestedLsi: string[];
}

export interface AnalyticsMetrics {
  liveVisitors: number;
  dailyPageviews: number;
  monthlyPageviews: number;
  organicSearchPct: number;
  adSenseEstEarnings: number;
  adSenseRpm: number;
  averageCtr: number;
  tier1Breakdown: { country: string; flag: string; share: number; visitors: number }[];
  topKeywords: { keyword: string; impressions: number; clicks: number; position: number }[];
}

export interface PushNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  link?: string;
  type: 'breaking' | 'traffic' | 'revenue' | 'system';
}

export interface GeneratedImageItem {
  id: string;
  url: string;
  prompt: string;
  aspectRatio: string;
  imageSize?: '1K' | '2K' | '4K';
  model: string;
  createdAt: string;
  isEdited?: boolean;
  originalUrl?: string;
  altText?: string;
}
