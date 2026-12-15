export interface LittleNote {
  title: string;
  detail: string;
}

export interface KeepsakeData {
  brandTitle: string;
  coupleNames: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImageUrl: string;
  startDate: string;
  photoUrl: string;
  photoCaption: string;
  photoDate: string;
  letterGreeting: string;
  letterBody: string;
  letterClosing: string;
  letterSignature: string;
  littleNotes: LittleNote[];
  bgmUrl?: string;
  bgmTitle?: string;
  bgmVolume?: number;
}
