import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { Task, TaskSchema } from './schemas/task.schema';
import { ProjectsModule } from '../projects/projects.module';
import { TaskTemplatesModule } from '../TaskTemplate/task-templates.module';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Task.name, schema: TaskSchema }]),
    ProjectsModule,
    TaskTemplatesModule,
    UsersModule,
  ],
  providers: [TasksService],
  controllers: [TasksController],
  exports: [TasksService,MongooseModule],
})
export class TasksModule {}