import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Goal extends Document {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ required: true, type: Number }) // Par exemple, un objectif numérique (pourcentage, nombre)
  target: number;

  @Prop({ type: Number, default: 0 }) // Progression actuelle (0 à 100 ou autre unité)
  progress: number;

  @Prop({ type: [Types.ObjectId], ref: 'Task', default: [] }) // Liens vers les tâches
  linkedTasks: Types.ObjectId[];

  createdAt: Date;
  updatedAt: Date;

  declare _id: Types.ObjectId;
}

export const GoalSchema = SchemaFactory.createForClass(Goal);