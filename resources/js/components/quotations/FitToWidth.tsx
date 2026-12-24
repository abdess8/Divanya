import React, { useEffect, useRef, useState } from 'react';

/** Largeur d'une page A4 (210 mm) en pixels CSS. */
const A4_WIDTH = (210 / 25.4) * 96;

interface FitToWidthProps {
  children: React.ReactNode;
  /** Zoom demandé par l'utilisateur ; le devis ne dépasse jamais la largeur au zoom 1. */
  zoom?: number;
}

/**
 * Téléphone / tablette : le devis A4 est réduit pour tenir dans la largeur disponible,
 * sans page coupée ni défilement horizontal. Impression : taille réelle (voir index.css).
 */
export const FitToWidth: React.FC<FitToWidthProps> = ({ children, zoom = 1 }) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number }>({ scale: 1, height: 0 });

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const update = () => {
      if (!outer.clientWidth || !inner.offsetHeight) return;
      const scale = Math.min(1, outer.clientWidth / A4_WIDTH) * zoom;
      setFit({ scale, height: inner.offsetHeight * scale });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [zoom]);

  return (
    <div ref={outerRef} className="w-full min-w-0 overflow-x-auto">
      <div
        className="mx-auto public-quote-document"
        style={{ width: A4_WIDTH * fit.scale, height: fit.height || undefined, overflow: 'hidden' }}
      >
        <div
          ref={innerRef}
          className="public-quote-fit"
          style={{
            width: '210mm',
            transformOrigin: 'top left',
            transform: fit.scale !== 1 ? `scale(${fit.scale})` : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
