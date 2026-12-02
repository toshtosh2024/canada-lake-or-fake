export interface Lake {
  name: string;
  ja: string;
  category: string;
}

export interface RealLake extends Lake {
  id: string;
  province: string;
  lat: number;
  lon: number;
  bbox: number[];
  decision: string;
  location: string | null;
  sameNameCount: number;
  note?: string;
}

export interface NearMiss {
  id: string;
  name: string;
  concise: string;
  province: string;
}

export interface FakeLake extends Lake {
  rivals: string[];
  nearMisses: NearMiss[];
}

interface SpecialBase {
  id: string;
  prompt: string;
  options: string[];
  explain: string;
}
export type Special = SpecialBase & (
  | { ask: 'real' | 'fake'; refs?: never }
  | { ask: 'custom'; refs: string[]; answerIndex: number }
);

export interface LakeData {
  verifiedAt: string;
  real: RealLake[];
  fake: FakeLake[];
  specials: Special[];
}

export type Question =
  | { type: 'single'; lake: RealLake | FakeLake; isReal: boolean }
  | { type: 'pickReal' | 'pickFake'; options: (RealLake | FakeLake)[]; answerIndex: number }
  | { type: 'special'; special: Special; options: string[]; answerIndex: number };
