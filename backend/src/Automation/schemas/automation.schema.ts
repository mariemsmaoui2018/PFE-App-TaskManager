import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Automation extends Document {
  @Prop({ required: true })
  taskId: string; // Référence à la tâche concernée

  @Prop({ required: true })
  action: string; // Ex. : "mark_completed", "assign_default_user"

  @Prop({ default: Date.now })
  executedAt: Date;

  @Prop({ required: true })
  status: string; // Ex. : "pending", "completed", "failed"
}

export const AutomationSchema = SchemaFactory.createForClass(Automation);