"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function TypewriterText({ words }: { words: string[] }) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const length = Array.isArray(words) ? words.length : 0;
  const wordsKey = length > 0 ? words.join("\0") : "";

  useEffect(() => {
    if (length <= 1) return;
    const interval = setInterval(() => {
      setCurrentWordIndex((prev) => (prev + 1) % length);
    }, 3000);
    return () => clearInterval(interval);
  }, [length, wordsKey]);

  if (length === 0) return null;

  const safeIndex = currentWordIndex % length;
  const currentWord = words[safeIndex];

  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        color: "#b71c1c",
        fontWeight: "bold",
      }}
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={`${safeIndex}-${currentWord}`}
          initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -15, filter: "blur(4px)" }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          style={{ display: "inline-block" }}
        >
          {currentWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
