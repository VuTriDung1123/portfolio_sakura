"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function GlobalAudio() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pathname = usePathname();

  const [isPlaying, setIsPlaying] = useState(false);
  const hasInteractedRef = useRef(false);

  const isAdmin = pathname?.startsWith("/admin") ?? false;

  // Unlock background audio ONLY on valid browser user-activation gestures
  // (mousemove and scroll do not grant autoplay permission and previously broke click unlock)
  useEffect(() => {
    if (isAdmin || hasInteractedRef.current) return;

    const events: (keyof DocumentEventMap)[] = [
      "click",
      "touchstart",
      "keydown",
    ];

    const cleanup = () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleInteraction);
      });
    };

    const handleInteraction = () => {
      if (hasInteractedRef.current) {
        cleanup();
        return;
      }
      const audio = audioRef.current;
      if (!audio) return;

      audio
        .play()
        .then(() => {
          hasInteractedRef.current = true;
          setIsPlaying(true);
          cleanup();
        })
        .catch(() => {
          // Keep listeners active until a valid user activation succeeds
          setIsPlaying(false);
        });
    };

    events.forEach((event) => {
      document.addEventListener(event, handleInteraction, { passive: true });
    });

    return cleanup;
  }, [isAdmin]);

  // Pause automatically on /admin routes and resume if user had it playing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isAdmin) {
      audio.pause();
    } else if (isPlaying && hasInteractedRef.current) {
      audio.play().catch(() => setIsPlaying(false));
    }
  }, [pathname, isAdmin, isPlaying]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    hasInteractedRef.current = true;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  if (isAdmin) return null;

  return (
    <>
      <audio ref={audioRef} src="/music_japan.mp3" loop preload="none" />

      <button
        type="button"
        className="global-audio-btn"
        onClick={togglePlay}
        aria-label={isPlaying ? "Tắt nhạc nền" : "Bật nhạc nền"}
        style={{
          position: "fixed",
          bottom: "30px",
          left: "50px",
          width: "45px",
          height: "45px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #ff69b4, #ffc1e3)",
          color: "white",
          border: "2px solid white",
          boxShadow: "0 4px 15px rgba(255,105,180,0.4)",
          cursor: "pointer",
          zIndex: 999998,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.2rem",
          transition: "transform 0.3s",
        }}
        onMouseOver={(e) =>
          (e.currentTarget.style.transform = "scale(1.1) rotate(10deg)")
        }
        onMouseOut={(e) =>
          (e.currentTarget.style.transform = "scale(1) rotate(0deg)")
        }
        title={isPlaying ? "Tắt nhạc" : "Bật nhạc"}
      >
        {isPlaying ? "🎵" : "🔇"}
      </button>
    </>
  );
}
