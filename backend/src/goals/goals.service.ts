import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Goal } from './schemas/goal.schema';
import { TasksService } from '../tasks/tasks.service'; // Importer le service des tâches

@Injectable()
export class GoalsService {
  constructor(
    @InjectModel(Goal.name) private goalModel: Model<Goal>,
    private tasksService: TasksService, // Injecter le service des tâches
  ) {}

  async create(createGoalDto: Partial<Goal>): Promise<Goal> {
    const createdGoal = new this.goalModel(createGoalDto);
    await this.updateProgressAndMetrics(createdGoal); // Calcul initial
    return createdGoal.save();
  }

  async findAll(): Promise<Goal[]> {
    const goals = await this.goalModel.find().populate('linkedTasks').exec();
    for (const goal of goals) {
      await this.updateProgressAndMetrics(goal); // Mettre à jour à chaque lecture
    }
    return goals;
  }

  async findOne(id: string): Promise<Goal> {
    const goal = await this.goalModel.findById(id).populate('linkedTasks').exec();
    if (!goal) throw new NotFoundException('Goal not found');
    await this.updateProgressAndMetrics(goal); // Mettre à jour à chaque lecture
    return goal;
  }

  async update(id: string, updateGoalDto: Partial<Goal>): Promise<Goal> {
    const goal = await this.goalModel.findById(id).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    Object.assign(goal, updateGoalDto);
    await this.updateProgressAndMetrics(goal); // Mettre à jour après modification
    return goal.save();
  }

  async remove(id: string): Promise<void> {
    const result = await this.goalModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException('Goal not found');
  }

  private async updateProgressAndMetrics(goal: Goal): Promise<void> {
    if (goal.linkedTasks.length > 0) {
      const tasks = await this.tasksService.findByIds(goal.linkedTasks); // Récupérer les tâches liées
      const completedTasks = tasks.filter(task => task.status === 'completed').length;
      const totalTasks = tasks.length;
      goal.progress = (completedTasks / totalTasks) * goal.target; // Calcul de progress (0 à target)
      
      // Métriques OKR/KPI
      const completionRate = (completedTasks / totalTasks) * 100 || 0;
      const averageDeadline = tasks.length
        ? tasks.reduce((sum, task) => sum + (new Date(task.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24), 0) / tasks.length
        : 0; // Délai moyen en jours
      // Ajouter ces métriques comme champs virtuels ou dans un objet séparé si nécessaire
      goal.set('metrics', { completionRate, averageDeadline }, { strict: false });
    } else {
      goal.progress = 0;
      goal.set('metrics', { completionRate: 0, averageDeadline: 0 }, { strict: false });
    }
    await goal.save();
  }
}
