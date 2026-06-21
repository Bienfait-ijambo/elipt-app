import {
  IsString,
  IsNumber,
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

import { BudgetType } from '../entities/budget-type.enum';

/**
 * DTO for creating a budget entry.
 */
export class CreateBudgetDto {
  @IsString()
  name: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  amount: number;

  @IsDateString()
  date: string;

  @IsEnum(BudgetType)
  type: BudgetType;
}

/**
 * DTO for updating a budget entry. All fields optional.
 */
export class UpdateBudgetDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  amount?: number;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsEnum(BudgetType)
  type?: BudgetType;
}

/**
 * DTO for the search/get endpoint query parameters.
 */
export class SearchBudgetDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(BudgetType)
  type?: BudgetType;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  limit?: number = 20;
}

/**
 * Interface for the validated JWT payload returned by AuthService gRPC.
 * Mirrors proto/auth.proto ValidateTokenResponse.
 */
export interface AuthTokenPayload {
  valid: boolean;
  userId: string;
  email: string;
  message?: string;
}