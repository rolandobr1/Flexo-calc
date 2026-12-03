/**
 * Envases (latas y botellas) y paquetes predeterminados del generador de dielines.
 * Medidas en pulgadas: diámetro del cuerpo y alto total. Las de catálogo son los formatos estándar
 * de la industria (fichas de fabricantes de latas y botellas); siempre se pueden ajustar a mano.
 */
import type { Acomodo } from './calculo';
import type { TipoEnvase } from './areas';
import type { ClaseSilueta } from './siluetas';

export type IdEnvase =
  | 'lata330-atlantic'
  | 'lata330'
  | 'lata330-sleek'
  | 'lata355'
  | 'lata222-mini'
  | 'lata250-slim'
  | 'lata250-sleek'
  | 'lata355-sleek'
  | 'lata355-slim'
  | 'lata473'
  | 'lata500'
  | 'pet500'
  | 'pet600'
  | 'pet1000'
  | 'pet2000'
  | 'vidrio355-longneck'
  | 'vidrio355-stubby'
  | 'galon-cuadrado'
  | 'medio-galon-cuadrado'
  | 'galon-redondo'
  | 'personalizado';

export interface Envase {
  id: Exclude<IdEnvase, 'personalizado'>;
  nombre: string;
  diametro: number;
  /** Alto de costado (el envase acostado, a lo largo de la repetición). */
  alto: number;
  /** Lata o botella: cambia los márgenes de las áreas críticas en los costados. */
  tipo: TipoEnvase;
  /** Cómo se dibuja en los costados. */
  clase: ClaseSilueta;
}

export const ENVASES: Envase[] = [
  // Latas
  {
    id: 'lata330-atlantic',
    nombre: 'Lata 330 ml · como el plano de Atlantic',
    diametro: 2.5,
    alto: 4.6,
    tipo: 'lata',
    clase: 'lata',
  },
  { id: 'lata330', nombre: 'Lata 330 ml estándar', diametro: 2.62, alto: 4.54, tipo: 'lata', clase: 'lata' },
  { id: 'lata330-sleek', nombre: 'Lata 330 ml sleek', diametro: 2.29, alto: 5.72, tipo: 'lata', clase: 'lata' },
  { id: 'lata355', nombre: 'Lata 355 ml (12 oz) estándar', diametro: 2.62, alto: 4.82, tipo: 'lata', clase: 'lata' },
  { id: 'lata222-mini', nombre: 'Lata 222 ml (7.5 oz) mini', diametro: 2.28, alto: 4.11, tipo: 'lata', clase: 'lata' },
  { id: 'lata250-slim', nombre: 'Lata 250 ml (8.4 oz) slim', diametro: 2.1, alto: 5.28, tipo: 'lata', clase: 'lata' },
  {
    id: 'lata250-sleek',
    nombre: 'Lata 250 ml (8.4 oz) sleek',
    diametro: 2.26,
    alto: 4.53,
    tipo: 'lata',
    clase: 'lata',
  },
  { id: 'lata355-sleek', nombre: 'Lata 355 ml (12 oz) sleek', diametro: 2.26, alto: 6.14, tipo: 'lata', clase: 'lata' },
  { id: 'lata355-slim', nombre: 'Lata 355 ml (12 oz) slim', diametro: 2.1, alto: 6.61, tipo: 'lata', clase: 'lata' },
  { id: 'lata473', nombre: 'Lata 473 ml (16 oz) tallboy', diametro: 2.6, alto: 6.19, tipo: 'lata', clase: 'lata' },
  { id: 'lata500', nombre: 'Lata 500 ml', diametro: 2.6, alto: 6.61, tipo: 'lata', clase: 'lata' },
  // Botellas
  { id: 'pet500', nombre: 'Botella PET 500 ml (16.9 oz)', diametro: 2.63, alto: 8.0, tipo: 'botella', clase: 'pet' },
  { id: 'pet600', nombre: 'Botella PET 600 ml (20 oz)', diametro: 2.8, alto: 9.4, tipo: 'botella', clase: 'pet' },
  { id: 'pet1000', nombre: 'Botella PET 1 L (aprox.)', diametro: 3.15, alto: 11.0, tipo: 'botella', clase: 'pet' },
  { id: 'pet2000', nombre: 'Botella PET 2 L', diametro: 4.3, alto: 12.5, tipo: 'botella', clase: 'pet' },
  {
    id: 'vidrio355-longneck',
    nombre: 'Botella de vidrio 355 ml (12 oz) longneck',
    diametro: 2.4,
    alto: 9.0,
    tipo: 'botella',
    clase: 'longneck',
  },
  {
    id: 'vidrio355-stubby',
    nombre: 'Botella de vidrio 355 ml (12 oz) stubby',
    diametro: 2.7,
    alto: 6.2,
    tipo: 'botella',
    clase: 'stubby',
  },
  // Galones (HDPE, tapa 38 mm). En los cuadrados, "diámetro" = lado de la base.
  {
    id: 'galon-cuadrado',
    nombre: 'Galón cuadrado 1 gal (128 oz) con asa',
    diametro: 5.96,
    alto: 9.79,
    tipo: 'galon',
    clase: 'galon',
  },
  {
    id: 'medio-galon-cuadrado',
    nombre: 'Medio galón cuadrado (64 oz) con asa',
    diametro: 3.83,
    alto: 9.28,
    tipo: 'galon',
    clase: 'galon',
  },
  {
    id: 'galon-redondo',
    nombre: 'Galón redondo 1 gal con asa (agua)',
    diametro: 6.2,
    alto: 11.6,
    tipo: 'galon',
    clase: 'galon-redondo',
  },
];

export const PAQUETES: Record<6 | 12 | 24, { columnas: number; filas: number }> = {
  6: { columnas: 3, filas: 2 },
  12: { columnas: 4, filas: 3 },
  24: { columnas: 6, filas: 4 },
};

/** Lateral a cada lado del paquete: siempre 2" al empezar (se puede cambiar a mano). */
export function lateralPorDefecto(_latas: number): number {
  return 2;
}

/** Id del envase predeterminado con esas medidas, o 'personalizado'. */
export function envaseSegunMedidas(diametro: number, alto: number): IdEnvase {
  const e = ENVASES.find((x) => Math.abs(x.diametro - diametro) < 0.001 && Math.abs(x.alto - alto) < 0.001);
  return e ? e.id : 'personalizado';
}

/** Acomodo al elegir un paquete: nested con 24 latas o más. */
export function acomodoPorDefecto(latas: number): Acomodo {
  return latas >= 24 ? 'nested' : 'normal';
}

/** Columnas × filas para una cantidad cualquiera: el acomodo más cuadrado, con más columnas que filas. */
export function acomodoPropuesto(latas: number): { columnas: number; filas: number } {
  const n = Math.max(1, Math.round(latas));
  for (let f = Math.floor(Math.sqrt(n)); f >= 1; f--) {
    if (n % f === 0) return { columnas: n / f, filas: f };
  }
  return { columnas: n, filas: 1 };
}
