export type EngineType = 'system' | 'kokoro' | 'unified' | 'cloud';

export interface SpeechPreferences {
  rate: number;
  pitch: number;
  vibration: boolean;
  voiceGender: 'male' | 'female';
  language: string;
}

export interface SpeechEngine {
  engineType: EngineType;
  speak(text: string, preferences: SpeechPreferences): Promise<void>;
  stop(): void;
  isInstalled(): Promise<boolean>;
}

export interface KokoroDownloadProgress {
  totalBytesWritten: number;
  totalBytesExpectedToWrite: number;
  percentage: number;
}
