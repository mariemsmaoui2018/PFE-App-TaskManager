import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Query, NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task } from './schemas/task.schema';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Body() createTaskDto: CreateTaskDto): Promise<Task> {
    return this.tasksService.create(createTaskDto);
  }

  @Get()
  findAll(): Promise<Task[]> {
    return this.tasksService.findAll();
  }

  @Get('gantt')
  getGanttTasks(): Promise<any[]> {
    console.log('Route /tasks/gantt called');
    return this.tasksService.getGanttTasks();
  }

  @Get('workload')
  async getWorkload(@Query('period') period: string = 'week'): Promise<{ data: any[]; period: string }> {
    return this.tasksService.getWorkload(period);
  }

  @Get('map')
  async getMapTasks(): Promise<Task[]> {
    return this.tasksService.findMapTasks();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Task> {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundException('Invalid task ID');
    }
    return this.tasksService.findOne(id);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto): Promise<Task> {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundException('Invalid task ID');
    }
    return this.tasksService.update(id, updateTaskDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundException('Invalid task ID');
    }
    return this.tasksService.remove(id);
  }

  @Post(':id/time/start')
  async startTimeTracking(@Param('id') id: string): Promise<Task> {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundException('Invalid task ID');
    }
    return this.tasksService.startTimeTracking(id);
  }

  @Post(':id/time/stop')
  async stopTimeTracking(@Param('id') id: string): Promise<Task> {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundException('Invalid task ID');
    }
    return this.tasksService.stopTimeTracking(id);
  }

  // Endpoint AI Suggestion (Hugging Face)
  @Post('ai-suggest')
  async suggestTask(@Body() body: { prompt: string }): Promise<Partial<CreateTaskDto>> {
    return this.tasksService.suggestTask(body.prompt);
  }
}