import { IsString, IsOptional, IsBoolean, IsArray, IsMongoId, IsEnum, IsNumber, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class SubtaskDto {
  @IsString()
  title: string;

  @IsBoolean()
  completed: boolean;
}

export class CreateTaskTemplateDto {
  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(['Urgent', 'Haut', 'Normal', 'Faible'])
  @IsOptional()
  priority?: string;

  @IsEnum(['quotidien', 'hebdomadaire', 'mensuel', 'aucun'])
  @IsOptional()
  recurrence?: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SubtaskDto)
  subtasks?: SubtaskDto[];

  @IsNumber()
  @IsOptional()
  @Min(0)
  dueDateOffset?: number;

  @IsMongoId()
  @IsOptional()
  projectId?: string;

  @IsMongoId()  // Optionnel
  @IsOptional()
  createdBy?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  duration?: number;
}