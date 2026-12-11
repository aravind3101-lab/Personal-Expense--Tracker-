import { Router } from 'express';
import { ExpenseController } from '../controllers/expenseController.js';

export function createExpenseRouter(controller: ExpenseController): Router {
  const router = Router();
  router.get('/expenses', controller.list);
  router.post('/expenses', controller.create);
  router.put('/expenses/:id', controller.update);
  router.delete('/expenses/:id', controller.remove);
  router.get('/summary', controller.summary);
  return router;
}
