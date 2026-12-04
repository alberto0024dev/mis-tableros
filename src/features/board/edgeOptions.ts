import { MarkerType, type DefaultEdgeOptions } from '@xyflow/react';

/**
 * Aspecto común de todas las flechas: línea curva con punta de flecha en el
 * destino. El color y el grosor van en global.css (para que la flecha
 * seleccionada cambie de color). interactionWidth amplía la zona de clic sin
 * cambiar el grosor visible.
 */
export const EDGE_DEFAULTS = {
  markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
  interactionWidth: 28,
} satisfies DefaultEdgeOptions;

/** Color de la punta de flecha (debe coincidir con --color-arrow). */
export const ARROW_COLOR = '#55504a';
