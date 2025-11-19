export enum CefrLevel {
  A1 = 'A1',
  A2 = 'A2',
  B1 = 'B1',
  B2 = 'B2',
  C1 = 'C1',
  C2 = 'C2',
}

export interface ProficiencyData {
  id: CefrLevel;
  label: string;
  description: string;
  color: string;
}

export interface ReformulationResult {
  originalText: string;
  reformulatedText: string;
  level: CefrLevel;
  explanation?: string;
}