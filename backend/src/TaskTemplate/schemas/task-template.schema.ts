import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class TaskTemplate extends Document {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({
    type: String,
    enum: ['Urgent', 'Haut', 'Normal', 'Faible'],
    default: 'Normal',
  })
  priority: string;

  @Prop({
    type: String,
    enum: ['quotidien', 'hebdomadaire', 'mensuel', 'aucun'],
    default: 'aucun',
  })
  recurrence: string;

  @Prop([{ type: { title: String, completed: Boolean } }])
  subtasks: { title: string; completed: boolean }[];

  @Prop({ type: Number, default: 0 })
  dueDateOffset: number;

  @Prop({ type: Types.ObjectId, ref: 'Project', required: false })
  projectId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

    @Prop({ type: Number, default: 1 }) // Ajout de duration avec valeur par défaut
  duration: number;
}

export const TaskTemplateSchema = SchemaFactory.createForClass(TaskTemplate);