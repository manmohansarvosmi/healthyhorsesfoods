import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  GanttChart,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Employee, Shift } from '../../types';
import { Dropdown } from '../../components/ui/Dropdown';
import { getInitials, todayISO } from '../../utils/format';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const DAY_SHORT: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

const START_HOUR = 5;
const END_HOUR = 23;
const TOTAL_HOURS = END_HOUR - START_HOUR; // 18 hours: 05:00 to 23:00
const HOUR_TICKS = [5, 7, 9, 11, 13, 15, 17, 19, 21, 23];

function parseHours(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) + (m || 0) / 60;
}

function formatDuration(start: string, end: string): string {
  const diff = Math.max(0, parseHours(end) - parseHours(start));
  return Number.isInteger(diff) ? `${diff}h` : `${diff.toFixed(1)}h`;
}

function getShiftVisual(shift: Shift | undefined, idx: number) {
  const name = shift?.name.toLowerCase() || '';
  if (name.includes('morning') || idx === 0) {
    return {
      icon: Sunrise,
      bar: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-[0_3px_10px_-3px_rgba(245,158,11,0.5)]',
      soft: 'bg-amber-50 border-amber-200/80 text-amber-800',
      avatar: 'bg-amber-100 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
      chip: 'bg-amber-50 text-amber-800 border-amber-200/80',
      label: 'Morning',
    };
  }
  if (name.includes('afternoon') || name.includes('evening') || name.includes('night') || idx === 2) {
    return {
      icon: Sunset,
      bar: 'bg-gradient-to-r from-teal-700 to-teal-500 text-white shadow-[0_3px_10px_-3px_rgba(181,11,118,0.45)]',
      soft: 'bg-teal-50 border-teal-200/80 text-teal-800',
      avatar: 'bg-teal-100 text-teal-800 border-teal-200',
      dot: 'bg-teal-600',
      chip: 'bg-teal-50 text-teal-800 border-teal-200/80',
      label: 'Afternoon',
    };
  }
  return {
    icon: Sun,
    bar: 'bg-gradient-to-r from-navy-800 to-blue-700 text-white shadow-[0_3px_10px_-3px_rgba(15,34,61,0.45)]',
    soft: 'bg-navy-50 border-navy-200/80 text-navy-800',
    avatar: 'bg-navy-100 text-navy-800 border-navy-200',
    dot: 'bg-navy-700',
    chip: 'bg-navy-50 text-navy-800 border-navy-200/80',
    label: 'General',
  };
}

function getTodayDayName(): (typeof DAYS)[number] {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  return DAYS[(jsDay + 6) % 7];
}

