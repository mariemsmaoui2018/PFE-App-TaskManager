// src/automation/automation.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AutomationService } from './automation.service';
import { Automation, AutomationSchema } from './schemas/automation.schema';
import { TasksModule } from '../tasks/tasks.module'; // Importer TasksModule
import { UsersModule } from '../users/users.module'; // Importer UsersModule

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Automation.name, schema: AutomationSchema }]),
    TasksModule, // Ajouter TasksModule
    UsersModule, // Ajouter UsersModule
  ],
  providers: [AutomationService],
  exports: [AutomationService], // Exporter pour l'utiliser ailleurs si besoin
})
export class AutomationModule {}