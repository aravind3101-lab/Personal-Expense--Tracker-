import { Router } from 'express';
import { BudgetController } from '../controllers/budgetController.js';

export function createBudgetRouter(controller: BudgetController): Router {
  const router = Router();
  router.get('/budget', controller.get);
  router.put('/budget', controller.update);
  return router;
}
