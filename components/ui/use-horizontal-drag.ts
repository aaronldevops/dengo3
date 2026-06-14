import { useRef } from "react";

// 按住並左右拖曳：往右拖叫 onPrev，往左拖叫 onNext，每超過 step 像素觸發一次
export function useHorizontalDrag(onPrev: () => void, onNext: () => void, step = 60) {
  const dragging = useRef(false);
  const lastX = useRef(0);

  return {
    style: { touchAction: "pan-y" as const, cursor: "grab" },
    onPointerDown: (e: React.PointerEvent) => {
      dragging.current = true;
      lastX.current = e.clientX;
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastX.current;
      if (dx > step) { onPrev(); lastX.current = e.clientX; }
      else if (dx < -step) { onNext(); lastX.current = e.clientX; }
    },
    onPointerUp: () => { dragging.current = false; },
    onPointerLeave: () => { dragging.current = false; },
  };
}
