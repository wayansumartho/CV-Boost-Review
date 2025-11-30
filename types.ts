import { User as FirebaseUser } from 'firebase/auth';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  isGuest: boolean;
}

export interface AnalysisResult {
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  refinedBulletPoints: string[];
  candidateName?: string;
}

export interface CVRecord {
  id?: string;
  userId: string;
  fileName: string;
  timestamp: number;
  result: AnalysisResult;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
