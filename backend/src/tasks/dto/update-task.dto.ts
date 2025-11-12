import { IsString, IsOptional, IsEnum, IsDateString, IsBoolean, IsArray, IsMongoId, ValidateNested, IsInt, IsNumber, IsObject, Min } from 'class-validator';
import { Type } from 'class-transformer';

class SubtaskDto {
  @IsString()
  title: string;

  @IsBoolean()
  completed: boolean;
}

class TimeEntryDto {
  @IsDateString()
  @IsOptional()
  start?: string;

  @IsDateString()
  @IsOptional()
  end?: string;

  @IsBoolean()
  @IsOptional()
  billable?: boolean;

  @IsInt()
  @IsOptional()
  duration?: number;
}

class LocationDto {
  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;
}

export class UpdateTaskDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsMongoId()
  @IsOptional()
  projectId?: string;

  @IsEnum(['pending', 'in-progress', 'completed'])
  @IsOptional()
  status?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SubtaskDto)
  subtasks?: SubtaskDto[];

  @IsMongoId()
  @IsOptional()
  assignedTo?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  duration?: number;

  @IsEnum(['Urgent', 'High', 'Normal', 'Low'])
  @IsOptional()
  priority?: string;

  @IsMongoId()
  @IsOptional()
  templateId?: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => TimeEntryDto)
  timeEntries?: TimeEntryDto[];

  @IsArray()
  @IsOptional()
  @IsMongoId({ each: true })
  dependsOn?: string[];

  @IsString()
  @IsOptional()
  location?: string;
}