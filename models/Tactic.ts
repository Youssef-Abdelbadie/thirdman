import mongoose, { Schema, Model } from 'mongoose';
import type { TacticDocument } from '@/types/tactics';

const PlayerNodeSchema = new Schema(
  {
    id: { type: String, required: true },
    number: { type: Number, required: true },
    role: { type: String, required: true },
    team: { type: String, enum: ['home', 'away'], required: true },
    x: { type: Number, required: true, min: 0, max: 100 },
    y: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const TacticalArrowSchema = new Schema(
  {
    id: { type: String, required: true },
    from: { type: [Number], required: true },
    to: { type: [Number], required: true },
    type: { type: String, enum: ['pass', 'run', 'press'], required: true },
    attachedEntityId: { type: String, required: false },
  },
  { _id: false }
);

const DangerZoneSchema = new Schema(
  {
    id: { type: String, required: false },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    w: { type: Number, required: true },
    h: { type: Number, required: true },
    label: { type: String, required: false },
    color: { type: String, enum: ['amber', 'cyan', 'crimson'], required: false },
    isCustom: { type: Boolean, required: false },
  },
  { _id: false }
);

const TacticFrameSchema = new Schema(
  {
    stepId: { type: Number, required: true },
    title: { type: String, required: true },
    trigger: { type: String, required: false },
    description: { type: String, default: '' },
    ball: {
      x: { type: Number, required: true, min: 0, max: 100 },
      y: { type: Number, required: true, min: 0, max: 100 },
    },
    players: { type: [PlayerNodeSchema], default: [] },
    arrows: { type: [TacticalArrowSchema], default: [] },
    overlaysData: {
      offsideLineX: { type: Number },
      dangerZones: { type: [DangerZoneSchema], default: undefined },
    },
  },
  { _id: false }
);

const TacticSchema = new Schema<TacticDocument>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: {
      type: String,
      enum: ['possession', 'attacking', 'defending', 'set-pieces'],
      default: 'possession',
    },
    howToCounter: { type: String, default: '' },
    matchReference: {
      fixture: { type: String },
      competition: { type: String },
      date: { type: String },
      note: { type: String },
    },
    isCurated: { type: Boolean, default: false },
    manager: {
      name: { type: String },
      club: { type: String },
      accentColor: { type: String },
    },
    defaultCamera: {
      type: String,
      enum: ['2d', 'broadcast', 'behindGoal', 'touchline'],
      default: '2d',
    },
    defaultOverlays: {
      type: [String],
      enum: ['offsideLine', 'voronoi', 'dangerZones'],
      default: [],
    },
    phases: {
      inPossession: { type: [TacticFrameSchema], required: true },
      outOfPossession: { type: [TacticFrameSchema], required: true },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const TacticModel: Model<TacticDocument> =
  (mongoose.models.Tactic as Model<TacticDocument>) ||
  mongoose.model<TacticDocument>('Tactic', TacticSchema);
