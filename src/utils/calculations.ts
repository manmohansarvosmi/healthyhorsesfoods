import { Account, Employee, JournalEntry, Recipe } from '../types';

export interface ScaledIngredient {
  itemId: string;
  itemName: string;
  unit: string;
  perServingQty: number;
  requiredQty: number;
  unitCost: number;
  totalCost: number;
}

/**
 * Scales recipe ingredients linearly from serving count.
 * Example: 0.02 kg/serving -> 100 servings = 2.00 kg dal, 1000 servings = 20.00 kg dal.
 */
export function calculateRecipeRequirements(recipe: Recipe, servings: number): {
  ingredients: ScaledIngredient[];
  totalCost: number;
  costPerServing: number;
} {
  const safeServings = Math.max(0, servings);
  const ingredients = recipe.ingredients.map((ing) => {
    const requiredQty = Number((ing.quantityPerServing * safeServings).toFixed(3));
    const totalCost = Number((requiredQty * ing.unitCost).toFixed(2));
    return {
      itemId: ing.itemId,
      itemName: ing.itemName,
      unit: ing.unit,
      perServingQty: ing.quantityPerServing,
      requiredQty,
      unitCost: ing.unitCost,
      totalCost,
    };
  });
  const totalCost = Number(ingredients.reduce((sum, i) => sum + i.totalCost, 0).toFixed(2));
  const costPerServing = safeServings > 0 ? Number((totalCost / safeServings).toFixed(2)) : 0;
  return { ingredients, totalCost, costPerServing };
}

/**
 * Deterministic monthly payroll calculator.
 */
export function calculatePayrollBreakdown(params: {
  employee: Employee;
  workingDays: number;
  presentDays: number;
  lwpDays: number;
  overtimeHours: number;
  bonus: number;
  incentives: number;
  advanceDeduction: number;
  otherDeductions: number;
}) {
  const {
    employee,
    workingDays,
    presentDays,
    lwpDays,
    overtimeHours,
    bonus,
    incentives,
    advanceDeduction,
    otherDeductions,
  } = params;

  const safeWorkingDays = Math.max(1, workingDays);
  const perDayBasic = employee.basicSalary / safeWorkingDays;
  const hourlyRate = perDayBasic / 8;
  const overtimePay = Math.round(overtimeHours * hourlyRate * 1.5);
  const lwpDeduction = Math.round(perDayBasic * lwpDays);

  const grossSalary = Math.round(
    employee.basicSalary + employee.hra + employee.allowances + overtimePay + bonus + incentives
  );

  // PF: 12% of basic (capped at ₹1,800 statutory ceiling for demo)
  const pfDeduction = employee.pfApplicable ? Math.min(1800, Math.round(employee.basicSalary * 0.12)) : 0;
  // ESI: 0.75% of gross when gross <= ₹21,000
  const esiDeduction = employee.esiApplicable && grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0;

  const totalDeductions = pfDeduction + esiDeduction + lwpDeduction + advanceDeduction + otherDeductions;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  return {
    workingDays: safeWorkingDays,
    presentDays,
    lwpDays,
    overtimeHours,
    basicSalary: employee.basicSalary,
    hra: employee.hra,
    allowances: employee.allowances,
    overtimePay,
    bonus,
    incentives,
    grossSalary,
    pfDeduction,
    esiDeduction,
    lwpDeduction,
    advanceDeduction,
    otherDeductions,
    totalDeductions,
    netSalary,
  };
}

/**
 * Validates double-entry accounting rule: sum(debits) must equal sum(credits) and be > 0.
 */
export function validateJournalBalance(lines: { debit: number; credit: number }[]): {
  balanced: boolean;
  totalDebit: number;
  totalCredit: number;
  difference: number;
} {
  const totalDebit = Number(lines.reduce((s, l) => s + (Number(l.debit) || 0), 0).toFixed(2));
  const totalCredit = Number(lines.reduce((s, l) => s + (Number(l.credit) || 0), 0).toFixed(2));
  const difference = Number(Math.abs(totalDebit - totalCredit).toFixed(2));
  return {
    balanced: totalDebit > 0 && difference < 0.01,
    totalDebit,
    totalCredit,
    difference,
  };
}

/**
 * Compute account balances from opening balances + posted journal entries.
 */
export function computeTrialBalance(accounts: Account[], entries: JournalEntry[]) {
  return accounts.map((acc) => {
    const isDebitNormal = acc.type === 'Asset' || acc.type === 'Expense';
    let debitMov = 0;
    let creditMov = 0;
    entries.forEach((je) => {
      je.lines.forEach((l) => {
        if (l.accountId === acc.id) {
          debitMov += l.debit;
          creditMov += l.credit;
        }
      });
    });
    const openingDebit = isDebitNormal ? Math.max(0, acc.openingBalance) : 0;
    const openingCredit = !isDebitNormal ? Math.max(0, acc.openingBalance) : 0;
    const rawNet = openingDebit + debitMov - (openingCredit + creditMov);
    return {
      account: acc,
      debitMov,
      creditMov,
      closingDebit: rawNet > 0 ? Number(rawNet.toFixed(2)) : 0,
      closingCredit: rawNet < 0 ? Number(Math.abs(rawNet).toFixed(2)) : 0,
      netBalance: isDebitNormal ? Number(rawNet.toFixed(2)) : Number((-rawNet).toFixed(2)),
    };
  });
}
