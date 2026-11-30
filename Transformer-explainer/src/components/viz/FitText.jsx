import { useLayoutEffect, useRef, useState } from 'react';

/**
 * SVG <text> that shrinks to `maxWidth` when a translation is longer than the box it sits in.
 * Short labels render untouched; long ones are compressed with textLength.
 */
export default function FitText({ maxWidth, children, ...props }) {
  const ref = useRef(null);
  const [fit, setFit] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.getComputedTextLength) return;
    el.removeAttribute('textLength');
    const len = el.getComputedTextLength();
    setFit(len > maxWidth ? maxWidth : null);
  }, [children, maxWidth]);

  return (
    <text ref={ref} {...props} {...(fit ? { textLength: fit, lengthAdjust: 'spacingAndGlyphs' } : {})}>
      {children}
    </text>
  );
}
