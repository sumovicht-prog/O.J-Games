export type GameCategory =
  | 'All'
  | 'Shooter'
  | 'Racing'
  | 'Action'
  | 'Arcade'
  | 'Sports'
  | 'Multiplayer'
  | 'Puzzle';

export type SpiceLevel = 'Mild' | 'Medium' | 'Extra Hot' | "Flamin' Hot";

export interface GameEntry {
  id: string;
  title: string;
  category: Exclude<GameCategory, 'All'>;
  heat: SpiceLevel;
  popular: boolean;
  thumbnail: string;
  url: string;
  iframe: string;
}

export type ActiveSection = 'games' | 'popular' | 'browser' | 'favorites' | 'about';

export type CloakPresetId = 'docs' | 'classroom' | 'wikipedia' | 'khan';
