export interface Phrase {
  id: string | number;
  emoji: string;
  label: string;
  phrase: string;
  translations?: Record<string, string>; // language code -> translated phrase
}

export interface CategoryData {
  id: string;
  title: string;
  icon: string;
  color: string;
  phrases: Phrase[];
}
