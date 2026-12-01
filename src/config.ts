import { GM_getValue, GM_setValue } from "vite-plugin-monkey/dist/client";

/** 一档倍速: 预告片时长达到 after 秒时使用 rate */
export interface RateTier {
  /** 本档起始时长 (秒) */
  after: number;
  /** 本档倍速 */
  rate: number;
}

export interface Settings {
  player: {
    /** 打开预告片时自动解除静音 */
    unmute: boolean;
    /** 根据预告片时长自动设置一次倍速 */
    autoSpeed: boolean;
    /** 三档倍速, 按起始时长升序; 第一档固定从 0 秒起 */
    tiers: RateTier[];
    /** 放大预告片播放器 */
    enlarge: boolean;
  };
  marker: {
    /** 列表页标记看过的影片 */
    enabled: boolean;
    /** 番号命中但 url 未命中时显示「可能看过」 */
    markMaybe: boolean;
  };
  exporter: {
    /** 翻页抓取间隔 (毫秒) */
    interval: number;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  player: {
    unmute: true,
    autoSpeed: true,
    tiers: [
      { after: 0, rate: 1 },
      { after: 90, rate: 1.5 },
      { after: 180, rate: 2 },
    ],
    enlarge: true,
  },
  marker: { enabled: true, markMaybe: true },
  exporter: { interval: 400 },
};

const SETTINGS_KEY = "jdk:settings:v1";

export function loadSettings(): Settings {
  const raw = GM_getValue<Partial<Settings> | null>(SETTINGS_KEY, null);
  if (!raw) return structuredClone(DEFAULT_SETTINGS);
  return {
    player: { ...DEFAULT_SETTINGS.player, ...raw.player },
    marker: { ...DEFAULT_SETTINGS.marker, ...raw.marker },
    exporter: { ...DEFAULT_SETTINGS.exporter, ...raw.exporter },
  };
}

export function saveSettings(next: Settings) {
  GM_setValue(SETTINGS_KEY, next);
}
