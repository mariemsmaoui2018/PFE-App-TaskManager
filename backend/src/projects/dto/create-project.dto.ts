import { IsString, IsNotEmpty, IsOptional, IsArray, IsMongoId } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  title: string;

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
  @IsNotEmpty() // Assurez-vous que workspace est requis
  workspace: string; // ID du workspace parent
}