const provinces: Record<string, string> = {
  NL: 'ニューファンドランド・ラブラドール州', PE: 'プリンスエドワードアイランド州', NS: 'ノバスコシア州',
  NB: 'ニューブランズウィック州', QC: 'ケベック州', ON: 'オンタリオ州', MB: 'マニトバ州',
  SK: 'サスカチュワン州', AB: 'アルバータ州', BC: 'ブリティッシュコロンビア州',
  YT: 'ユーコン準州', NT: 'ノースウエスト準州', NU: 'ヌナブト準州',
};

const features: Record<string, string> = {
  LAKE: '湖・池', RIV: '川', MTN: '山', BAY: '湾', CAPE: '岬', ISL: '島', SHL: '浅瀬', CHAN: '水路',
  PARK: '公園', UNP: '地名', FALL: '滝', RAP: '早瀬', VALL: '谷', PLN: '平原', GLAC: '氷河', SEAU: '海底地形',
  BCH: '浜', CLF: '崖', IR: '先住民保留地', CITY: '市', TOWN: '町', VILG: '村', HAM: '集落', SITE: '史跡', ROAD: '道路',
};

export const categories: Record<string, string> = {
  pointer: '指示語・あいさつ', insult: '悪口・失敗', mood: '気分', mystery: 'なぞ・名無し', body: 'からだ',
  food: '食べもの', drink: 'お酒', stuff: '日用品', calendar: '暦・行事', people: '人・お金',
  fantasy: 'ファンタジー', spooky: '不穏', long: '長い名前',
};

export const provinceLabel = (code: string) => provinces[code] ?? code;
export const featureLabel = (code: string) => features[code] ?? '地物';
