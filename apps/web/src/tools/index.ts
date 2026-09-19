import type { ToolType } from '@collab/shared';
import { EraserTool } from './eraserTool';
import { FreehandTool } from './freehandTool';
import { PanTool } from './panTool';
import { SelectTool } from './selectTool';
import { ShapeTool } from './shapeTools';
import type { Tool } from './Tool';

export const tools: Record<ToolType, Tool> = {
  select: new SelectTool(),
  rect: new ShapeTool('rect'),
  ellipse: new ShapeTool('ellipse'),
  line: new ShapeTool('line'),
  arrow: new ShapeTool('arrow'),
  freehand: new FreehandTool(),
  text: new ShapeTool('text'),
  sticky: new ShapeTool('sticky'),
  eraser: new EraserTool(),
  pan: new PanTool(),
};
