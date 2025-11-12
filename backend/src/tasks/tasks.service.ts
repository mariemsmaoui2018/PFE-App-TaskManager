import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Task } from './schemas/task.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ProjectsService } from '../projects/projects.service';
import { TaskTemplatesService } from '../TaskTemplate/task-templates.service';
import Groq from 'groq-sdk'; // Fix : Import Groq SDK

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private taskModel: Model<Task>,
    private projectsService: ProjectsService,
    private taskTemplatesService: TaskTemplatesService,
  ) {}

  async create(createTaskDto: CreateTaskDto): Promise<Task> {
    const project = await this.projectsService.findOne(createTaskDto.projectId);
    if (!project) throw new NotFoundException('Project not found');

    if (createTaskDto.dependsOn) {
      const dependentTasks = await this.taskModel.find({ _id: { $in: createTaskDto.dependsOn } }).exec();
      if (dependentTasks.length !== createTaskDto.dependsOn.length) throw new NotFoundException('Some dependent tasks not found');
    }

    let taskData: CreateTaskDto = { ...createTaskDto };
    if (createTaskDto.templateId) {
      const template = await this.taskTemplatesService.findOne(createTaskDto.templateId);
      taskData = {
        ...taskData,
        title: createTaskDto.title || template.title,
        description: createTaskDto.description || template.description || '',
        priority: createTaskDto.priority || template.priority || 'Normal',
        isRecurring: createTaskDto.isRecurring !== undefined ? createTaskDto.isRecurring : template.recurrence !== 'aucun',
        dueDate: createTaskDto.dueDate || (template.dueDateOffset ? new Date(Date.now() + template.dueDateOffset * 24 * 60 * 60 * 1000).toISOString() : undefined),
        projectId: createTaskDto.projectId,
        subtasks: createTaskDto.subtasks || template.subtasks || [],
        timeEntries: createTaskDto.timeEntries || [],
        duration: createTaskDto.duration || template.duration || 1,
      };
    }

    const createdTask = new this.taskModel(taskData);
    const savedTask = await createdTask.save();

    await this.projectsService.update(createTaskDto.projectId, {
      tasks: [...project.tasks, savedTask._id],
    });

    return savedTask.populate('projectId');
  }

  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const existingTask = await this.taskModel.findById(id).exec();
    if (!existingTask) throw new NotFoundException('Task not found');

    const oldProjectId = existingTask.projectId.toString();
    const oldStatus = existingTask.status;

    if (updateTaskDto.dependsOn) {
      const dependentTasks = await this.taskModel.find({ _id: { $in: updateTaskDto.dependsOn } }).exec();
      if (dependentTasks.length !== updateTaskDto.dependsOn.length) throw new NotFoundException('Some dependent tasks not found');

      const checkLoop = async (taskId: string, deps: string[]) => {
        if (deps.includes(taskId)) throw new NotFoundException('Dependency loop detected');
        for (const depId of deps) {
          const depTask = await this.taskModel.findById(depId).exec();
          if (depTask?.dependsOn) await checkLoop(taskId, depTask.dependsOn.map(String));
        }
      };
      await checkLoop(id, updateTaskDto.dependsOn);
    }

    let taskData: UpdateTaskDto = { ...updateTaskDto };
    if (updateTaskDto.templateId) {
      const template = await this.taskTemplatesService.findOne(updateTaskDto.templateId);
      taskData = {
        ...taskData,
        title: updateTaskDto.title || template.title,
        description: updateTaskDto.description || template.description || '',
        priority: updateTaskDto.priority || template.priority || 'Normal',
        isRecurring: updateTaskDto.isRecurring !== undefined ? updateTaskDto.isRecurring : template.recurrence !== 'aucun',
        dueDate: updateTaskDto.dueDate || (template.dueDateOffset ? new Date(Date.now() + template.dueDateOffset * 24 * 60 * 60 * 1000).toISOString() : undefined),
        projectId: updateTaskDto.projectId || (template.projectId ? template.projectId.toString() : undefined),
        subtasks: updateTaskDto.subtasks || template.subtasks || existingTask.subtasks,
        duration: updateTaskDto.duration || template.duration || existingTask.duration || 1,
      };
    }

    if (taskData.title) existingTask.title = taskData.title;
    if (taskData.description !== undefined) existingTask.description = taskData.description;
    if (taskData.dueDate) {
      const dueDate = new Date(taskData.dueDate);
      if (isNaN(dueDate.getTime())) throw new NotFoundException('Invalid dueDate format');
      existingTask.dueDate = dueDate;
    }
    if (taskData.assignedTo !== undefined) existingTask.assignedTo = taskData.assignedTo ? new Types.ObjectId(taskData.assignedTo) : null;
    if (taskData.subtasks) {
      if (!Array.isArray(taskData.subtasks)) throw new NotFoundException('Invalid subtasks format');
      existingTask.subtasks = taskData.subtasks.map(subtask => ({
        title: subtask.title || '',
        completed: subtask.completed !== undefined ? subtask.completed : false,
      }));
    }
    if (taskData.isRecurring !== undefined) existingTask.isRecurring = taskData.isRecurring;
    if (taskData.status) existingTask.status = taskData.status;
    if (taskData.duration !== undefined) {
      if (taskData.duration < 0) throw new NotFoundException('Duration cannot be negative');
      existingTask.duration = taskData.duration;
    }
    if (taskData.priority) existingTask.priority = taskData.priority;
    if (taskData.templateId) existingTask.templateId = new Types.ObjectId(taskData.templateId);
    if (taskData.dependsOn) existingTask.dependsOn = taskData.dependsOn.map(id => new Types.ObjectId(id));
    if (taskData.location) existingTask.location = taskData.location;

    if (taskData.status) {
      if (oldStatus === 'pending' && taskData.status === 'in-progress') {
        await this.startTimeTracking(id);
      } else if (oldStatus === 'in-progress' && taskData.status === 'completed') {
        await this.stopTimeTracking(id);
      }
    }

    if (updateTaskDto.timeEntries) {
      existingTask.timeEntries = updateTaskDto.timeEntries.map(entry => ({
        start: entry.start ? new Date(entry.start) : new Date(),
        end: entry.end ? new Date(entry.end) : null,
        billable: entry.billable || false,
        duration: entry.duration || null,
      }));
    }

    if (taskData.projectId && taskData.projectId !== oldProjectId) {
      const newProject = await this.projectsService.findOne(taskData.projectId);
      if (!newProject) throw new NotFoundException('New project not found');
      const oldProject = await this.projectsService.findOne(oldProjectId);
      if (oldProject) {
        await this.projectsService.update(oldProjectId, {
          tasks: oldProject.tasks.filter((taskId: Types.ObjectId) => !taskId.equals(existingTask._id)),
        });
      }
      await this.projectsService.update(taskData.projectId, {
        tasks: [...newProject.tasks, existingTask._id],
      });
      existingTask.projectId = new Types.ObjectId(taskData.projectId);
    }

    const updatedTask = await existingTask.save();
    return updatedTask.populate('projectId');
  }

  async findAll(): Promise<Task[]> {
    return this.taskModel.find().populate('projectId').exec();
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.taskModel.findById(id).populate('projectId').exec();
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async remove(id: string): Promise<void> {
    const task = await this.taskModel.findById(id).exec();
    if (!task) throw new NotFoundException('Task not found');
    if (task.projectId) {
      const project = await this.projectsService.findOne(task.projectId.toString());
      if (project) {
        await this.projectsService.update(task.projectId.toString(), {
          tasks: project.tasks.filter((taskId: Types.ObjectId) => !taskId.equals(task._id)),
        });
      }
    }
    await this.taskModel.findByIdAndDelete(id).exec();
  }

  async getWorkload(period: string = 'week'): Promise<{ data: any[]; period: string }> {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    switch (period.toLowerCase()) {
      case 'day':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case 'week':
      default:
        const dayOfWeek = now.getDay();
        const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        startDate = new Date(now.setDate(now.getDate() - diff));
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
    }

    const tasks = await this.taskModel
      .find({
        dueDate: { $gte: startDate, $lte: endDate },
        assignedTo: { $ne: null },
      })
      .populate('assignedTo', 'name')
      .exec();

    const workload = tasks.reduce((acc, task) => {
      const userId = task.assignedTo?._id?.toString();
      if (userId) {
        if (!acc[userId]) {
          acc[userId] = {
            userId,
            userName: (task.assignedTo as any).name || 'Unknown',
            totalDuration: 0,
            taskCount: 0,
          };
        }
        acc[userId].totalDuration += task.duration || 1;
        acc[userId].taskCount += 1;
      }
      return acc;
    }, {} as Record<string, { userId: string; userName: string; totalDuration: number; taskCount: number }>);

    return { data: Object.values(workload), period };
  }

  async findMapTasks(): Promise<Task[]> {
    return this.taskModel
      .find({ location: { $exists: true, $ne: null } })
      .populate('assignedTo', 'name')
      .populate('projectId')
      .exec();
  }

  async findByIds(ids: Types.ObjectId[]): Promise<any[]> {
    return this.taskModel.find({ _id: { $in: ids } }).exec();
  }

  async getGanttTasks(): Promise<any[]> {
    const tasks: Task[] = await this.taskModel.find().exec();

    return tasks
      .map((task: Task) => {
        const start = task.dueDate || task.createdAt || new Date();
        if (!(start instanceof Date) || isNaN(start.getTime())) return null;

        const durationInDays = task.duration || 1;
        const durationInMs = durationInDays * 24 * 60 * 60 * 1000;
        const totalTimeSpentMs = task.timeEntries.reduce(
          (sum, entry) => sum + (entry.duration || 0) * 60000,
          0,
        );

        const endMs = Math.max(durationInMs, totalTimeSpentMs);
        const end = new Date(start.getTime() + endMs);

        const progressClass = totalTimeSpentMs > durationInMs ? 'task-overdue' : 'task-normal';

        return {
          id: task._id.toString(),
          start: start.toISOString().split('T')[0],
          end: end.toISOString().split('T')[0],
          name: task.title,
          dependencies: (task.dependsOn || []).map(dep => dep.toString()),
          duration: task.duration || 1,
          timeSpent: totalTimeSpentMs,
          status: task.status,
          priority: task.priority,
          custom_class: `${this.getTaskClass(task.status)} ${progressClass}`,
        };
      })
      .filter(task => task !== null);
  }

  async startTimeTracking(id: string): Promise<Task> {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    task.timeEntries.push({ start: new Date(), end: null, billable: false, duration: null });
    return await task.save();
  }

  async stopTimeTracking(id: string): Promise<Task> {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    const entry = task.timeEntries[task.timeEntries.length - 1];
    if (entry && !entry.end) {
      entry.end = new Date();
      entry.duration = Math.round((entry.end.getTime() - entry.start.getTime()) / 60000);
      task.timeSpent += entry.duration;
      await task.save();
    }
    return task;
  }

  private getTaskClass(status: string): string {
    switch (status) {
      case 'in-progress':
        return 'task-in-progress';
      case 'completed':
        return 'task-completed';
      case 'pending':
      default:
        return 'task-pending';
    }
  }

  async suggestTask(prompt: string): Promise<Partial<CreateTaskDto>> {
    if (!prompt || prompt.trim().length === 0) {
      throw new NotFoundException('Prompt cannot be empty');
    }

    try {
      console.log('Appel Groq pour prompt:', prompt); // Log debug
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

      const completion = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant', // Gratuit, rapide (Groq tier free)
        messages: [
          {
            role: 'system',
            content: 'Tu es un assistant pour générer des tâches. Réponds UNIQUEMENT en JSON valide : { "title": "...", "description": "...", "priority": "Urgent|High|Normal|Low", "subtasks": [{"title": "...", "completed": false}], "duration": number }',
          },
          { role: 'user', content: prompt },
        ],
      });

      const text = completion.choices[0].message.content || '';
      console.log('Réponse Groq brute:', text); // Log pour debug

      // Parse JSON robuste (nettoie code blocks)
      const cleanText = text.replace(/```json|```/g, '').trim();
      const suggestion = JSON.parse(cleanText);

      return {
        title: suggestion.title || 'Tâche générée par IA',
        description: suggestion.description || '',
        priority: suggestion.priority || 'Normal',
        duration: suggestion.duration || 1,
        subtasks: suggestion.subtasks || [{ title: "Subtask 1", completed: false }],
      };
    } catch (error) {
      console.error('Erreur Groq AI:', error.message); // Log détaillé
      // Fallback mock (varié)
      return {
        title: `Mock Tâche pour: ${prompt.substring(0, 20)}`,
        description: "Description simulée (AI indisponible).",
        priority: "Normal",
        duration: 1,
        subtasks: [
          { title: "Subtask 1 (mock)", completed: false },
          { title: "Subtask 2 (basé sur prompt)", completed: false }
        ],
      };
    }
  }
}