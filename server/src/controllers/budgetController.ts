import type { Request, Response } from 'express';
import { BudgetService } from '../services/budgetService.js';

export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  get = (_req: Request, res: Response): void => {
    const budget = this.budgetService.getBudgetStatus();
    res.json({ budget });
  };

  update = (req: Request, res: Response): void => {
    const budget = this.budgetService.updateMonthlyBudget(req.body);
    res.json({ budget });
  };
}
