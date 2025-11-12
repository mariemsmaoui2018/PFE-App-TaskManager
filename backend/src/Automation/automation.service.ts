import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Task } from '../tasks/schemas/task.schema';
import { TasksService } from '../tasks/tasks.service';
import { UsersService } from '../users/users.service';
import { Automation } from './schemas/automation.schema';
import * as cron from 'node-cron';

@Injectable()
export class AutomationService {
  constructor(
    @InjectModel(Task.name) private taskModel: Model<Task>,
    @InjectModel(Automation.name) private automationModel: Model<Automation>,
    private tasksService: TasksService,
    private usersService: UsersService,
  ) {
    // Tâche cron : toutes les heures
    cron.schedule('0 * * * *', () => {
      this.checkOverdueTasks();
    });
    // Tâche cron : minuit chaque jour
    cron.schedule('0 0 * * *', () => {
      this.assignUnassignedTasks();
    });
  }

  async checkOverdueTasks() {
    const now = new Date();
    const overdueTasks = await this.taskModel
      .find({
        dueDate: { $lt: now },
        status: { $ne: 'completed' },
      })
      .exec();

    for (const task of overdueTasks) {
      try {
        task.status = 'completed';
        await task.save();
        await this.automationModel.create({
          taskId: task._id.toString(),
          action: 'mark_completed',
          status: 'completed',
        });
        console.log(`Task ${task._id} marked as completed due to overdue date.`);
      } catch (error) {
        await this.automationModel.create({
          taskId: task._id.toString(),
          action: 'mark_completed',
          status: 'failed',
        });
        console.error(`Failed to mark task ${task._id} as completed: ${error}`);
      }
    }
  }

  async assignUnassignedTasks() {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const unassignedTasks = await this.taskModel
      .find({
        assignedTo: { $exists: false },
        createdAt: { $lt: twentyFourHoursAgo },
      })
      .exec();

    if (unassignedTasks.length === 0) {
      console.log('No unassigned tasks older than 24 hours found. Current threshold:', twentyFourHoursAgo);
      return;
    }

    const defaultUser = await this.usersService.findAll();
    if (!defaultUser || defaultUser.length === 0) {
      console.log('No default user found to assign tasks.');
      return;
    }

    if (!defaultUser[0] || !defaultUser[0]._id) {
      throw new NotFoundException('Invalid default user data');
    }
    const defaultUserId = new Types.ObjectId(defaultUser[0]._id.toString());

    for (const task of unassignedTasks) {
      try {
        task.assignedTo = defaultUserId;
        await task.save();
        await this.automationModel.create({
          taskId: task._id.toString(),
          action: 'assign_default_user',
          status: 'completed',
        });
        console.log(`Task ${task._id} assigned to default user ${defaultUserId}.`);
      } catch (error) {
        await this.automationModel.create({
          taskId: task._id.toString(),
          action: 'assign_default_user',
          status: 'failed',
        });
        console.error(`Failed to assign task ${task._id}: ${error}`);
      }
    }
  }
}