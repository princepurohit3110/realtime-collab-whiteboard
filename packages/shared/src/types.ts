export type ElementType =
  | 'rect'
  | 'ellipse'
  | 'arrow'
  | 'line'
  | 'freehand'
  | 'text'
  | 'sticky';

export type ToolType = ElementType | 'select' | 'eraser' | 'pan';

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  zIndex: string;
  version: number;
  updatedBy: string;
  updatedAt: number;
  isDeleted: boolean;
  /** Relative [x1, y1, x2, y2, ...] points for line, arrow, and freehand */
  points?: number[];
  /** Text content for text and sticky note elements */
  content?: string;
  /** Font size in world px for text and sticky note elements */
  fontSize?: number;
}

export type ElementUpdateProps = Partial<
  Omit<BaseElement, 'id' | 'type' | 'version' | 'updatedBy' | 'updatedAt' | 'isDeleted'>
>;

export interface Scene {
  elements: Record<string, BaseElement>;
}

export interface Point {
  x: number;
  y: number;
}

export interface PresenceUser {
  userId: string;
  name: string;
  color: string;
  cursor: Point | null;
  selectedIds: string[];
}
