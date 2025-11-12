import { Controller, Post, Body, Get, Param, Put, Delete, UseGuards, NotFoundException } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  create(@Body() createWorkspaceDto: CreateWorkspaceDto) {
    return this.workspacesService.create(createWorkspaceDto);
  }

  @Get()
  findAll() {
    return this.workspacesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.workspacesService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateWorkspaceDto: UpdateWorkspaceDto) {
    return this.workspacesService.update(id, updateWorkspaceDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.workspacesService.remove(id);
  }

  @Post(':id/projects')
  async addProject(@Param('id') id: string, @Body('projectId') projectId: string) {
    const updateDto: UpdateWorkspaceDto = {
      projects: [projectId], // Ajoute le projectId à la liste existante
    };
    try {
      const updatedWorkspace = await this.workspacesService.update(id, updateDto);
      return updatedWorkspace;
    } catch (error) {
      throw new NotFoundException(`Failed to add project to workspace: ${error.message}`);
    }
  }
}