import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Task extends Document {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ type: Types.ObjectId, ref: 'Project', required: true })
  projectId: Types.ObjectId;

  @Prop({ default: 'pending', enum: ['pending', 'in-progress', 'completed'] })
  status: string;

  @Prop()
  dueDate: Date;

  @Prop({ default: false })
  isRecurring: boolean;

  @Prop([
    {
      title: { type: String, required: true },
      completed: { type: Boolean, default: false },
    },
  ])
  subtasks: { title: string; completed: boolean }[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: false }) // Rendre optionnel
  assignedTo: Types.ObjectId | null;

  @Prop({ type: [Types.ObjectId], ref: 'Task', default: [] })
  dependsOn: Types.ObjectId[];

  @Prop({ type: Number, default: 0 })
  timeSpent: number;

  @Prop({ type: Number, default: 1, min: 1 })
  duration: number;

  @Prop({ enum: ['Urgent', 'High', 'Normal', 'Low'], default: 'Normal' })
  priority: string;

  @Prop({ type: Types.ObjectId, ref: 'TaskTemplate', required: false }) // Ajout de templateId
  templateId?: Types.ObjectId;

  @Prop({ type: String, required: false }) // Changé de { lat: Number, lng: Number } à String
  location?: string;

  @Prop([
    {
      start: { type: Date, default: Date.now },
      end: { type: Date },
      billable: { type: Boolean, default: false },
      duration: { type: Number }, // Calculé (end - start) en minutes
    },
  ])
  timeEntries: {
    start: Date;
    end: Date | null;
    billable: boolean;
    duration: number | null;
  }[];

  createdAt: Date;
  updatedAt: Date;

  declare _id: Types.ObjectId;
}

export const TaskSchema = SchemaFactory.createForClass(Task);