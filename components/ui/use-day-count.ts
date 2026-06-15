"use client";
import { useState, useEffect } from "react";

// 手機（≤640px）回傳 4，桌面回傳 7
export function useDayCount() {
  const [count, setCount] = useState(7);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setCount(mq.matches ? 4 : 7);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return count;
}
