import { Controller, Get, Post, Put, Delete, Param, Body } from '@nestjs/common';
import { GoalsService } from './goals.service';
import { Goal } from './schemas/goal.schema';

@Controller('goals')
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  @Post()
  create(@Body() createGoalDto: Partial<Goal>): Promise<Goal> {
    return this.goalsService.create(createGoalDto);
  }

  @Get()
  findAll(): Promise<Goal[]> {
    return this.goalsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Goal> {
    return this.goalsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateGoalDto: Partial<Goal>): Promise<Goal> {
    return this.goalsService.update(id, updateGoalDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string): Promise<void> {
    return this.goalsService.remove(id);
  }
}