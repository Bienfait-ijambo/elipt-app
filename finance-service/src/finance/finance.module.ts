import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FinanceService } from './finance.service';
import { FinanceController } from './finance.controller';
import { Budget } from '../entities/budget.entity';
import { RedisModule } from '../redis/redis.module';

/**
 * FinanceModule — feature module for BudgetTable CRUD + search.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Budget]), RedisModule],
  controllers: [FinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}