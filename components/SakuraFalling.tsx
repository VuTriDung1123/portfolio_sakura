"use client";
import { useEffect, useState } from "react";

interface Petal {
  id: number;
  left: string;
  animDuration: string;
  size: string;
  delay: string;
}

export default function SakuraFalling() {
  const [petals, setPetals] = useState<Petal[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const t = setTimeout(() => {
      setIsMounted(true);
      const arr = Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        animDuration: `${5 + Math.random() * 10}s`,
        size: `${10 + Math.random() * 15}px`,
        delay: `${Math.random() * 5}s`,
      }));
      setPetals(arr);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  if (!isMounted) return null;

  return (
    <>
      <style jsx global>{`
        @keyframes sakura-fall {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(120vh) rotate(360deg);
            opacity: 0.1;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 9999,
          overflow: "hidden",
        }}
      >
        {petals.map((p) => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              top: "-10vh",
              left: p.left,
              width: p.size,
              height: p.size,
              background: "#ffc0cb",
              borderRadius: "100% 0 100% 0",
              boxShadow: "1px 1px 2px rgba(0,0,0,0.1)",
              animationName: "sakura-fall",
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              animationFillMode: "backwards",
              animationDuration: p.animDuration,
              animationDelay: p.delay,
              opacity: 0.8,
            }}
          />
        ))}
      </div>
    </>
  );
}
