import type { DatabaseSync } from 'node:sqlite';
import type {
  ExpenseFilters,
  ExpenseRow,
  ValidatedExpenseInput,
} from '../types/expense.js';

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export class ExpenseRepository {
  constructor(private readonly db: DatabaseSync) {}

  findAll(filters: ExpenseFilters = {}): ExpenseRow[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }

    if (filters.search) {
      conditions.push("LOWER(title) LIKE LOWER(?) ESCAPE '\\'");
      params.push(`%${escapeLikePattern(filters.search)}%`);
    }

    if (filters.startDate) {
      conditions.push('expense_date >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('expense_date <= ?');
      params.push(filters.endDate);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderByClause = 'ORDER BY expense_date DESC, id DESC';
    if (filters.sortBy === 'amount_desc') {
      orderByClause = 'ORDER BY amount_paise DESC, expense_date DESC, id DESC';
    } else if (filters.sortBy === 'amount_asc') {
      orderByClause = 'ORDER BY amount_paise ASC, expense_date DESC, id DESC';
    }

    const sql = `
      SELECT id, title, amount_paise, category, expense_date, description, created_at, updated_at
      FROM expenses
      ${whereClause}
      ${orderByClause}
    `;

    return this.db.prepare(sql).all(...params) as unknown as ExpenseRow[];
  }

  findById(id: number): ExpenseRow | undefined {
    const row = this.db
      .prepare(
        `
        SELECT id, title, amount_paise, category, expense_date, description, created_at, updated_at
        FROM expenses
        WHERE id = ?
        `,
      )
      .get(id) as unknown as ExpenseRow | undefined;

    return row;
  }

  create(input: ValidatedExpenseInput): ExpenseRow {
    const result = this.db
      .prepare(
        `
        INSERT INTO expenses (title, amount_paise, category, expense_date, description)
        VALUES (?, ?, ?, ?, ?)
        `,
      )
      .run(
        input.title,
        input.amountPaise,
        input.category,
        input.date,
        input.description,
      );

    const insertedId = Number(result.lastInsertRowid);
    const created = this.findById(insertedId);
    if (!created) {
      throw new Error('Failed to load newly created expense.');
    }
    return created;
  }

  update(id: number, input: ValidatedExpenseInput): ExpenseRow | undefined {
    const result = this.db
      .prepare(
        `
        UPDATE expenses
        SET title = ?,
            amount_paise = ?,
            category = ?,
            expense_date = ?,
            description = ?,
            updated_at = datetime('now')
        WHERE id = ?
        `,
      )
      .run(
        input.title,
        input.amountPaise,
        input.category,
        input.date,
        input.description,
        id,
      );

    if (Number(result.changes) === 0) {
      return undefined;
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db
      .prepare('DELETE FROM expenses WHERE id = ?')
      .run(id);
    return Number(result.changes) > 0;
  }

  getCategoryAggregates(): Array<{
    category: string;
    total_paise: number;
    expense_count: number;
  }> {
    return this.db
      .prepare(
        `
        SELECT category,
               COALESCE(SUM(amount_paise), 0) AS total_paise,
               COUNT(*) AS expense_count
        FROM expenses
        GROUP BY category
        `,
      )
      .all() as unknown as Array<{
      category: string;
      total_paise: number;
      expense_count: number;
    }>;
  }

  getOverallTotals(): { total_paise: number; expense_count: number } {
    const row = this.db
      .prepare(
        `
        SELECT COALESCE(SUM(amount_paise), 0) AS total_paise,
               COUNT(*) AS expense_count
        FROM expenses
        `,
      )
      .get() as unknown as { total_paise: number; expense_count: number };

    return row;
  }
}
