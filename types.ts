export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface SentimentDataPoint {
  month: string;
  score: number;
  reason?: string;
}

export interface ComparisonPoint {
  feature: string;
  item1: string;
  item2: string;
  winner?: 'item1' | 'item2' | 'tie';
}

export interface ComparisonData {
  item1Name: string;
  item2Name: string;
  winner: string;
  summary: string;
  points: ComparisonPoint[];
}

export interface AnalysisResult {
  verdict: string;
  redditConsensus: string;
  pros: string[];
  cons: string[];
  suggestions: string[];
  sentimentScore: number;
  sentimentTrend: SentimentDataPoint[];
  sources: GroundingChunk[];
  relevanceScore?: number;
  comparison?: ComparisonData | null;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}