/**
 * Manga para el dieline: la repetición debe ser el desarrollo de una manga de la tabla de cilindros
 * (columna de rollos). Solapado total = desarrollo − largo del paquete; válido entre 2·s − 1 y 2·s.
 */
import { MANGA_DATABASE } from '../costo';

export interface OpcionManga {
  manga: number;
  reps: number;
  desarrollo: number;
  solapadoTotal: number;
  cumple: boolean;
}

const EPS = 1e-9;

export function opcionesManga(
  largoPaquete: number,
  solapado: number,
): { cumplen: OpcionManga[]; sugerida: OpcionManga | null; enRango: boolean } {
  const ideal = 2 * solapado;
  const todas: OpcionManga[] = [];
  for (const item of MANGA_DATABASE) {
    item.rollos.forEach((desarrollo, i) => {
      const solapadoTotal = desarrollo - largoPaquete;
      const cumple = solapadoTotal >= ideal - 1 - EPS && solapadoTotal <= ideal + EPS;
      todas.push({ manga: item.mm, reps: i + 1, desarrollo, solapadoTotal, cumple });
    });
  }
  const distancia = (o: OpcionManga) => Math.abs(o.solapadoTotal - ideal);
  const cumplen = todas.filter((o) => o.cumple).sort((a, b) => a.desarrollo - b.desarrollo);

  if (cumplen.length) {
    const sugerida = [...cumplen].sort((a, b) => a.reps - b.reps || distancia(a) - distancia(b))[0];
    return { cumplen, sugerida, enRango: true };
  }
  const posibles = todas.filter((o) => o.solapadoTotal >= 0);
  const sugerida = posibles.length ? [...posibles].sort((a, b) => distancia(a) - distancia(b) || a.reps - b.reps)[0] : null;
  return { cumplen, sugerida, enRango: false };
}

/**
 * Repetición fijada por el cliente: todas las mangas ordenadas de la más cercana a la más lejana
 * (en empate, la de menos repeticiones). `cumple` dice si el solapado que deja está en rango.
 */
export function mangasPorCercania(repeticion: number, largoPaquete: number, solapado: number): OpcionManga[] {
  const ideal = 2 * solapado;
  const enRango = repeticion - largoPaquete >= ideal - 1 - EPS && repeticion - largoPaquete <= ideal + EPS;
  const todas: OpcionManga[] = [];
  for (const item of MANGA_DATABASE) {
    item.rollos.forEach((desarrollo, i) => {
      todas.push({ manga: item.mm, reps: i + 1, desarrollo, solapadoTotal: repeticion - largoPaquete, cumple: enRango });
    });
  }
  return todas.sort((a, b) => Math.abs(a.desarrollo - repeticion) - Math.abs(b.desarrollo - repeticion) || a.reps - b.reps);
}
