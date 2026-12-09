import React, { useCallback, useEffect, useRef } from 'react';

/**
 * Card wrapper that tracks the pointer and exposes it to CSS as
 * `--mx` / `--my` inside its own box, so `.jw-spot` can paint a soft
 * emerald spotlight wherever the cursor is.
 *
 * Coordinates are written straight to the node inside requestAnimationFrame —
 * no state, no re-render, one frame at most per pointer move.
 */
const SpotlightCard = ({ as: Tag = 'div', className = '', children, ...rest }) => {
  const ref = useRef(null);
  const frame = useRef(0);

  const handlePointerMove = useCallback((event) => {
    if (frame.current) return;
    const { clientX, clientY } = event;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      node.style.setProperty('--mx', `${Math.round(clientX - rect.left)}px`);
      node.style.setProperty('--my', `${Math.round(clientY - rect.top)}px`);
    });
  }, []);

  useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    },
    []
  );

  return (
    <Tag ref={ref} onPointerMove={handlePointerMove} className={className} {...rest}>
      {children}
    </Tag>
  );
};

export default SpotlightCard;
