import { loadSettings, type RateTier } from "../config";

const VIDEO_SELECTOR = "video";
const STYLE_ID = "jdk-player-style";

/** 按预告片时长算目标倍速: 命中起始时长最高的一档, 一档都不命中时用最短的那档 */
export function targetRate(duration: number, tiers: RateTier[]): number {
  if (!Number.isFinite(duration) || duration <= 0) return 1;
  const sorted = tiers.toSorted((a, b) => a.after - b.after);
  let rate = sorted[0]?.rate ?? 1;
  for (const tier of sorted) {
    if (duration >= tier.after) rate = tier.rate;
  }
  return rate;
}

/**
 * 放大预告片播放器。
 * 站点给 #preview-video-box 写死 width:900px, 只是内联一张 <style>, 关掉就还原。
 * 高度取窗口的九成再减去 48px 边距, 宽度按 16:9 换算, 所以永远先满足高度、比例不变形。
 */
const ENLARGE_CSS = `#preview-video-box.fancybox__content {
  width: min(96vw, calc((90vh - 48px) * 16 / 9));
  max-width: 96vw;
  max-height: calc(90vh - 48px);
  margin: auto;
  padding: 0;
}

#preview-video-box.fancybox__content video {
  display: block;
  width: 100%;
  height: auto;
  max-height: calc(90vh - 48px);
}`;

export function applyPlayerStyle(enlarge: boolean) {
  const style = document.getElementById(STYLE_ID);
  if (!enlarge) {
    style?.remove();
    return;
  }
  if (style) return;
  const injected = document.createElement("style");
  injected.id = STYLE_ID;
  injected.textContent = ENLARGE_CSS;
  document.head.append(injected);
}

/**
 * 预告片增强:
 * - 首次播放时解除静音
 * - 元数据加载后按 duration 设置一次倍速, 之后不再干预 (用户可自行修改)
 * - 按设置放大播放器
 *
 * 站点用 fancybox 打开预告片时可能克隆/移动 video 节点, 所以按元素逐个 hook 而不是只认固定父节点。
 */
export function setupPlayer() {
  const hooked = new WeakSet<HTMLVideoElement>();

  applyPlayerStyle(loadSettings().player.enlarge);

  const hook = (video: HTMLVideoElement) => {
    if (hooked.has(video)) return;
    hooked.add(video);

    const applyMute = () => {
      const { player } = loadSettings();
      if (!player.unmute) return;
      video.muted = false;
      if (video.volume === 0) video.volume = 1;
      console.info("[JavDB Kit] 预告片已解除静音");
    };

    const applyRate = () => {
      const { player } = loadSettings();
      if (!player.autoSpeed) return;
      if (video.dataset.jdkRateApplied === "1") return;
      const rate = targetRate(video.duration, player.tiers);
      video.dataset.jdkRateApplied = "1";
      video.dataset.jdkRate = String(rate);
      video.playbackRate = rate;
      console.info(`[JavDB Kit] 预告片时长 ${Math.round(video.duration)}s, 倍速 ${rate}x`);
    };

    video.addEventListener("play", applyMute, { once: true });
    video.addEventListener("loadedmetadata", applyRate);
    if (video.readyState >= 1) applyRate();
  };

  const scan = () => {
    for (const video of document.querySelectorAll<HTMLVideoElement>(VIDEO_SELECTOR)) hook(video);
  };

  scan();
  // 预告片按需加载, video 节点可能在点击后才出现或被替换
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
}
