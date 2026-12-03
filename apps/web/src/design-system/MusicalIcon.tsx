import type { SVGProps } from 'react';
import spriteUrl from './musical-icons.svg?no-inline';
// Keep the literal JSON syntax used by the catalogue consistency test.
// prettier-ignore
export const musicalIcons = {
  "repertoire": {
    "label": "Repertório",
    "group": "domain"
  },
  "work": {
    "label": "Obra",
    "group": "domain"
  },
  "score": {
    "label": "Partitura",
    "group": "domain"
  },
  "parts": {
    "label": "Parte",
    "group": "domain"
  },
  "distribution": {
    "label": "Distribuição",
    "group": "domain"
  },
  "library": {
    "label": "Acervo",
    "group": "domain"
  },
  "ensemble": {
    "label": "Formação",
    "group": "domain"
  },
  "section": {
    "label": "Naipe",
    "group": "domain"
  },
  "voice": {
    "label": "Voz",
    "group": "domain"
  },
  "conducting": {
    "label": "Regência",
    "group": "domain"
  },
  "communication": {
    "label": "Comunicação",
    "group": "domain"
  },
  "rehearsal": {
    "label": "Ensaio",
    "group": "domain"
  },
  "strings": {
    "label": "Cordas",
    "group": "family"
  },
  "woodwinds": {
    "label": "Madeiras",
    "group": "family"
  },
  "brass": {
    "label": "Metais",
    "group": "family"
  },
  "percussion": {
    "label": "Percussão",
    "group": "family"
  },
  "choir": {
    "label": "Coro",
    "group": "family"
  },
  "keyboards": {
    "label": "Teclas",
    "group": "family"
  },
  "violin": {
    "label": "Violino",
    "group": "instrument"
  },
  "trumpet": {
    "label": "Trompete",
    "group": "instrument"
  },
  "flute": {
    "label": "Flauta",
    "group": "instrument"
  },
  "clarinet": {
    "label": "Clarinete",
    "group": "instrument"
  },
  "trombone": {
    "label": "Trombone",
    "group": "instrument"
  },
  "saxophone": {
    "label": "Saxofone",
    "group": "instrument"
  }
} as const;
export type MusicalIconName = keyof typeof musicalIcons;
type Props = Omit<SVGProps<SVGSVGElement>, 'name' | 'children'> & {
  name: MusicalIconName;
  size?: number;
  label?: string;
};
export function MusicalIcon({ name, size = 24, label, ...props }: Props) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <use href={`${spriteUrl}#${name}`} />
    </svg>
  );
}
