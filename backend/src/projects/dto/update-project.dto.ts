import { IsString, IsOptional, IsArray, IsMongoId } from 'class-validator';
import { Types } from 'mongoose';

export class UpdateProjectDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  owner?: string;

  @IsArray()
  @IsOptional()
  members?: string[];

  @IsMongoId()
  @IsOptional()
  workspace?: string;

  @IsArray()
  @IsOptional()
  @IsMongoId({ each: true }) // Chaque élément doit être un ObjectId valide
  tasks?: Types.ObjectId[]; // Modifier pour accepter Types.ObjectId[]
}