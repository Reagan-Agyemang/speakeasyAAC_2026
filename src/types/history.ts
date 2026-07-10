export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'listener';
  timestamp: number;
  emoji?: string;
}
