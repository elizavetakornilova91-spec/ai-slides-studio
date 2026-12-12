export type LayoutType =
  | 'title'
  | 'columns-2'
  | 'columns-3'
  | 'quote'
  | 'big-number'
  | 'comparison'
  | 'timeline'
  | 'chart-focus'
  | 'table-focus'
  | 'image-split';

export type BlockType =
  | 'heading'
  | 'text'
  | 'list'
  | 'quote'
  | 'metric'
  | 'image'
  | 'chart'
  | 'table';

export interface SlideBlock {
  id: string;
  type: BlockType;
  content: string;
  items?: string[];
  fontSize?: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  widthPercent?: number;
  minHeight?: number;
  chartData?: {
    kind: 'bar' | 'line' | 'pie';
    labels: string[];
    values: number[];
    seriesName?: string;
  };
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  imageUrl?: string;
}

export interface Slide {
  id: string;
  order: number;
  layout: LayoutType;
  title: string;
  blocks: SlideBlock[];
  notes?: string;
}

export interface PresentationStyle {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  bgSlide: string;
  bgCard: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  border: string;
  fontHeading: string;
  fontBody: string;
  radius: string;
  cardShadow: string;
  layoutDensity: 'compact' | 'balanced' | 'airy';
  accentBar: boolean;
}

export interface Presentation {
  id: string;
  title: string;
  styleId: string;
  createdAt: number;
  updatedAt: number;
  slides: Slide[];
}
