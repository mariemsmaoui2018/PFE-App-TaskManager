import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Project } from './schemas/project.schema';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UsersService } from '../users/users.service';
import { Workspace } from '../workspaces/schemas/workspace.schema'; // Importer Workspace

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name) private projectModel: Model<Project>,
    @InjectModel(Workspace.name) private workspaceModel: Model<Workspace>, // Injecter Workspace
    private usersService: UsersService,
  ) {}

  async create(createProjectDto: CreateProjectDto): Promise<Project> {
    if (createProjectDto.owner) {
      const owner = await this.usersService.findByEmail(createProjectDto.owner);
      if (!owner) {
        throw new NotFoundException('Owner not found');
      }
    }
    if (!createProjectDto.workspace) {
      throw new NotFoundException('Workspace ID is required');
    }

    const createdProject = new this.projectModel(createProjectDto);
    const savedProject = await createdProject.save();

    // Mettre à jour le workspace avec le nouvel ID de projet
    await this.workspaceModel.findByIdAndUpdate(
      createProjectDto.workspace,
      { $push: { projects: savedProject._id } },
      { new: true, runValidators: true }
    ).exec();

    return savedProject.populate('workspace tasks');
  }

  async findAll(): Promise<Project[]> {
    const projects = await this.projectModel.find().populate('workspace tasks').exec();
    console.log('Projects with tasks:', JSON.stringify(projects, null, 2)); // Log détaillé
    return projects;
  }

  async findOne(id: string): Promise<Project> {
    const project = await this.projectModel.findById(id).populate('workspace tasks').exec();
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  async update(id: string, updateProjectDto: UpdateProjectDto): Promise<Project> {
    if (updateProjectDto.owner) {
      const owner = await this.usersService.findByEmail(updateProjectDto.owner);
      if (!owner) {
        throw new NotFoundException('Owner not found');
      }
    }
    const updatedProject = await this.projectModel
      .findByIdAndUpdate(id, updateProjectDto, { new: true })
      .populate('workspace tasks')
      .exec();
    if (!updatedProject) {
      throw new NotFoundException('Project not found');
    }
    return updatedProject;
  }

  async remove(id: string): Promise<void> {
    const project = await this.projectModel.findById(id).populate('workspace').exec();
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.workspace) {
      await this.workspaceModel.findByIdAndUpdate(
        project.workspace._id.toString(),
        { $pull: { projects: project._id } },
        { new: true, runValidators: true }
      ).exec();
    }
    await this.projectModel.findByIdAndDelete(id).exec();
  }
}