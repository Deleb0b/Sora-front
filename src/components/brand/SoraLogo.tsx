import { memo } from 'react';

/**
 * Logotipo de Sora: variante A (horizontal) y B (vertical) del Manual de Identidad Visual.
 *
 * Construido con la retícula del manual, en unidades del módulo x:
 * - Símbolo en una caja de 12x × 12x: dos círculos de radio 4x con centros a 4x
 *   (Coral Sora y Malva Abrazo), intersección en Ciruela Noche y dos ondas Coral
 *   de 5.5x y 7.5x de radio, grosor 1x y 76° de apertura.
 * - Separación de 3x entre símbolo y palabra (a la derecha en la horizontal, debajo en la vertical).
 * - «sora» en minúsculas, Nunito ExtraBold (800), cuerpo de 9.4x (78 % de la altura del símbolo),
 *   en Ciruela Noche. La fuente la carga @sora-app/ui.
 *
 * Cuándo usar cada una (manual, apartado 1):
 * - Horizontal: opción por defecto (encabezados). Mínimo 100 px de ancho.
 * - Vertical: espacios cuadrados o verticales, como pantallas de bienvenida. Mínimo 64 px de ancho.
 *
 * Si el equipo tiene los archivos originales del logotipo, deben reemplazar este componente.
 */

const X = 10; // módulo en unidades del viewBox
const CORAL = '#E4555D';
const MALVA = '#8E5FA8';
const CIRUELA = '#3B1F4E';

const SYMBOL = 12 * X;
const GAP = 3 * X;
const FONT_SIZE = 9.4 * X;
const WORD_WIDTH = 2.05 * FONT_SIZE; // ancho de «sora» en Nunito ExtraBold (2.05 em)
/** Altura de «sora» (solo minúsculas sin ascendentes: la altura x de Nunito, ~0.49 em). */
const WORD_HEIGHT = 0.49 * FONT_SIZE;

const r = 4 * X;
const half = Math.sqrt(r * r - (2 * X) ** 2); // mitad de la altura de la intersección
const sin = Math.sin((38 * Math.PI) / 180);
const cos = Math.cos((38 * Math.PI) / 180);

const LAYOUTS = {
  horizontal: {
    viewW: SYMBOL + GAP + WORD_WIDTH,
    viewH: SYMBOL,
    symbolX: 0,
    word: { x: SYMBOL + GAP, y: 9.1 * X, anchor: 'start' as const },
    minWidth: 100,
  },
  vertical: {
    viewW: WORD_WIDTH,
    viewH: SYMBOL + GAP + WORD_HEIGHT,
    symbolX: (WORD_WIDTH - SYMBOL) / 2,
    word: { x: WORD_WIDTH / 2, y: SYMBOL + GAP + WORD_HEIGHT, anchor: 'middle' as const },
    minWidth: 64,
  },
};

interface SoraLogoProps {
  variant?: keyof typeof LAYOUTS;
  /** Ancho en px (no baja del mínimo del manual: 100 px horizontal, 64 px vertical). */
  width?: number;
}

export const SoraLogo = memo(function SoraLogo({ variant = 'horizontal', width = 112 }: SoraLogoProps) {
  const layout = LAYOUTS[variant];
  const w = Math.max(layout.minWidth, width);
  const cx = layout.symbolX + 6 * X;
  const cy = 8 * X;
  const wave = (R: number) => `M ${cx - R * sin} ${cy - R * cos} A ${R} ${R} 0 0 1 ${cx + R * sin} ${cy - R * cos}`;

  return (
    <svg
      width={w}
      height={(w * layout.viewH) / layout.viewW}
      viewBox={`0 0 ${layout.viewW} ${layout.viewH}`}
      aria-hidden="true"
      focusable="false"
      className="sora-logo"
    >
      <path d={wave(5.5 * X)} fill="none" stroke={CORAL} strokeWidth={X} strokeLinecap="round" />
      <path d={wave(7.5 * X)} fill="none" stroke={CORAL} strokeWidth={X} strokeLinecap="round" />
      <circle cx={cx - 2 * X} cy={cy} r={r} fill={CORAL} />
      <circle cx={cx + 2 * X} cy={cy} r={r} fill={MALVA} />
      <path d={`M ${cx} ${cy - half} A ${r} ${r} 0 0 1 ${cx} ${cy + half} A ${r} ${r} 0 0 1 ${cx} ${cy - half} Z`} fill={CIRUELA} />
      <text
        x={layout.word.x}
        y={layout.word.y}
        textAnchor={layout.word.anchor}
        fill={CIRUELA}
        fontFamily="Nunito, 'Nunito Sans', system-ui, sans-serif"
        fontWeight={800}
        fontSize={FONT_SIZE}
      >
        sora
      </text>
    </svg>
  );
});
