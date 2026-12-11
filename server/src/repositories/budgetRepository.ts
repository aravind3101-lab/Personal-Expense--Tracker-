import type { DatabaseSync } from 'node:sqlite';

export interface BudgetRow {
  id: number;
  monthly_budget_paise: number;
  updated_at: string;
}

export class BudgetRepository {
  constructor(private readonly db: DatabaseSync) {}

  getBudget(): BudgetRow {
    const row = this.db
      .prepare(
        `
        SELECT id, monthly_budget_paise, updated_at
        FROM budget_settings
        WHERE id = 1
        `,
      )
      .get() as unknown as BudgetRow | undefined;

    if (!row) {
      this.db
        .prepare(
          'INSERT OR IGNORE INTO budget_settings (id, monthly_budget_paise) VALUES (1, 500000)',
        )
        .run();
      return this.getBudget();
    }

    return row;
  }

  updateBudget(monthlyBudgetPaise: number): BudgetRow {
    this.db
      .prepare(
        `
        INSERT INTO budget_settings (id, monthly_budget_paise, updated_at)
        VALUES (1, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET
          monthly_budget_paise = excluded.monthly_budget_paise,
          updated_at = datetime('now')
        `,
      )
      .run(monthlyBudgetPaise);

    return this.getBudget();
  }
}
