import type { Request, Response } from 'express';
import { ExpenseService } from '../services/expenseService.js';

export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  list = (req: Request, res: Response): void => {
    const expenses = this.expenseService.listExpenses(
      req.query as Record<string, unknown>,
    );
    res.json({ expenses });
  };

  create = (req: Request, res: Response): void => {
    const expense = this.expenseService.createExpense(req.body);
    res.status(201).json({ expense });
  };

  update = (req: Request, res: Response): void => {
    const expense = this.expenseService.updateExpense(req.params.id, req.body);
    res.json({ expense });
  };

  remove = (req: Request, res: Response): void => {
    this.expenseService.deleteExpense(req.params.id);
    res.json({ deleted: true });
  };

  summary = (_req: Request, res: Response): void => {
    const summary = this.expenseService.getSummary();
    res.json(summary);
  };
}
