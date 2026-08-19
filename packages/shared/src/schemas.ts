import { z } from 'zod';

export const MAX_FREEHAND_POINTS = 2000;
export const MAX_OPS_PER_SUBMIT = 200;
export const MAX_TEXT_LENGTH = 5000;

export const ElementTypeSchema = z.enum([
  'rect',
  'ellipse',
  'arrow',
  'line',
  'freehand',
  'text',
  'sticky',
]);

export const PointSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

const PointsArraySchema = z
  .array(z.number().finite())
  .max(MAX_FREEHAND_POINTS * 2);

export const BaseElementSchema = z.object({
  id: z.string().min(1).max(64),
  type: ElementTypeSchema,
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite(),
  height: z.number().finite(),
  rotation: z.number().finite(),
  strokeColor: z.string().min(1).max(32),
  fillColor: z.string().min(1).max(32),
  strokeWidth: z.number().finite().min(0).max(64),
  opacity: z.number().finite().min(0).max(1),
  zIndex: z.string().min(1).max(64),
  version: z.number().int().min(0),
  updatedBy: z.string().min(1).max(64),
  updatedAt: z.number().finite().min(0),
  isDeleted: z.boolean(),
  points: PointsArraySchema.optional(),
  content: z.string().max(MAX_TEXT_LENGTH).optional(),
  fontSize: z.number().finite().min(6).max(200).optional(),
});

export const ElementUpdatePropsSchema = z
  .object({
    x: z.number().finite().optional(),
    y: z.number().finite().optional(),
    width: z.number().finite().optional(),
    height: z.number().finite().optional(),
    rotation: z.number().finite().optional(),
    strokeColor: z.string().min(1).max(32).optional(),
    fillColor: z.string().min(1).max(32).optional(),
    strokeWidth: z.number().finite().min(0).max(64).optional(),
    opacity: z.number().finite().min(0).max(1).optional(),
    zIndex: z.string().min(1).max(64).optional(),
    points: PointsArraySchema.optional(),
    content: z.string().max(MAX_TEXT_LENGTH).optional(),
    fontSize: z.number().finite().min(6).max(200).optional(),
  })
  .strict();

export const OpSchema = z.discriminatedUnion('t', [
  z.object({
    t: z.literal('add'),
    el: BaseElementSchema,
  }),
  z.object({
    t: z.literal('update'),
    id: z.string().min(1).max(64),
    props: ElementUpdatePropsSchema,
    version: z.number().int().min(0),
  }),
  z.object({
    t: z.literal('delete'),
    id: z.string().min(1).max(64),
    version: z.number().int().min(0),
  }),
  z.object({
    t: z.literal('reorder'),
    id: z.string().min(1).max(64),
    zIndex: z.string().min(1).max(64),
    version: z.number().int().min(0),
  }),
]);

export const OpSubmitSchema = z.object({
  opId: z.string().min(1).max(128),
  ops: z.array(OpSchema).min(1).max(MAX_OPS_PER_SUBMIT),
  baseSeq: z.number().int().min(0),
});

export const RoomJoinSchema = z.object({
  boardId: z.string().min(1).max(64),
  user: z.object({
    userId: z.string().min(1).max(64),
    name: z.string().min(1).max(64),
    color: z.string().min(1).max(32),
  }),
});

export const PresenceUpdateSchema = z.object({
  cursor: PointSchema.nullable(),
  selectedIds: z.array(z.string().min(1).max(64)).max(200),
});

export const ResyncRequestSchema = z.object({
  lastSeq: z.number().int().min(0),
});
