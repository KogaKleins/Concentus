import type { PaletteId } from '../appearance/theme';

type Work = {
  title: string;
  author: string;
  code: string;
  instrument: string;
  materials: number;
  state: 'Disponível' | 'Em preparação' | 'Rascunho';
};

type Organization = {
  name: string;
  initials: string;
  preset?: PaletteId;
  profiles: { name: string; role: string; active: boolean }[];
  program: string;
  rehearsal: string;
  works: Work[];
};

export const organizations = {
  aurora: {
    name: 'Orquestra Aurora',
    initials: 'OA',
    profiles: [
      { name: 'Lia Valença', role: 'Gestora de acervo', active: true },
      { name: 'André Lume', role: 'Músico · Violino I', active: true },
      { name: 'Bia Prado', role: 'Música · Violoncelo', active: false },
    ],
    program: 'Concerto de Inverno',
    rehearsal: 'Sábado, 18 de julho · 10h',
    works: [
      {
        title: 'Abertura da Serra',
        author: 'Helena Vale',
        code: 'AU-001',
        instrument: 'Violino I',
        materials: 6,
        state: 'Disponível',
      },
      {
        title: 'Suíte das Águas',
        author: 'Caio Ferraz',
        code: 'AU-002',
        instrument: 'Violino I',
        materials: 4,
        state: 'Em preparação',
      },
      {
        title: 'Noturno em Azul',
        author: 'Raul Mota',
        code: 'AU-003',
        instrument: 'Violino I',
        materials: 2,
        state: 'Rascunho',
      },
      {
        title: 'Dança das Folhas',
        author: 'Helena Vale',
        code: 'AU-004',
        instrument: 'Violino I',
        materials: 3,
        state: 'Disponível',
      },
    ],
  },
  horizonte: {
    name: 'Orquestra Horizonte',
    initials: 'OH',
    preset: 'alto',
    profiles: [
      { name: 'Nina Marés', role: 'Gestora de acervo', active: true },
      { name: 'Theo Silva', role: 'Músico · Flauta', active: true },
      { name: 'Ivo Sá', role: 'Músico · Oboé', active: false },
    ],
    program: 'Série Travessia',
    rehearsal: 'Domingo, 19 de julho · 15h',
    works: [
      {
        title: 'Prelúdio do Cais',
        author: 'Dora Vilar',
        code: 'HO-001',
        instrument: 'Flauta',
        materials: 5,
        state: 'Disponível',
      },
      {
        title: 'Variações do Ar',
        author: 'Nilo Cortez',
        code: 'HO-002',
        instrument: 'Flauta',
        materials: 3,
        state: 'Em preparação',
      },
      {
        title: 'Canção da Bruma',
        author: 'Dora Vilar',
        code: 'HO-003',
        instrument: 'Flauta',
        materials: 1,
        state: 'Rascunho',
      },
      {
        title: 'Entre Cordas',
        author: 'Nilo Cortez',
        code: 'HO-004',
        instrument: 'Flauta',
        materials: 2,
        state: 'Disponível',
      },
    ],
  },
} satisfies Record<string, Organization>;

export type OrganizationId = keyof typeof organizations;
export type DemoOrganization = Organization;
export type DemoWork = Work;

export function organizationId(value: string): OrganizationId {
  return value === 'horizonte' ? 'horizonte' : 'aurora';
}
