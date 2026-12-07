export type Locale = "en" | "am" | "om";

export interface LocalizedText {
  en: string;
  am: string;
  om: string;
}

export interface ServiceDetail {
  slug: string;
  title: LocalizedText;
  shortDesc: LocalizedText;
  whatItIs: LocalizedText;
  whoNeedsIt: LocalizedText[];
  assessmentProcess: LocalizedText;
  treatmentSteps: LocalizedText[];
  benefitsAndLimitations: LocalizedText;
  aftercare: LocalizedText[];
  faqs: { q: LocalizedText; a: LocalizedText }[];
}

export interface JournalArticle {
  slug: string;
  category: LocalizedText;
  title: LocalizedText;
  excerpt: LocalizedText;
  readTime: string;
  publishedAt: string;
  body: {
    en: string[];
    am: string[];
    om: string[];
  };
}

export interface SmileCase {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
  summary: LocalizedText;
  beforeImage: string;
  afterImage: string;
}

