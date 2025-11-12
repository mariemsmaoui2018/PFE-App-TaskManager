import { Controller, Post, Body, Get, Param, Patch, Delete, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { TaskTemplatesService } from './task-templates.service';
import { CreateTaskTemplateDto } from './dto/create-task-template.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TaskTemplate } from './schemas/task-template.schema';

@Controller('task-templates')
@UseGuards(JwtAuthGuard)
export class TaskTemplatesController {
  constructor(private readonly taskTemplatesService: TaskTemplatesService) {}

  @Post()
  async create(@Body() createTaskTemplateDto: CreateTaskTemplateDto, @Req() req: Request): Promise<TaskTemplate> {
    const userId = (req.user as any)._id; // Ajuste selon la structure de req.user
    return this.taskTemplatesService.create(createTaskTemplateDto, userId);
  }

 @Get()
async findAll(@Req() req: Request): Promise<TaskTemplate[]> {
  const userId = (req.user as any)._id;
  console.log('FindAll: req.user:', req.user, 'userId:', userId);
  return this.taskTemplatesService.findAll(userId);
}

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: Request): Promise<TaskTemplate> {
    const userId = (req.user as any)._id; // Ajuste selon la structure de req.user
    return this.taskTemplatesService.findOne(id, userId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateTaskTemplateDto: CreateTaskTemplateDto,
    @Req() req: Request,
  ): Promise<TaskTemplate> {
    const userId = (req.user as any)._id; // Ajuste selon la structure de req.user
    return this.taskTemplatesService.update(id, updateTaskTemplateDto, userId);
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Req() req: Request): Promise<TaskTemplate> {
    const userId = (req.user as any)._id; // Ajuste selon la structure de req.user
    return this.taskTemplatesService.delete(id, userId);
  }
}