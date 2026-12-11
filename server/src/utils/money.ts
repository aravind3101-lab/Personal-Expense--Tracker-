const MAX_AMOUNT_PAISE = 1_000_000_000; // ₹1,00,00,000 (1 crore)

function parseNumericToPaise(
  raw: unknown,
  options: { allowZero: boolean; fieldLabel: string },
): { ok: true; paise: number } | { ok: false; error: string } {
  const { allowZero, fieldLabel } = options;

  if (raw === null || raw === undefined || raw === '') {
    return { ok: false, error: `${fieldLabel} is required.` };
  }

  let normalizedStr: string;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      return { ok: false, error: `${fieldLabel} must be a valid number.` };
    }
    normalizedStr = raw.toString();
  } else if (typeof raw === 'string') {
    normalizedStr = raw.trim();
    if (!normalizedStr) {
      return { ok: false, error: `${fieldLabel} is required.` };
    }
  } else {
    return { ok: false, error: `${fieldLabel} must be a valid number.` };
  }

  if (normalizedStr.startsWith('-')) {
    return {
      ok: false,
      error: allowZero
        ? `${fieldLabel} cannot be negative.`
        : `${fieldLabel} must be greater than zero.`,
    };
  }

  // Reject non-decimal formats (e.g., scientific notation, letters, >2 decimal places)
  if (!/^\d+(\.\d{1,2})?$/.test(normalizedStr)) {
    if (/^\d+\.\d{3,}$/.test(normalizedStr)) {
      return {
        ok: false,
        error: `${fieldLabel} can have at most 2 decimal places.`,
      };
    }
    return { ok: false, error: `Enter a valid ${fieldLabel.toLowerCase()}.` };
  }

  const [wholePart, fracPart = ''] = normalizedStr.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const paise = Number(wholePart) * 100 + Number(paddedFrac);

  if (!Number.isSafeInteger(paise)) {
    return { ok: false, error: `${fieldLabel} is too large.` };
  }

  if (!allowZero && paise <= 0) {
    return { ok: false, error: `${fieldLabel} must be greater than zero.` };
  }

  if (allowZero && paise < 0) {
    return { ok: false, error: `${fieldLabel} cannot be negative.` };
  }

  if (paise > MAX_AMOUNT_PAISE) {
    return {
      ok: false,
      error: `${fieldLabel} cannot exceed ₹1,00,00,000.`,
    };
  }

  return { ok: true, paise };
}

export function parseExpenseAmountToPaise(raw: unknown) {
  return parseNumericToPaise(raw, {
    allowZero: false,
    fieldLabel: 'Amount',
  });
}

export function parseBudgetAmountToPaise(raw: unknown) {
  return parseNumericToPaise(raw, {
    allowZero: true,
    fieldLabel: 'Monthly budget',
  });
}

export function paiseToRupees(paise: number): number {
  return Number((paise / 100).toFixed(2));
}
