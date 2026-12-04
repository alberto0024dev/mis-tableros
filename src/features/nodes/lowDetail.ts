/**
 * Zoom por debajo del cual las imágenes dejan de dibujarse y se muestra un
 * rectángulo gris en su lugar (con el mismo tamaño y posición).
 *
 * Por qué: con muy poco zoom caben cientos de imágenes en pantalla, y cada una
 * obliga a leerla de la base de datos y a decodificarla entera (una de 2000 px
 * ocupa ~12 MB ya decodificada) aunque se vea del tamaño de un sello.
 *
 * El zoom mínimo del tablero es 0,1 y el normal es 1. Ajusta este valor:
 * más alto = el rectángulo gris aparece antes (más rápido, pero se ven menos
 * imágenes al alejarse); más bajo = las imágenes se ven hasta más lejos.
 */
export const LOW_DETAIL_ZOOM = 0.25;