export const ShiftTimeline: React.FC = () => {
  const { state, selectedBranchId, upsertEmployee } = useApp();
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>(getTodayDayName());
  const [shiftFilter, setShiftFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'timeline' | 'weekly'>('timeline');
  const [search, setSearch] = useState('');

  const today = todayISO();

  const branchEmployees = useMemo(
    () => state.employees.filter((e) => selectedBranchId === 'ALL' || e.branchId === selectedBranchId),
    [state.employees, selectedBranchId]
  );

  const visibleEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchEmployees.filter((emp) => {
      const shiftMatch = shiftFilter === 'ALL' || emp.shiftId === shiftFilter;
      const deptName = state.departments.find((d) => d.id === emp.departmentId)?.name || '';
      const qMatch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.empCode.toLowerCase().includes(q) ||
        deptName.toLowerCase().includes(q);
      return shiftMatch && qMatch;
    });
  }, [branchEmployees, shiftFilter, search, state.departments]);

  const shiftStats = useMemo(() => {
    return state.shifts.map((sh, idx) => {
      const assigned = branchEmployees.filter((e) => e.shiftId === sh.id);
      const onDuty = assigned.filter((e) => e.weeklyOff !== selectedDay);
      const presentCount = onDuty.filter((e) =>
        state.attendance.some(
          (a) =>
            a.employeeId === e.id &&
            a.date === today &&
            (a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day')
        )
      ).length;
      return {
        shift: sh,
        visual: getShiftVisual(sh, idx),
        totalAssigned: assigned.length,
        onDutyCount: onDuty.length,
        presentCount,
      };
    });
  }, [state.shifts, state.attendance, branchEmployees, selectedDay, today]);

  const offTodayCount = useMemo(
    () => branchEmployees.filter((e) => e.weeklyOff === selectedDay).length,
    [branchEmployees, selectedDay]
  );

  // Current live time marker position inside 05:00 - 23:00
  const nowDate = new Date();
  const nowHours = nowDate.getHours() + nowDate.getMinutes() / 60;
  const showNowLine = nowHours >= START_HOUR && nowHours <= END_HOUR;
  const nowLeftPct = ((nowHours - START_HOUR) / TOTAL_HOURS) * 100;
  const nowLabel = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;

  const shiftOptions = state.shifts.map((sh, idx) => ({
    value: sh.id,
    label: sh.name.split(' (')[0],
    sublabel: `${sh.startTime} – ${sh.endTime}`,
    badge: getShiftVisual(sh, idx).label.slice(0, 3).toUpperCase(),
  }));

  const handleReassignShift = (emp: Employee, nextShiftId: string) => {
    if (emp.shiftId === nextShiftId) return;
    upsertEmployee({ ...emp, shiftId: nextShiftId });
  };

  return (
    <div className="space-y-3.5">
      {/* Shift Summary Cards (click to filter timeline) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {shiftStats.map(({ shift, visual, totalAssigned, onDutyCount, presentCount }) => {
          const Icon = visual.icon;
          const active = shiftFilter === shift.id;
          return (
            <button
              key={shift.id}
              type="button"
              onClick={() => setShiftFilter(active ? 'ALL' : shift.id)}
              className={`rounded-xl p-3.5 text-left transition-all border bg-white ${
                active
                  ? 'border-teal-500 ring-1 ring-teal-500/30 shadow-[0_4px_14px_-6px_rgba(13,148,136,0.28)]'
                  : 'border-slate-200 shadow-[0_1px_2px_rgba(15,34,61,0.03)] hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${visual.soft}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy-900 truncate">{shift.name.split(' (')[0]}</p>
                    <p className="font-mono text-[0.6875rem] text-slate-500 tabular-nums">
                      {shift.startTime} – {shift.endTime} ({formatDuration(shift.startTime, shift.endTime)})
                    </p>
                  </div>
                </div>
                <span className="font-display text-lg font-bold text-navy-900 tabular-nums">
                  {onDutyCount}
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[0.6875rem] border-t border-slate-100 pt-2">
                <span className="text-slate-500">{totalAssigned} assigned total</span>
                <span className="font-mono font-semibold text-teal-700 tabular-nums">
                  {presentCount} present
                </span>
              </div>
            </button>
          );
        })}

        {/* On-Duty Overview Card */}
        <div className="rounded-xl erp-surface p-3.5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-navy-900">Coverage · {DAY_SHORT[selectedDay]}</p>
                <p className="text-[0.6875rem] text-slate-500">{selectedDay} roster status</p>
              </div>
            </div>
            <span className="font-display text-lg font-bold text-teal-700 tabular-nums">
              {branchEmployees.length - offTodayCount}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[0.6875rem] border-t border-slate-100 pt-2">
            <span className="text-slate-500">Scheduled on duty</span>
            <span className="font-mono font-semibold text-amber-700 tabular-nums">
              {offTodayCount} weekly off
            </span>
          </div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="rounded-xl erp-surface px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        {/* Weekday Selector */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {DAYS.map((day) => {
            const active = selectedDay === day;
            const isTodayDay = day === getTodayDayName();
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`relative rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {DAY_SHORT[day]}
                {isTodayDay && (
                  <span
                    className={`ml-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                      active ? 'bg-teal-400' : 'bg-teal-600'
                    }`}
                    title="Today"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Search */}
          <div className="relative w-full sm:w-48">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search staff or dept..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {shiftFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setShiftFilter('ALL')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50"
            >
              Show All Shifts
            </button>
          )}

          {/* View Switch */}
          <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                viewMode === 'timeline' ? 'bg-white text-navy-900 shadow-2xs ring-1 ring-slate-200/80' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <GanttChart className="h-3.5 w-3.5" />
              Day Timeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                viewMode === 'weekly' ? 'bg-white text-navy-900 shadow-2xs ring-1 ring-slate-200/80' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Weekly Roster
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: INTERACTIVE DAY TIMELINE (05:00 – 23:00) */}
      {viewMode === 'timeline' && (
        <div className="rounded-xl erp-surface overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[57.5rem]">
              {/* Ruler Header */}
              <div className="grid grid-cols-[14.375rem_1fr_10.5rem] border-b border-slate-200 bg-slate-50/90 text-[0.6875rem] font-semibold text-slate-500">
                <div className="px-4 py-2.5 flex items-center gap-1.5 border-r border-slate-200/70">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  <span>Employee &amp; Dept</span>
                </div>

                <div className="relative px-3 py-2.5">
                  <div className="relative h-4">
                    {HOUR_TICKS.map((hr) => {
                      const left = ((hr - START_HOUR) / TOTAL_HOURS) * 100;
                      return (
                        <span
                          key={hr}
                          style={{ left: `${left}%` }}
                          className="absolute -translate-x-1/2 font-mono text-[0.625rem] font-semibold text-slate-500 tabular-nums"
                        >
                          {String(hr).padStart(2, '0')}:00
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="px-3 py-2.5 flex items-center gap-1.5 border-l border-slate-200/70">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Assign Shift</span>
                </div>
              </div>

              {/* Employee Timeline Rows */}
              <div className="divide-y divide-slate-100">
                {visibleEmployees.length === 0 ? (
                  <div className="px-4 py-12 text-center text-xs text-slate-400">
                    No employees match the current filter.
                  </div>
                ) : (
                  visibleEmployees.map((emp, rowIdx) => {
                    const shiftIdx = Math.max(
                      0,
                      state.shifts.findIndex((s) => s.id === emp.shiftId)
                    );
                    const shift = state.shifts[shiftIdx] || state.shifts[0];
                    const visual = getShiftVisual(shift, shiftIdx);
                    const ShiftIcon = visual.icon;
                    const dept = state.departments.find((d) => d.id === emp.departmentId);
                    const isWeeklyOff = emp.weeklyOff === selectedDay;

                    const att = state.attendance.find((a) => a.employeeId === emp.id && a.date === today);
                    const attDotColor =
                      att?.status === 'Present'
                        ? 'bg-emerald-400'
                        : att?.status === 'Late'
                          ? 'bg-amber-300'
                          : att?.status === 'Absent'
                            ? 'bg-red-400'
                            : 'bg-white/60';

                    const startHr = Math.max(START_HOUR, parseHours(shift?.startTime || '09:00'));
                    const endHr = Math.min(END_HOUR, parseHours(shift?.endTime || '17:30'));
                    const leftPct = ((startHr - START_HOUR) / TOTAL_HOURS) * 100;
                    const widthPct = Math.max(8, ((endHr - startHr) / TOTAL_HOURS) * 100);

                    return (
                      <div
                        key={emp.id}
                        className={`grid grid-cols-[14.375rem_1fr_10.5rem] items-center transition-colors hover:bg-teal-50/35 ${
                          rowIdx % 2 === 1 ? 'bg-slate-50/30' : 'bg-white'
                        }`}
                      >
                        {/* Employee Cell */}
                        <div className="px-4 py-2.5 flex items-center gap-2.5 border-r border-slate-100 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-display text-[0.6875rem] font-bold ${
                              isWeeklyOff ? 'bg-slate-100 text-slate-400 border-slate-200' : visual.avatar
                            }`}
                          >
                            {getInitials(emp.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-navy-900 truncate">{emp.name}</p>
                            <p className="text-[0.625rem] text-slate-500 truncate">
                              <span className="font-mono">{emp.empCode}</span> · {dept?.code || 'DEPT'}
                            </p>
                          </div>
                        </div>

                        {/* Timeline Bar Cell */}
                        <div className="relative h-12 px-3 flex items-center">
                          {/* Subtle Hour Gridlines */}
                          <div className="pointer-events-none absolute inset-y-0 inset-x-3">
                            {HOUR_TICKS.map((hr) => {
                              const left = ((hr - START_HOUR) / TOTAL_HOURS) * 100;
                              return (
                                <div
                                  key={hr}
                                  style={{ left: `${left}%` }}
                                  className="absolute inset-y-0 w-px bg-slate-100"
                                />
                              );
                            })}
                            {/* Live Current Time Vertical Indicator */}
                            {showNowLine && (
                              <div
                                style={{ left: `${nowLeftPct}%` }}
                                className="absolute inset-y-0 w-0.5 bg-teal-500/70 z-10"
                                title={`Current time: ${nowLabel}`}
                              />
                            )}
                          </div>

                          {/* Shift Bar or Weekly Off */}
                          <div className="relative w-full h-8">
                            {isWeeklyOff ? (
                              <div className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/90 text-[0.6875rem] font-semibold text-slate-400 tracking-wide uppercase">
                                Weekly Off ({DAY_SHORT[selectedDay]})
                              </div>
                            ) : (
                              <div
                                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                title={`${emp.name} · ${shift?.name} (${shift?.startTime}–${shift?.endTime})`}
                                className={`absolute top-0 bottom-0 flex items-center justify-between gap-2 rounded-lg px-2.5 text-[0.6875rem] font-semibold transition-all duration-200 ${visual.bar}`}
                              >
                                <span className="flex items-center gap-1.5 min-w-0 truncate">
                                  <ShiftIcon className="h-3.5 w-3.5 shrink-0 opacity-90" />
                                  <span className="truncate font-mono">
                                    {shift?.startTime}–{shift?.endTime}
                                  </span>
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0">
                                  <span className="hidden sm:inline font-mono text-[0.625rem] opacity-85">
                                    {shift ? formatDuration(shift.startTime, shift.endTime) : ''}
                                  </span>
                                  <span
                                    className={`h-2 w-2 rounded-full ring-1 ring-white/40 ${attDotColor}`}
                                    title={att ? `Today: ${att.status}` : 'Scheduled'}
                                  />
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Quick Reassign Shift Dropdown */}
                        <div className="px-3 py-2 border-l border-slate-100">
                          <Dropdown
                            value={emp.shiftId}
                            align="right"
                            className="w-full"
                            menuClassName="w-[14.6875rem]"
                            onChange={(nextShiftId) => handleReassignShift(emp, nextShiftId)}
                            options={shiftOptions}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-4 py-2 text-[0.6875rem] text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              {shiftStats.map(({ shift, visual }) => (
                <span key={shift.id} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-sm ${visual.dot}`} />
                  <span className="font-medium text-navy-900">{shift.name.split(' (')[0]}</span>
                  <span className="font-mono text-slate-400">
                    {shift.startTime}–{shift.endTime}
                  </span>
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-sm border border-dashed border-slate-300 bg-slate-100" />
                <span>Weekly Off</span>
              </span>
            </div>
            {showNowLine && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[0.625rem] font-semibold text-teal-700">
                <span className="h-3 w-0.5 bg-teal-600 rounded-full" />
                NOW {nowLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: WEEKLY ROSTER MATRIX (Mon–Sun) */}
      {viewMode === 'weekly' && (
        <div className="rounded-xl erp-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[51.25rem]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-2.5 w-[13.75rem]">Employee</th>
                  {DAYS.map((day) => {
                    const isTodayDay = day === getTodayDayName();
                    return (
                      <th
                        key={day}
                        className={`px-2 py-2.5 text-center ${isTodayDay ? 'text-teal-700 bg-teal-50/50' : ''}`}
                      >
                        {DAY_SHORT[day]}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleEmployees.map((emp, idx) => {
                  const shiftIdx = Math.max(
                    0,
                    state.shifts.findIndex((s) => s.id === emp.shiftId)
                  );
                  const shift = state.shifts[shiftIdx] || state.shifts[0];
                  const visual = getShiftVisual(shift, shiftIdx);
                  const dept = state.departments.find((d) => d.id === emp.departmentId);
                  return (
                    <tr
                      key={emp.id}
                      className={`hover:bg-teal-50/30 transition-colors ${idx % 2 === 1 ? 'bg-slate-50/30' : 'bg-white'}`}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-display text-[0.625rem] font-bold ${visual.avatar}`}>
                            {getInitials(emp.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-navy-900 truncate">{emp.name}</p>
                            <p className="text-[0.625rem] text-slate-500 font-mono">{emp.empCode} · {dept?.code}</p>
                          </div>
                        </div>
                      </td>
                      {DAYS.map((day) => {
                        const isOff = emp.weeklyOff === day;
                        const isTodayDay = day === getTodayDayName();
                        return (
                          <td
                            key={day}
                            className={`px-2 py-2 text-center ${isTodayDay ? 'bg-teal-50/30' : ''}`}
                          >
                            {isOff ? (
                              <span className="inline-flex items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-1 text-[0.625rem] font-semibold text-slate-400">
                                OFF
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center justify-center rounded-md border px-2 py-1 font-mono text-[0.625rem] font-semibold tabular-nums ${visual.chip}`}
                                title={`${shift?.name}`}
                              >
                                {shift?.startTime}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
