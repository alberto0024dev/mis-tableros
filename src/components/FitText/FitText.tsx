import { useLayoutEffect, useRef } from 'react';
import clsx from 'clsx';
import styles from './FitText.module.css';

type Props = {
  text: string;
  /** Tamaño de letra mínimo y máximo, en px. */
  min?: number;
  max?: number;
  className?: string;
};

/**
 * Texto que ocupa el máximo espacio de su contenedor: se agranda si es corto y
 * se encoge si es largo (con saltos de línea). Busca el tamaño mayor que cabe
 * y se recalcula si el contenedor cambia de tamaño. El contenedor debe tener
 * un tamaño que NO dependa del texto (alto fijo o flex con min-height: 0).
 */
export function FitText({ text, min = 13, max = 52, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const boxEl = box.current;
    const labelEl = label.current;
    if (!boxEl || !labelEl) return;

    const fit = () => {
      // Primero se encoge la letra para que ninguna palabra se parta; solo si
      // ni siquiera al tamaño mínimo cabe (una palabra larguísima) se permite partirla.
      labelEl.style.overflowWrap = 'normal';
      let low = min;
      let high = max;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        labelEl.style.fontSize = `${mid}px`;
        const fits =
          labelEl.scrollHeight <= boxEl.clientHeight && labelEl.scrollWidth <= boxEl.clientWidth;
        if (fits) low = mid;
        else high = mid - 1;
      }
      labelEl.style.fontSize = `${low}px`;
      if (labelEl.scrollWidth > boxEl.clientWidth || labelEl.scrollHeight > boxEl.clientHeight) {
        labelEl.style.overflowWrap = 'anywhere';
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(boxEl);
    return () => observer.disconnect();
  }, [text, min, max]);

  return (
    <div ref={box} className={clsx(styles.box, className)}>
      <span ref={label} className={styles.label}>
        {text}
      </span>
    </div>
  );
}
