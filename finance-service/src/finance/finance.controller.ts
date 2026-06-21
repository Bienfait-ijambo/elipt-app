import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';

import { FinanceService } from './finance.service';
import {
  CreateBudgetDto,
  UpdateBudgetDto,
  SearchBudgetDto,
} from '../dto/budget.dto';
import { BudgetType } from '../entities/budget-type.enum';

/**
 * FinanceController — REST surface for BudgetTable.
 * All routes are protected by the global JwtAuthGuard (delegates to AuthService
 * via gRPC). The authenticated user is available on req.user.
 */
@ApiTags('finance')
@ApiBearerAuth()
@Controller('budgets')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new budget entry' })
  @ApiResponse({ status: 201, description: 'Budget entry created.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async create(
    @Req() req: any,
    @Body() dto: CreateBudgetDto,
  ) {
    return this.financeService.create(req.user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Search/list budget entries (with filters)' })
  @ApiQuery({ name: 'name', required: false, description: 'Partial name match' })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: BudgetType,
    description: 'Expense | Earning | Loan',
  })
  @ApiQuery({ name: 'fromDate', required: false, description: 'ISO date (inclusive)' })
  @ApiQuery({ name: 'toDate', required: false, description: 'ISO date (inclusive)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Default 1' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Default 20' })
  @ApiResponse({ status: 200, description: 'Paginated list of budget entries.' })
  async search(@Req() req: any, @Query() query: SearchBudgetDto) {
    return this.financeService.search(req.user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single budget entry by id' })
  @ApiResponse({ status: 200, description: 'Budget entry.' })
  @ApiResponse({ status: 404, description: 'Not found.' })
  async getOne(
    @Req() req: any,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.financeService.getOne(req.user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a budget entry' })
  @ApiResponse({ status: 200, description: 'Updated budget entry.' })
  @ApiResponse({ status: 404, description: 'Not found.' })
  async update(
    @Req() req: any,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBudgetDto,
  ) {
    return this.financeService.update(req.user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a budget entry' })
  @ApiResponse({ status: 200, description: 'Deleted.' })
  @ApiResponse({ status: 404, description: 'Not found.' })
  async remove(
    @Req() req: any,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    await this.financeService.remove(req.user.id, id);
    return { deleted: true, id };
  }
}