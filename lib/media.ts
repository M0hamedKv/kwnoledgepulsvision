/**
 * Media utility for KV STUDIO.
 * Normalizes video URLs for iOS Safari & Android Chrome compatibility and provides
 * lightweight video posters so cards never render black rectangles while buffering
 * or when mobile Low Power Mode defers autoplay.
 */

export interface VideoOptimizationOptions {
  width?: number;
  quality?: "auto" | "good" | "eco" | "best";
  crop?: string;
}

const LOCAL_VIDEO_POSTERS: Record<string, string> = {
  "/videos/exploded_dirgram.mp4": "/videos/exploded_dirgram.webp",
  "/videos/street_2.mp4": "/videos/street_2.webp",
  "/videos/track_night.mp4": "/videos/track_night.webp",
  "/videos/Untitled-5.mp4": "/videos/Untitled-5.webp",
  "/videos/CAM-PADEL.mp4": "/videos/CAM-PADEL.webp",
  "/interactive/webdevelopment/seenintro.mp4":
    "/interactive/webdevelopment/website-cover.webp",
};

/**
 * Returns clean, cross-browser MP4 video URLs.
 * - Preserves direct Cloudinary CDN URLs without injecting heavy synchronous transforms.
 * - Converts QuickTime `.mov` Cloudinary delivery URLs to `.mp4` so Android Chrome plays them natively.
 */
export function getOptimizedVideoUrl(
  url: string | undefined,
  _options: VideoOptimizationOptions = {}
): string {
  void _options;
  if (!url) return "";
  let normalized = url;

  if (normalized.includes("/video/upload/") && !normalized.includes("/video/upload/v")) {
    normalized = normalized.replace(/\/video\/upload\/[^/]+\/v/, "/video/upload/v");
  }

  if (
    normalized.includes("res.cloudinary.com/") &&
    normalized.includes("/video/upload/") &&
    /\.mov($|\?)/i.test(normalized)
  ) {
    normalized = normalized.replace(/\.mov($|\?)/i, ".mp4$1");
  }

  return normalized;
}

/**
 * Resolves a lightweight poster image URL for any Cloudinary or mapped local video.
 */
export function getVideoPosterUrl(
  url: string | undefined,
  _width = 1280
): string | undefined {
  void _width;
  if (!url) return undefined;

  if (LOCAL_VIDEO_POSTERS[url]) {
    return LOCAL_VIDEO_POSTERS[url];
  }

  if (url.includes("res.cloudinary.com/") && url.includes("/video/upload/")) {
    const clean = url
      .replace(/\/video\/upload\/[^/]+\/v/, "/video/upload/v")
      .replace(/\.mov($|\?)/i, ".mp4$1");
    return clean.replace(
      /\/video\/upload\/(v\d+\/[^.?]+)\.(mp4|m4v|webm)(\?.*)?$/i,
      "/video/upload/so_0/$1.jpg"
    );
  }

  return undefined;
}

/**
 * Enforces mobile-safe muted inline playback attributes and safely starts playback.
 * Handles Safari/WKWebView `webkit-playsinline`, SSR hydration guards, and retries on `canplay`.
 */
export function playMutedVideo(video: HTMLVideoElement | null): void {
  if (!video) return;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");

  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      const retryOnCanPlay = () => {
        video.play().catch(() => {});
      };
      video.addEventListener("canplay", retryOnCanPlay, { once: true });
    });
  }
}

/**
 * Unlocks muted video autoplay on iOS Low Power Mode upon first user touch/pointer interaction.
 */
export function attachFirstTouchVideoUnlock(
  getVideos: () => HTMLVideoElement[]
): () => void {
  if (typeof window === "undefined") return () => {};
  const unlock = () => {
    getVideos().forEach((vid) => {
      if (vid.paused) {
        playMutedVideo(vid);
      }
    });
  };
  window.addEventListener("touchstart", unlock, { once: true, passive: true });
  window.addEventListener("pointerdown", unlock, { once: true, passive: true });
  return () => {
    window.removeEventListener("touchstart", unlock);
    window.removeEventListener("pointerdown", unlock);
  };
}
