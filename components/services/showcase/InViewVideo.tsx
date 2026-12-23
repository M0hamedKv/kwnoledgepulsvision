"use client";

import React, { useRef, useEffect } from "react";
import { getOptimizedVideoUrl, getVideoPosterUrl, playMutedVideo } from "@/lib/media";

export interface InViewVideoProps {
  src: string;
  className?: string;
  poster?: string;
  isMuted?: boolean;
}

export const InViewVideo: React.FC<InViewVideoProps> = ({
  src,
  className = "",
  poster,
  isMuted = true,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const optimizedSrc = getOptimizedVideoUrl(src, { width: 1280, quality: "good" });
  const effectivePoster = poster || getVideoPosterUrl(src, 800);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (isMuted) {
              playMutedVideo(video);
            } else {
              video.play().catch(() => {});
            }
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [optimizedSrc, isMuted]);

  return (
    <video
      ref={videoRef}
      src={optimizedSrc}
      poster={effectivePoster}
      loop
      muted={isMuted}
      playsInline
      preload="metadata"
      className={className}
    />
  );
};

export default InViewVideo;

