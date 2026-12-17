import { CupStyleId, ThemeId } from './types';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  price: number;
  bgGradient: string;
  surfaceBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  isDark: boolean;
  previewSwatches: [string, string, string];
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  'cafe-cream': {
    id: 'cafe-cream',
    name: 'Café Cream',
    price: 0,
    bgGradient: 'linear-gradient(165deg, #FFF7EE 0%, #FDEBD7 52%, #F6D8C2 100%)',
    surfaceBg: 'rgba(255, 255, 255, 0.72)',
    surfaceBorder: 'rgba(139, 94, 60, 0.14)',
    textPrimary: '#45281A',
    textMuted: '#8B6550',
    accent: '#D96B43',
    accentText: '#FFFFFF',
    isDark: false,
    previewSwatches: ['#FFF7EE', '#F6D8C2', '#D96B43'],
  },
  'matcha-garden': {
    id: 'matcha-garden',
    name: 'Matcha Garden',
    price: 120,
    bgGradient: 'linear-gradient(165deg, #F4FAF0 0%, #E0F0D8 55%, #C7E3BC 100%)',
    surfaceBg: 'rgba(255, 255, 255, 0.72)',
    surfaceBorder: 'rgba(56, 102, 65, 0.16)',
    textPrimary: '#213D27',
    textMuted: '#56785D',
    accent: '#4F9A58',
    accentText: '#FFFFFF',
    isDark: false,
    previewSwatches: ['#F4FAF0', '#C7E3BC', '#4F9A58'],
  },
  'sakura-dusk': {
    id: 'sakura-dusk',
    name: 'Sakura Dusk',
    price: 200,
    bgGradient: 'linear-gradient(165deg, #FFF0F6 0%, #FADCEB 52%, #E8C7F0 100%)',
    surfaceBg: 'rgba(255, 255, 255, 0.72)',
    surfaceBorder: 'rgba(166, 75, 130, 0.16)',
    textPrimary: '#4A1F3D',
    textMuted: '#8E587D',
    accent: '#D64C88',
    accentText: '#FFFFFF',
    isDark: false,
    previewSwatches: ['#FFF0F6', '#E8C7F0', '#D64C88'],
  },
  'midnight-boba': {
    id: 'midnight-boba',
    name: 'Midnight Boba',
    price: 300,
    bgGradient: 'linear-gradient(165deg, #191B2E 0%, #24213F 55%, #2D2247 100%)',
    surfaceBg: 'rgba(255, 255, 255, 0.09)',
    surfaceBorder: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#F7F3FF',
    textMuted: '#B6AFCE',
    accent: '#FF8A65',
    accentText: '#1A1324',
    isDark: true,
    previewSwatches: ['#191B2E', '#2D2247', '#FF8A65'],
  },
};

export interface CupStyleDef {
  id: CupStyleId;
  name: string;
  price: number;
  description: string;
}

export const CUP_STYLES: Record<CupStyleId, CupStyleDef> = {
  'boba-classic': {
    id: 'boba-classic',
    name: 'Classic Boba',
    price: 0,
    description: 'Tapered frosted boba tea cup with dome lid & wide straw',
  },
  'mason-jar': {
    id: 'mason-jar',
    name: 'Mason Jar',
    price: 150,
    description: 'Cozy café glass jar with metal collar & striped straw',
  },
  'potion-flask': {
    id: 'potion-flask',
    name: 'Alchemy Tube',
    price: 250,
    description: 'Sleek rounded crystal vial with glowing cork topper',
  },
};
