/** Alto de la barra superior (asa de arrastre), en píxeles. */
export const VIDEO_BAR_HEIGHT = 30;
export const VIDEO_MIN_WIDTH = 240;

/** Alto total del elemento para un ancho dado: vídeo 16:9 + barra. */
export const videoHeightFor = (width: number) =>
  Math.round((width * 9) / 16) + VIDEO_BAR_HEIGHT;
