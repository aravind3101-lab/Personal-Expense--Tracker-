import {
  Bus,
  Film,
  Layers,
  Receipt,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import type { ExpenseCategory } from '../types/expense';

export interface CategoryMeta {
  color: string;
  tint: string;
  border: string;
  label: string;
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  Food: {
    color: '#15803d',
    tint: 'rgba(21, 128, 61, 0.10)',
    border: 'rgba(21, 128, 61, 0.22)',
    label: 'Food & Dining',
  },
  Travel: {
    color: '#0369a1',
    tint: 'rgba(3, 105, 161, 0.10)',
    border: 'rgba(3, 105, 161, 0.22)',
    label: 'Commute & Travel',
  },
  Shopping: {
    color: '#6d28d9',
    tint: 'rgba(109, 40, 217, 0.10)',
    border: 'rgba(109, 40, 217, 0.22)',
    label: 'Shopping',
  },
  Bills: {
    color: '#b45309',
    tint: 'rgba(180, 83, 9, 0.10)',
    border: 'rgba(180, 83, 9, 0.22)',
    label: 'Bills & Utilities',
  },
  Entertainment: {
    color: '#be185d',
    tint: 'rgba(190, 24, 93, 0.10)',
    border: 'rgba(190, 24, 93, 0.22)',
    label: 'Entertainment',
  },
  Others: {
    color: '#52525b',
    tint: 'rgba(82, 82, 91, 0.10)',
    border: 'rgba(82, 82, 91, 0.22)',
    label: 'Others',
  },
};

export function CategoryIcon({
  category,
  size = 15,
}: {
  category: ExpenseCategory;
  size?: number;
}) {
  switch (category) {
    case 'Food':
      return <Utensils size={size} strokeWidth={1.8} />;
    case 'Travel':
      return <Bus size={size} strokeWidth={1.8} />;
    case 'Shopping':
      return <ShoppingBag size={size} strokeWidth={1.8} />;
    case 'Bills':
      return <Receipt size={size} strokeWidth={1.8} />;
    case 'Entertainment':
      return <Film size={size} strokeWidth={1.8} />;
    case 'Others':
    default:
      return <Layers size={size} strokeWidth={1.8} />;
  }
}
