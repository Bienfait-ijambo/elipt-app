import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Budget } from '../entities/budget.entity';
import { BudgetType } from '../entities/budget-type.enum';
import {
  CreateBudgetDto,
  UpdateBudgetDto,
  SearchBudgetDto,
} from '../dto/budget.dto';
import { RedisService } from '../redis/redis.service';

/**
 * FinanceService — business logic for BudgetTable CRUD + search.
 *
 * SRP: this class only orchestrates persistence and search; auth is handled
 * by the guard, gRPC by AuthGrpcClient, pub/sub by RedisService.
 *
 * All data is scoped to the authenticated userId (per-user isolation).
 */
@Injectable()
export class FinanceService {
  constructor(
    @InjectRepository(Budget)
    private readonly budgets: Repository<Budget>,
    private readonly redis: RedisService,
  ) {}

  /** Create a new budget entry for the given user. */
  async create(userId: string, dto: CreateBudgetDto): Promise<Budget> {
    const budget = this.budgets.create({
      userId,
      name: dto.name,
      amount: dto.amount,
      date: new Date(dto.date),
      type: dto.type,
    });
    const saved = await this.budgets.save(budget);

    await this.redis.publish(
      'finance:events',
      JSON.stringify({
        event: 'budget.created',
        userId,
        budgetId: saved.id,
        type: saved.type,
        amount: saved.amount,
      }),
    );

    return saved;
  }

  /** Update an existing budget entry (owned by the user). */
  async update(
    userId: string,
    id: string,
    dto: UpdateBudgetDto,
  ): Promise<Budget> {
    const budget = await this.findOneOwnedBy(userId, id);

    if (dto.name !== undefined) budget.name = dto.name;
    if (dto.amount !== undefined) budget.amount = dto.amount;
    if (dto.date !== undefined) budget.date = new Date(dto.date);
    if (dto.type !== undefined) budget.type = dto.type;

    const updated = await this.budgets.save(budget);

    await this.redis.publish(
      'finance:events',
      JSON.stringify({
        event: 'budget.updated',
        userId,
        budgetId: updated.id,
        type: updated.type,
        amount: updated.amount,
      }),
    );

    return updated;
  }

  /** Get a single budget entry by id (owned by the user). */
  async getOne(userId: string, id: string): Promise<Budget> {
    return this.findOneOwnedBy(userId, id);
  }

  /**
   * Search/list budget entries with optional filters:
   *  - name (ilike partial match)
   *  - type (exact enum match)
   *  - date range (fromDate / toDate)
   *  - pagination (page, limit)
   * Returns { items, total, page, limit }.
   */
  async search(
    userId: string,
    query: SearchBudgetDto,
  ): Promise<{ items: Budget[]; total: number; page: number; limit: number }> {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const qb = this.budgets
      .createQueryBuilder('b')
      .where('b.user_id = :userId', { userId });

    if (query.name) {
      qb.andWhere('LOWER(b.name) LIKE :name', {
        name: `%${query.name.toLowerCase()}%`,
      });
    }

    if (query.type) {
      qb.andWhere('b.type = :type', { type: query.type });
    }

    if (query.fromDate) {
      qb.andWhere('b.date >= :fromDate', { fromDate: query.fromDate });
    }

    if (query.toDate) {
      qb.andWhere('b.date <= :toDate', { toDate: query.toDate });
    }

    qb.orderBy('b.date', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  /** Delete a budget entry (owned by the user). */
  async remove(userId: string, id: string): Promise<void> {
    const budget = await this.findOneOwnedBy(userId, id);
    await this.budgets.remove(budget);

    await this.redis.publish(
      'finance:events',
      JSON.stringify({
        event: 'budget.deleted',
        userId,
        budgetId: id,
      }),
    );
  }

  /** Helper: fetch a budget owned by the user or throw 404. */
  private async findOneOwnedBy(userId: string, id: string): Promise<Budget> {
    const budget = await this.budgets.findOne({
      where: { id, userId },
    });
    if (!budget) {
      throw new NotFoundException(`Budget entry ${id} not found`);
    }
    return budget;
  }
}