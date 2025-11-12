// src/TaskTemplate/task-templates.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TaskTemplate } from './schemas/task-template.schema';
import { CreateTaskTemplateDto } from './dto/create-task-template.dto';

@Injectable()
export class TaskTemplatesService {
  constructor(
    @InjectModel(TaskTemplate.name) private taskTemplateModel: Model<TaskTemplate>,
  ) {}

  async create(createTaskTemplateDto: CreateTaskTemplateDto, userId: string): Promise<TaskTemplate> {
    const createdTemplate = new this.taskTemplateModel({
      ...createTaskTemplateDto,
      createdBy: userId,
    });
    return createdTemplate.save();
  }

  async findAll(userId: string): Promise<TaskTemplate[]> {
  const templates = await this.taskTemplateModel.find({ createdBy: userId }).exec();
  console.log('Templates found for userId:', userId, 'count:', templates.length);
  return templates;
}

  async findOne(id: string, userId?: string): Promise<TaskTemplate> {
    const query = userId ? { _id: id, createdBy: userId } : { _id: id };
    const template = await this.taskTemplateModel.findOne(query).exec();
    if (!template) {
      throw new NotFoundException(`Modèle de tâche avec ID ${id} non trouvé`);
    }
    return template;
  }

  async update(id: string, updateTaskTemplateDto: CreateTaskTemplateDto, userId: string): Promise<TaskTemplate> {
    const updatedTemplate = await this.taskTemplateModel
      .findOneAndUpdate(
        { _id: id, createdBy: userId },
        { ...updateTaskTemplateDto, createdBy: userId },
        { new: true },
      )
      .exec();
    if (!updatedTemplate) {
      throw new NotFoundException(`Modèle de tâche avec ID ${id} non trouvé`);
    }
    return updatedTemplate;
  }

  async delete(id: string, userId: string): Promise<TaskTemplate> {
    const deletedTemplate = await this.taskTemplateModel.findOneAndDelete({ _id: id, createdBy: userId }).exec();
    if (!deletedTemplate) {
      throw new NotFoundException(`Modèle de tâche avec ID ${id} non trouvé`);
    }
    return deletedTemplate;
  }
}