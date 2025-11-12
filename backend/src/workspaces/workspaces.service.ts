import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Workspace } from './schemas/workspace.schema';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class WorkspacesService {
  constructor(
    @InjectModel(Workspace.name) private workspaceModel: Model<Workspace>,
    private projectsService: ProjectsService,
  ) {}

  async create(createWorkspaceDto: CreateWorkspaceDto): Promise<Workspace> {
    const createdWorkspace = new this.workspaceModel(createWorkspaceDto);
    return createdWorkspace.save();
  }

  async findAll(): Promise<Workspace[]> {
    return this.workspaceModel.find().populate('projects').exec();
  }

  async findOne(id: string): Promise<Workspace> {
    const workspace = await this.workspaceModel.findById(id).populate('projects').exec();
    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }
    return workspace;
  }

  async update(id: string, updateWorkspaceDto: UpdateWorkspaceDto): Promise<Workspace> {
    const existingWorkspace = await this.workspaceModel.findById(id).exec();
    if (!existingWorkspace) {
      throw new NotFoundException('Workspace not found');
    }

    if (updateWorkspaceDto.projects) {
      for (const projectId of updateWorkspaceDto.projects) {
        const project = await this.projectsService.findOne(projectId);
        if (!project) {
          throw new NotFoundException(`Project with ID ${projectId} not found`);
        }
        // Mettre à jour le champ workspace du projet avec l'ID du workspace
        await this.projectsService.update(projectId, { workspace: id });
      }
      // Convertit tous les ObjectId en chaînes et fusionne sans duplication
      const currentProjects = existingWorkspace.projects || [];
      const currentProjectStrings = currentProjects.map(id => id.toString()); // Convertit ObjectId en chaînes
      const newProjects = [...new Set([...currentProjectStrings, ...updateWorkspaceDto.projects])];
      updateWorkspaceDto.projects = newProjects;
    }

    const updatedWorkspace = await this.workspaceModel
      .findByIdAndUpdate(id, updateWorkspaceDto, { new: true })
      .populate('projects')
      .exec();
    if (!updatedWorkspace) {
      throw new NotFoundException('Workspace not found');
    }
    return updatedWorkspace;
  }

  async remove(id: string): Promise<void> {
    const result = await this.workspaceModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Workspace not found');
    }
  }
}