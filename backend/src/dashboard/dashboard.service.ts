import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Task } from '../tasks/schemas/task.schema';

@Injectable()
export class DashboardService {
  constructor(@InjectModel(Task.name) private taskModel: Model<Task>) {}

  async getStats() {
    const stats = {
      taskStatus: await this.taskModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]).exec(),
      taskPriority: await this.taskModel.aggregate([
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]).exec(),
      workloadByUser: await this.taskModel.aggregate([
        { $group: { _id: '$assignedTo', totalDuration: { $sum: '$duration' } } }, // Utilise $duration si disponible
        { $match: { _id: { $ne: null } } }, // Exclure les tâches non assignées
      ]).exec(),
    };

    // Transformer les résultats en objets simples
    return {
      taskStatus: this.transformStats(stats.taskStatus),
      taskPriority: this.transformStats(stats.taskPriority),
      workloadByUser: this.transformStats(stats.workloadByUser, 'totalDuration'), // Utilise totalDuration au lieu de count
    };
  }

  private transformStats(data: any[], field = 'count') {
    const result = {};
    data.forEach(item => {
      result[item._id?.toString() || 'unassigned'] = item[field] || 0; // Convertit _id en string et gère les valeurs nulles
    });
    return result;
  }
}