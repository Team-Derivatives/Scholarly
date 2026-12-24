"use client";

import type { SyntheticEvent } from "react";
import { cn } from "@/lib/utils";

export function getYouTubeEmbedUrl(
  rawUrl: string,
  autoPlay = false,
): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId: string | null = null;

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v");
      } else if (
        parsed.pathname.startsWith("/embed/") ||
        parsed.pathname.startsWith("/shorts/")
      ) {
        videoId = parsed.pathname.split("/")[2] ?? null;
      }
    }

    if (!videoId || !/^[A-Za-z0-9_-]{6,}$/.test(videoId)) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}?rel=0${autoPlay ? "&autoplay=1" : ""}`;
  } catch {
    return null;
  }
}

interface LessonVideoPlayerProps {
  src: string;
  title: string;
  autoPlay?: boolean;
  className?: string;
  onTimeUpdate?: (e: SyntheticEvent<HTMLVideoElement>) => void;
  onPause?: (e: SyntheticEvent<HTMLVideoElement>) => void;
  onEnded?: (e: SyntheticEvent<HTMLVideoElement>) => void;
}

export function LessonVideoPlayer({
  src,
  title,
  autoPlay = false,
  className,
  onTimeUpdate,
  onPause,
  onEnded,
}: LessonVideoPlayerProps) {
  const youtubeEmbed = getYouTubeEmbedUrl(src, autoPlay);

  if (youtubeEmbed) {
    return (
      <iframe
        src={youtubeEmbed}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className={cn("aspect-video w-full border-0", className)}
      />
    );
  }

  return (
    <video
      src={src}
      controls
      playsInline
      autoPlay={autoPlay}
      onTimeUpdate={onTimeUpdate}
      onPause={onPause}
      onEnded={onEnded}
      className={cn("aspect-video w-full object-contain", className)}
    />
  );
}
