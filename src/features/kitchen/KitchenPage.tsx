import React, { useMemo, useState } from 'react';
import { Calculator, Plus } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { MealSlot } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { calculateRecipeRequirements } from '../../utils/calculations';
import { formatCurrency, todayISO } from '../../utils/format';

export const KitchenPage: React.FC = () => {
  const { state, selectedBranchId, upsertRecipe, createProductionOrder } = useApp();
  const [selectedRecipeId, setSelectedRecipeId] = useState(state.recipes[0]?.id || '');
  const [targetServings, setTargetServings] = useState(1000);
  const [addModal, setAddModal] = useState(false);

  // New recipe state
  const [rName, setRName] = useState('');
  const [rCode, setRCode] = useState('');
  const [rMeal, setRMeal] = useState<MealSlot>('Lunch');
  const [rItemId, setRItemId] = useState(state.items[0]?.id || '');
  const [rQtyPerServing, setRQtyPerServing] = useState('0.02');

  const activeRecipe = state.recipes.find((r) => r.id === selectedRecipeId) || state.recipes[0];
  const calc = useMemo(
    () => (activeRecipe ? calculateRecipeRequirements(activeRecipe, targetServings) : null),
    [activeRecipe, targetServings]
  );

  const handlePlanProduction = () => {
    if (!activeRecipe) return;
    const branchId = selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId;
    createProductionOrder({
      branchId,
      date: todayISO(),
      mealSlot: activeRecipe.mealSlot,
      recipeId: activeRecipe.id,
      plannedServings: targetServings,
      supervisorName: state.employees.find((e) => e.branchId === branchId)?.name || 'Kitchen Supervisor',
    });
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Kitchen & Recipe Management"
        subtitle="Recipe master, versioning, automatic raw material scaling calculator, and cost per serving"
        actions={
          <Button variant="primary" size="sm" onClick={() => setAddModal(true)}>
            <Plus className="h-4 w-4" />
            New Recipe
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recipe List */}
        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-500 px-1">Recipe Master Library</h2>
          {state.recipes.map((rec) => {
            const c = calculateRecipeRequirements(rec, 100);
            const isSelected = rec.id === activeRecipe?.id;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => setSelectedRecipeId(rec.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{rec.name}</p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">{rec.code} · {rec.version} · {rec.mealSlot}</p>
                  </div>
                  <StatusText status={rec.status} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs border-t border-slate-100 pt-2 text-slate-600">
                  <span>{rec.ingredients.length} ingredients · {rec.prepMinutes}m prep</span>
                  <span className="font-mono font-medium text-navy-900">{formatCurrency(c.costPerServing)} / plate</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Scaling Calculator & Costing */}
        <div className="lg:col-span-2 space-y-4">
          {activeRecipe && calc && (
            <div className="rounded-xl erp-surface overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 px-5 py-4 bg-gradient-to-r from-slate-50 to-white">
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src="/src/assets/images/executive_meal_tray_1798739493404.jpg"
                    alt={activeRecipe.name}
                    referrerPolicy="no-referrer"
                    className="hidden sm:block h-14 w-20 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-navy-900 truncate">{activeRecipe.name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeRecipe.code} · Version {activeRecipe.version} · Auto-scaling raw material requirements
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="accent" size="sm" onClick={handlePlanProduction}>
                    Create Production Batch
                  </Button>
                </div>
              </div>

              {/* Serving Quantity Controls */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 px-5 py-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-40">
                    <Input
                      label="Planned Servings"
                      type="number"
                      min={1}
                      value={targetServings}
                      onChange={(e) => setTargetServings(Math.max(1, Number(e.target.value) || 0))}
                    />
                  </div>
                  <div className="flex items-center gap-1 pb-0.5">
                    {[100, 250, 500, 1000, 2500].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setTargetServings(qty)}
                        className={`rounded px-2.5 py-1.5 text-xs font-mono font-medium border transition-colors ${
                          targetServings === qty
                            ? 'border-navy-900 bg-navy-900 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {qty}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right">
                  <div>
                    <p className="text-[0.6875rem] text-slate-500">Cost / Serving</p>
                    <p className="font-mono text-base font-semibold text-navy-900 tabular-nums">{formatCurrency(calc.costPerServing)}</p>
                  </div>
                  <div>
                    <p className="text-[0.6875rem] text-slate-500">Total Batch Cost</p>
                    <p className="font-mono text-base font-semibold text-teal-700 tabular-nums">{formatCurrency(calc.totalCost)}</p>
                  </div>
                </div>
              </div>

              {/* Scaled Ingredient Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[0.6875rem] font-semibold text-slate-600">
                      <th className="px-5 py-2.5">Ingredient</th>
                      <th className="px-5 py-2.5 text-right">Per Serving</th>
                      <th className="px-5 py-2.5 text-right">Required ({targetServings})</th>
                      <th className="px-5 py-2.5 text-right">Unit Rate</th>
                      <th className="px-5 py-2.5 text-right">Est. Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calc.ingredients.map((ing) => (
                      <tr key={ing.itemId}>
                        <td className="px-5 py-2.5 font-medium text-navy-900">{ing.itemName}</td>
                        <td className="px-5 py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {ing.perServingQty} {ing.unit}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono font-semibold text-teal-700 tabular-nums">
                          {ing.requiredQty} {ing.unit}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums">
                          {formatCurrency(ing.unitCost)}/{ing.unit}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono font-medium tabular-nums">
                          {formatCurrency(ing.totalCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-3.5 text-xs text-slate-600 flex items-start gap-2">
                <Calculator className="h-4 w-4 text-navy-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-navy-900">Preparation SOP: </span>
                  {activeRecipe.instructions}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Recipe Modal */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        title="Add New Recipe Version"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!rName.trim()) return;
                const item = state.items.find((i) => i.id === rItemId);
                upsertRecipe({
                  id: `rec-${Date.now().toString(36)}`,
                  code: rCode || `REC-${Math.floor(100 + Math.random() * 899)}`,
                  name: rName,
                  version: 'v1.0',
                  dietTypeId: state.dietTypes[0]?.id || '',
                  mealSlot: rMeal,
                  baseServings: 100,
                  prepMinutes: 40,
                  ingredients: item
                    ? [{ itemId: item.id, itemName: item.name, quantityPerServing: Number(rQtyPerServing) || 0.02, unit: item.unit, unitCost: item.unitCost }]
                    : [],
                  instructions: 'Follow standard clinical hygiene SOP and verify core temp >= 75°C.',
                  status: 'Active',
                  updatedAt: todayISO(),
                });
                setRName('');
                setAddModal(false);
              }}
            >
              Save Recipe
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Recipe Name" value={rName} onChange={(e) => setRName(e.target.value)} placeholder="e.g. Cardiac Dal Soup" />
          <Input label="Recipe Code" value={rCode} onChange={(e) => setRCode(e.target.value)} placeholder="REC-CAR-04" />
          <Select label="Meal Slot" value={rMeal} onChange={(e) => setRMeal(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
          <Select label="Primary Ingredient" value={rItemId} onChange={(e) => setRItemId(e.target.value)} options={state.items.map((i) => ({ label: `${i.name} (${i.unit})`, value: i.id }))} />
          <Input label="Quantity Per 1 Serving" type="number" step="0.001" value={rQtyPerServing} onChange={(e) => setRQtyPerServing(e.target.value)} hint="e.g., 0.02 kg = 2 kg for 100 servings" />
        </div>
      </Modal>
    </div>
  );
};
