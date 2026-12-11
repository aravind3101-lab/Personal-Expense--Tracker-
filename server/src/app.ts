import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { BudgetController } from './controllers/budgetController.js';
import { ExpenseController } from './controllers/expenseController.js';
import { BudgetRepository } from './repositories/budgetRepository.js';
import { ExpenseRepository } from './repositories/expenseRepository.js';
import { createBudgetRouter } from './routes/budgetRoutes.js';
import { createExpenseRouter } from './routes/expenseRoutes.js';
import { BudgetService } from './services/budgetService.js';
import { ExpenseService } from './services/expenseService.js';
import { AppError } from './utils/errors.js';

export function createApp(db: DatabaseSync) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const expenseRepo = new ExpenseRepository(db);
  const budgetRepo = new BudgetRepository(db);
  const budgetService = new BudgetService(budgetRepo, expenseRepo);
  const expenseService = new ExpenseService(expenseRepo, budgetService);

  const expenseController = new ExpenseController(expenseService);
  const budgetController = new BudgetController(budgetService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'connected' });
  });

  app.use('/api', createExpenseRouter(expenseController));
  app.use('/api', createBudgetRouter(budgetController));

  // Malformed JSON payload handler
  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
          error: 'Malformed JSON in request body.',
          code: 'INVALID_JSON',
        });
        return;
      }
      next(err);
    },
  );

  // Centralized error handler
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (err instanceof AppError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        });
        return;
      }

      console.error('Unhandled server error:', err);
      res.status(500).json({
        error: 'An unexpected server error occurred.',
        code: 'INTERNAL_ERROR',
      });
    },
  );

  return { app, expenseService, budgetService };
}
