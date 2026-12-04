/**
 * Los reproductores incrustados (iframe) se quedan con el ratón: si arrastras
 * un elemento, redimensionas o desplazas el tablero y el puntero pasa por
 * encima de uno, el movimiento se "pierde". Mientras hay un botón pulsado
 * FUERA de un iframe, se marca el documento y el CSS deja pasar el ratón por
 * encima de los iframes (ver global.css). Una pulsación DENTRO de un iframe
 * no llega a este documento, así que el reproductor sigue siendo usable.
 */
export function initPointerShield(): void {
  const root = document.documentElement;
  const on = () => root.setAttribute('data-pointer-down', '');
  const off = () => root.removeAttribute('data-pointer-down');

  window.addEventListener('pointerdown', on, true);
  window.addEventListener('pointerup', off, true);
  window.addEventListener('pointercancel', off, true);
  window.addEventListener('blur', off);
  // Por si el botón se soltó fuera de la ventana.
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.buttons === 0) off();
    },
    true,
  );
}
