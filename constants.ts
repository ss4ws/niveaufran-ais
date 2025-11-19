import { CefrLevel, ProficiencyData } from './types';

export const PROFICIENCY_LEVELS: ProficiencyData[] = [
  {
    id: CefrLevel.A1,
    label: 'A1 - Beginner',
    description: 'Simple phrases, basic vocabulary, slow pace.',
    color: 'bg-green-100 text-green-800 border-green-200',
  },
  {
    id: CefrLevel.A2,
    label: 'A2 - Elementary',
    description: 'Routine tasks, familiar matters, frequent vocabulary.',
    color: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  {
    id: CefrLevel.B1,
    label: 'B1 - Intermediate',
    description: 'Standard input, personal interests, connected text.',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  {
    id: CefrLevel.B2,
    label: 'B2 - Upper Intermediate',
    description: 'Complex text, abstract topics, fluency and spontaneity.',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  {
    id: CefrLevel.C1,
    label: 'C1 - Advanced',
    description: 'Demanding texts, implicit meaning, flexible language use.',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  {
    id: CefrLevel.C2,
    label: 'C2 - Mastery',
    description: 'Virtually everything heard/read, finer shades of meaning.',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
  },
];

export const DEFAULT_INPUT_TEXT = `La tour Eiffel est une tour de fer puddlé de 330 mètres de hauteur située à Paris, à l’extrémité nord-ouest du parc du Champ-de-Mars en bordure de la Seine dans le 7ᵉ arrondissement. Son adresse officielle est le 5, avenue Anatole-France.`;
