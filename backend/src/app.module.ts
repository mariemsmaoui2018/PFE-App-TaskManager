import { Module, Logger } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { TasksModule } from './tasks/tasks.module';
import { MongooseModule } from '@nestjs/mongoose';
import { AutomationModule } from './Automation/automation.module';
import { TaskTemplatesModule } from './TaskTemplate/task-templates.module';
import { GoalsModule } from './goals/goals.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import * as path from 'path';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: path.resolve(__dirname, '..', '.env'), // ✅ chemin explicite vers .env
    }),

    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/task_manager'),

    UsersModule,
    AuthModule,
    ProjectsModule,
    WorkspacesModule,
    TasksModule,
    AutomationModule,
    TaskTemplatesModule,
    GoalsModule,
    DashboardModule,
    HttpModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {
  constructor() {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/task_manager';
    const hfKey = process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN || '❌ non défini';

    Logger.log('✅ AppModule initialisé', 'AppModule');
    Logger.log(`🧩 MONGODB_URI: ${mongoUri}`, 'AppModule');
    Logger.log(`🤖 HUGGINGFACE_API_KEY: ${hfKey ? '✔ chargé' : '❌ manquant'}`, 'AppModule');
  }
}
