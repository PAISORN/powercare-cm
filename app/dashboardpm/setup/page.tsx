import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { ConfirmSubmitButton } from "../../../components/confirm-submit-button";
import { PmRouteShell } from "../../../components/pm/pm-route-shell";
import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import "../pm-workspaces.css";
import { PmAnnualRangeCancel } from "../../../components/pm/pm-annual-range-cancel";
import { PmAnnualWeekBoard } from "../../../components/pm/pm-annual-week-board";
import { PmMonthlyPatternBuilder } from "../../../components/pm/pm-monthly-pattern-builder";
import { PmMonthWeekEditor } from "../../../components/pm/pm-month-week-editor";
import { PmSetupWorkspace, PmSetupNavigation, PmSetupPanel, PmSetupTaskLink, PmSetupWorkspaceField } from "../../../components/pm/pm-setup-workspace";
import { pmMonthWeekDates, pmMonthWeekRevision } from "../../../modules/pm/pm-month-week";
import { PmWeeklyPatternFields } from "../../../components/pm/pm-weekly-pattern-fields";
import {
  PreserveListPositionForm,
  PreserveListPositionLink,
  RestoreListPosition,
} from "../../../components/preserve-list-position";
import { getBangkokDateString } from "../../../lib/date-time/bangkok-time";
import { requireUser } from "../../../lib/session";
import { canManagePmPlans, canViewPm } from "../../../modules/auth/permission";
import {
  activateAnnualPmPlan,
  addAnnualPmSchedule,
  cancelAnnualPmPlan,
  cancelAnnualPmRange,
  cancelAnnualPmSchedule,
  changeAnnualPmSchedule,
  countAnnualPmMainAssets,
  createAnnualPmPlan,
  deleteDraftAnnualPmPlan,
  getAnnualPmWorkspace,
  listAnnualPmPlans,
  listAnnualPmTargets,
  saveAnnualPmDayNote,
  saveAnnualWeeklyPattern,
  applyAnnualMonthlyPattern,
  applyAnnualWeeklyPattern,
  previewAnnualMonthlyPattern,
  saveAnnualMonthlyPattern,
  updateAnnualPmPlanName,
  resetDraftAnnualPmPlanSettings,
  saveAnnualPmMonthWeek,
} from "../../../modules/pm/pm-annual-service";
import {
  PmAnnualBy,
  PmAnnualPlanStatus,
  PmAnnualScheduleMode,
} from "../../../modules/pm/pm-annual-types";
import {
  copyPreviousAnnualPmPlan,
  deletePmSiteCalendarDay,
  getAnnualPmSiteSettings,
  listPmSiteCalendarDays,
  moveAnnualPmScheduleDate,
  PmSiteCalendarType,
  savePmSiteCalendarDay,
  updateAnnualPmSiteSettings,
} from "../../../modules/pm/pm-annual-phase2-service";
import { pmMonthGrid } from "../../../modules/pm/pm-calendar-query";
import { resolvePmPageScope } from "../../../modules/pm/pm-page-scope";
import { pmTargetColor } from "../../../modules/pm/pm-target-color";

type Query = {
  organizationId?: string;
  plantId?: string;
  year?: string;
  planId?: string;
  view?: string;
  month?: string;
  date?: string;
  q?: string;
  target?: string;
  status?: string;
  saved?: string;
  error?: string;
  monthlyPreview?: string;
  effectiveDateKey?: string;
  editWeek?: string;
  workspace?: string;
};
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const calendarWeekdays = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];
const weekdayCardTones = [
  "border-[#ebc6cf] bg-gradient-to-br from-[#fff4f6] to-[#f8dde3] text-[#17213b] shadow-[0_10px_28px_rgba(196,112,132,0.20)] hover:shadow-[0_14px_34px_rgba(196,112,132,0.30)]",
  "border-[#eadcae] bg-gradient-to-br from-[#fff9e8] to-[#f8edc7] text-[#17213b] shadow-[0_10px_28px_rgba(190,158,72,0.20)] hover:shadow-[0_14px_34px_rgba(190,158,72,0.30)]",
  "border-[#dcc6dc] bg-gradient-to-br from-[#faf1fa] to-[#eedced] text-[#17213b] shadow-[0_10px_28px_rgba(167,116,166,0.20)] hover:shadow-[0_14px_34px_rgba(167,116,166,0.30)]",
  "border-[#c3d8c6] bg-gradient-to-br from-[#f1f8f2] to-[#dcebdd] text-[#17213b] shadow-[0_10px_28px_rgba(112,157,120,0.20)] hover:shadow-[0_14px_34px_rgba(112,157,120,0.30)]",
  "border-[#e6c9aa] bg-gradient-to-br from-[#fff6eb] to-[#f5e0c5] text-[#17213b] shadow-[0_10px_28px_rgba(190,139,87,0.20)] hover:shadow-[0_14px_34px_rgba(190,139,87,0.30)]",
  "border-[#c5d8e5] bg-gradient-to-br from-[#f1f7fb] to-[#dceaf3] text-[#17213b] shadow-[0_10px_28px_rgba(103,151,181,0.20)] hover:shadow-[0_14px_34px_rgba(103,151,181,0.30)]",
  "border-[#d3cae6] bg-gradient-to-br from-[#f7f4fc] to-[#e5e0f1] text-[#17213b] shadow-[0_10px_28px_rgba(133,111,173,0.20)] hover:shadow-[0_14px_34px_rgba(133,111,173,0.30)]",
];
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to save Annual PM Setup";
}
function refreshPmCalendars() {
  revalidatePath("/dashboardpm/setup");
  revalidatePath("/dashboardpm/calendar");
}
function validYear(value: string | undefined) {
  const current = Number(getBangkokDateString().slice(0, 4));
  const year = Number(value);
  return Number.isInteger(year) && year >= current && year <= current + 20
    ? year
    : current;
}
function setupUrl(
  scope: { organization: { id: string }; plant: { id: string } },
  values: Record<string, string | number | undefined>,
) {
  const q = new URLSearchParams({
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
  });
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== "") q.set(key, String(value));
  });
  return `/dashboardpm/setup?${q}`;
}
async function context(data: FormData) {
  const user = await requireUser();
  if (!canManagePmPlans(user)) redirect("/dashboardpm/setup");
  const scope = await resolvePmPageScope(user, {
    organizationId: String(data.get("organizationId") ?? ""),
    plantId: String(data.get("plantId") ?? ""),
  });
  return {
    user,
    scope,
    serviceScope: {
      organizationId: scope.organization.id,
      plantId: scope.plant.id,
    },
    planId: String(data.get("planId") ?? ""),
    year: String(data.get("year") ?? ""),
    month: String(data.get("month") ?? ""),
    date: String(data.get("date") ?? ""),
    view: String(data.get("view") ?? "month"),
    workspace: String(data.get("workspace") ?? ""),
  };
}
function returnValues(
  ctx: Awaited<ReturnType<typeof context>>,
  extra: Record<string, string | undefined> = {},
) {
  return {
    year: ctx.year,
    planId: ctx.planId,
    view: ctx.view,
    month: ctx.month,
    date: ctx.date,
    workspace: ctx.workspace,
    ...extra,
  };
}
async function createPlan(data: FormData) {
  "use server";
  const ctx = await context(data);
  let plan;
  try {
    plan = await createAnnualPmPlan(ctx.user, {
      ...ctx.serviceScope,
      name: String(data.get("name") ?? ""),
      year: Number(data.get("planYear")),
      pmBy: String(data.get("pmBy")),
      scheduleMode: String(data.get("scheduleMode")),
    });
  } catch (error) {
    redirect(
      setupUrl(ctx.scope, {
        year: String(data.get("planYear")),
        error: message(error),
      }),
    );
  }
  redirect(
    setupUrl(ctx.scope, {
      year: plan.year,
      planId: plan.id,
      view: "month",
      month: 1,
      saved: "created",
    }),
  );
}
async function addSchedule(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    const targetId = String(data.get("targetId") ?? "");
    const pmBy = String(data.get("pmBy"));
    await addAnnualPmSchedule(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      scheduleDateKey: ctx.date,
      reason: String(data.get("reason") ?? ""),
      ...(pmBy === PmAnnualBy.SYSTEM
        ? { assetSystemId: targetId }
        : { zoneId: targetId }),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  refreshPmCalendars();
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "schedule-added" })));
}
async function changeSchedule(data: FormData) {
  "use server";
  const ctx = await context(data);
  const pmBy = String(data.get("pmBy"));
  const targetId = String(data.get("targetId") ?? "");
  try {
    await changeAnnualPmSchedule(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      scheduleId: String(data.get("scheduleId")),
      reason: String(data.get("reason") ?? ""),
      ...(pmBy === PmAnnualBy.SYSTEM
        ? { assetSystemId: targetId }
        : { zoneId: targetId }),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  refreshPmCalendars();
  redirect(
    setupUrl(ctx.scope, returnValues(ctx, { saved: "schedule-changed" })),
  );
}
async function cancelSchedule(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await cancelAnnualPmSchedule(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      scheduleId: String(data.get("scheduleId")),
      reason: String(data.get("reason") ?? ""),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  refreshPmCalendars();
  redirect(
    setupUrl(ctx.scope, returnValues(ctx, { saved: "schedule-canceled" })),
  );
}
async function saveNote(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await saveAnnualPmDayNote(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      scheduleDateKey: ctx.date,
      note: String(data.get("note") ?? ""),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "note" })));
}
async function savePattern(data: FormData) {
  "use server";
  const ctx = await context(data);
  const pmBy = String(data.get("pmBy"));
  const entries = data
    .getAll("pattern")
    .map(String)
    .filter(Boolean)
    .map((value) => {
      const [week, day, id] = value.split(":");
      return {
        weekIndex: Number(week),
        dayOfWeek: Number(day),
        ...(pmBy === PmAnnualBy.SYSTEM
          ? { assetSystemId: id }
          : { zoneId: id }),
      };
    });
  try {
    await saveAnnualWeeklyPattern(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      cycleWeeks: Number(data.get("patternCycleWeeks")),
      anchorDateKey: String(data.get("rotationAnchorDateKey") ?? ""),
      entries,
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "pattern" })));
}
async function applyPattern(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await applyAnnualWeeklyPattern(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  refreshPmCalendars();
  redirect(
    setupUrl(ctx.scope, returnValues(ctx, { saved: "pattern-applied" })),
  );
}
async function saveMonthlyPattern(data: FormData) {
  "use server";
  const ctx = await context(data);
  const pmBy = String(data.get("pmBy"));
  const weeks = data
    .getAll("monthlyWeekMode")
    .map(String)
    .map((value) => {
      const [weekNumber, mode] = value.split(":");
      return { weekNumber: Number(weekNumber), mode };
    });
  const entries = data
    .getAll("monthlyPattern")
    .map(String)
    .filter(Boolean)
    .map((value) => {
      const [weekNumber, dayOfWeek, displayOrder, id] = value.split(":");
      return {
        weekNumber: Number(weekNumber),
        dayOfWeek: Number(dayOfWeek),
        displayOrder: Number(displayOrder),
        ...(pmBy === PmAnnualBy.SYSTEM
          ? { assetSystemId: id }
          : { zoneId: id }),
      };
    });
  try {
    await saveAnnualMonthlyPattern(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      week5Rule: String(data.get("monthlyWeek5Rule")),
      reason: String(data.get("reason") ?? ""),
      weeks,
      entries,
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(ctx.scope, returnValues(ctx, { saved: "monthly-pattern" })),
  );
}
async function saveMonthWeek(data: FormData) {
  "use server";
  const ctx = await context(data);
  const state = {
    q: String(data.get("q") ?? ""), target: String(data.get("target") ?? ""),
    status: String(data.get("status") ?? ""), editWeek: String(data.get("weekNumber") ?? ""),
  };
  try {
    await saveAnnualPmMonthWeek(ctx.user, {
      ...ctx.serviceScope, planId: ctx.planId, month: Number(ctx.month),
      weekNumber: Number(data.get("weekNumber")), revision: String(data.get("revision") ?? ""),
      reason: String(data.get("reason") ?? ""), entries: JSON.parse(String(data.get("weekEntries") ?? "[]")),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { ...state, date: undefined, error: message(error) })));
  }
  refreshPmCalendars();
  redirect(setupUrl(ctx.scope, returnValues(ctx, { ...state, date: undefined, saved: "month-week" })));
}
async function previewMonthlyPattern(data: FormData) {
  "use server";
  const ctx = await context(data);
  const effectiveDateKey = String(data.get("effectiveDateKey") ?? "");
  let result;
  try {
    result = await previewAnnualMonthlyPattern(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      effectiveDateKey,
    });
  } catch (error) {
    redirect(
      setupUrl(
        ctx.scope,
        returnValues(ctx, { error: message(error), date: undefined }),
      ),
    );
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, {
        monthlyPreview: `${result.added}:${result.removed}:${result.kept}:${result.desired}`,
        effectiveDateKey: result.effectiveDateKey,
        date: undefined,
      }),
    ),
  );
}
async function generateMonthlyPattern(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await applyAnnualMonthlyPattern(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      effectiveDateKey: String(data.get("effectiveDateKey") ?? ""),
      reason: String(data.get("reason") ?? ""),
    });
  } catch (error) {
    redirect(
      setupUrl(
        ctx.scope,
        returnValues(ctx, { error: message(error), date: undefined }),
      ),
    );
  }
  refreshPmCalendars();
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "monthly-generated", date: undefined }),
    ),
  );
}
async function renamePlan(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await updateAnnualPmPlanName(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      name: String(data.get("name") ?? ""),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "renamed" })));
}
async function resetSettings(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await resetDraftAnnualPmPlanSettings(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      pmBy: String(data.get("pmBy")),
      scheduleMode: String(data.get("scheduleMode")),
      confirmedReset: data.get("confirmedReset") === "yes",
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "settings-reset", date: undefined }),
    ),
  );
}
async function activatePlan(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await activateAnnualPmPlan(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      effectiveDateKey: String(data.get("effectiveDateKey") ?? ""),
    });
    refreshPmCalendars();
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "activated", date: undefined }),
    ),
  );
}
async function cancelPlan(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await cancelAnnualPmPlan(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      reason: String(data.get("reason") ?? ""),
    });
    refreshPmCalendars();
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "plan-canceled", date: undefined }),
    ),
  );
}
async function deletePlan(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await deleteDraftAnnualPmPlan(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
    });
    refreshPmCalendars();
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, { year: ctx.year, saved: "deleted" }));
}
async function cancelRange(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    const affected = data.getAll("affectedScheduleIds").map(String);
    const included = new Set(data.getAll("includedScheduleIds").map(String));
    await cancelAnnualPmRange(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      startDateKey: String(data.get("startDateKey")),
      endDateKey: String(data.get("endDateKey")),
      reason: String(data.get("reason") ?? ""),
      excludedScheduleIds: affected.filter((id) => !included.has(id)),
    });
    refreshPmCalendars();
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "range-canceled", date: undefined }),
    ),
  );
}

async function moveScheduleDate(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await moveAnnualPmScheduleDate(ctx.user, {
      ...ctx.serviceScope,
      planId: ctx.planId,
      scheduleId: String(data.get("scheduleId")),
      destinationDateKey: String(data.get("destinationDateKey")),
      reason: String(data.get("reason") ?? ""),
    });
    refreshPmCalendars();
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(
      ctx.scope,
      returnValues(ctx, { saved: "schedule-moved", date: undefined }),
    ),
  );
}
async function saveSiteSettings(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await updateAnnualPmSiteSettings(ctx.user, {
      ...ctx.serviceScope,
      releaseWindowDays: Number(data.get("releaseWindowDays")),
      workloadWarningThreshold: Number(data.get("workloadWarningThreshold")),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "site-settings" })));
}
async function saveCalendarDay(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await savePmSiteCalendarDay(ctx.user, {
      ...ctx.serviceScope,
      dateKey: String(data.get("calendarDateKey")),
      type: String(data.get("calendarType")),
      title: String(data.get("calendarTitle") ?? ""),
      note: String(data.get("calendarNote") ?? ""),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(setupUrl(ctx.scope, returnValues(ctx, { saved: "calendar-day" })));
}
async function removeCalendarDay(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    await deletePmSiteCalendarDay(ctx.user, {
      ...ctx.serviceScope,
      id: String(data.get("calendarDayId")),
    });
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
  redirect(
    setupUrl(ctx.scope, returnValues(ctx, { saved: "calendar-day-removed" })),
  );
}
async function copyPreviousYear(data: FormData) {
  "use server";
  const ctx = await context(data);
  try {
    const result = await copyPreviousAnnualPmPlan(ctx.user, {
      ...ctx.serviceScope,
      sourcePlanId: String(data.get("sourcePlanId")),
      targetYear: Number(data.get("targetYear")),
      name: String(data.get("copyName") ?? ""),
    });
    redirect(
      setupUrl(ctx.scope, {
        year: result.plan.year,
        planId: result.plan.id,
        view: "month",
        month: 1,
        saved: `copied-${result.copied}-${result.skipped}`,
      }),
    );
  } catch (error) {
    redirect(setupUrl(ctx.scope, returnValues(ctx, { error: message(error) })));
  }
}
export default async function PmSetupPage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const user = await requireUser();
  if (!canViewPm(user)) redirect("/dashboardcm");
  const query = await searchParams;
  const scope = await resolvePmPageScope(user, query);
  const serviceScope = {
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
  };
  const year = validYear(query.year);
  const canManage = canManagePmPlans(user);
  const [plans, previousPlans, siteSettings, calendarDays] = await Promise.all([
    listAnnualPmPlans(user, serviceScope, year),
    listAnnualPmPlans(user, serviceScope, year - 1),
    getAnnualPmSiteSettings(user, serviceScope),
    listPmSiteCalendarDays(user, {
      ...serviceScope,
      startDateKey: `${year}-01-01`,
      endDateKey: `${year}-12-31`,
    }),
  ]);
  const selectedId =
    plans.find((p) => p.id === query.planId)?.id ??
    plans.find((p) => p.status === PmAnnualPlanStatus.ACTIVE)?.id ??
    plans[0]?.id;
  const plan = selectedId
    ? await getAnnualPmWorkspace(user, { ...serviceScope, planId: selectedId })
    : null;
  const targets = plan
    ? await listAnnualPmTargets(user, { ...serviceScope, pmBy: plan.pmBy })
    : [];
  const view =
    query.view === "year" ? "year" : query.view === "week" ? "week" : "month";
  const month = Math.min(
    12,
    Math.max(
      1,
      Number(query.month) || Number(getBangkokDateString().slice(5, 7)),
    ),
  );
  const selectedDate =
    query.date && query.date.startsWith(`${year}-`) ? query.date : undefined;
  const scopeQuery = new URLSearchParams({
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
    year: String(year),
    ...(selectedId ? { planId: selectedId } : {}),
  });
  const positionKey = `pm-setup:${scope.plant.id}:${selectedId ?? year}`;
  const search = (query.q ?? "").trim().toLowerCase();
  const filteredSchedules =
    plan?.schedules.filter(
      (row) =>
        (!query.target || query.target === (row.assetSystemId ?? row.zoneId)) &&
        (!query.status || query.status === row.status) &&
        (!search ||
          (row.assetSystem?.nameTh ?? row.zone?.name ?? "")
            .toLowerCase()
            .includes(search)),
    ) ?? [];
  const colorIds = [
    ...new Set([
      ...targets.map((target) => target.id),
      ...(plan?.schedules.map(
        (row) => row.assetSystemId ?? row.zoneId ?? row.id,
      ) ?? []),
    ]),
  ].sort();
  const mainAssetCounts = plan
    ? await countAnnualPmMainAssets(user, {
        ...serviceScope,
        pmBy: plan.pmBy,
        targetIds: colorIds,
      })
    : {};
  const counts = new Map<number, number>();
  filteredSchedules.forEach((row) =>
    counts.set(
      Number(row.scheduleDateKey.slice(5, 7)),
      (counts.get(Number(row.scheduleDateKey.slice(5, 7))) ?? 0) + 1,
    ),
  );
  const annualSummaries = new Map<
    number,
    { pattern: number; custom: number; override: number; noPm: number }
  >();
  filteredSchedules.forEach((row) => {
    const monthNumber = Number(row.scheduleDateKey.slice(5, 7));
    const summary = annualSummaries.get(monthNumber) ?? {
      pattern: 0,
      custom: 0,
      override: 0,
      noPm: 0,
    };
    if (row.status === "CANCELED" || row.overrideAction === "NO_PM") {
      summary.noPm += 1;
    } else if (row.source === "OVERRIDE" && row.overrideAction === "ADD") {
      summary.custom += 1;
    } else if (row.source === "OVERRIDE") {
      summary.override += 1;
    } else if (row.source === "PATTERN") {
      summary.pattern += 1;
    }
    annualSummaries.set(monthNumber, summary);
  });
  const selectedRows = selectedDate
    ? (plan?.schedules.filter((row) => row.scheduleDateKey === selectedDate) ??
      [])
    : [];
  const selectedNote =
    plan?.dayNotes.find((note) => note.scheduleDateKey === selectedDate)
      ?.note ?? "";
  const inactiveScheduleCount =
    plan?.schedules.filter(
      (row) => row.assetSystem?.active === false || row.zone?.active === false,
    ).length ?? 0;
  const monthlyPreview = query.monthlyPreview?.split(":").map(Number);
  const monthlyInSync =
    plan?.scheduleMode === PmAnnualScheduleMode.MONTHLY_PATTERN &&
    plan.monthlyPatternVersion > 0 &&
    plan.monthlyGeneratedVersion === plan.monthlyPatternVersion;
  const monthlyEffectiveDate =
    query.effectiveDateKey ??
    plan?.effectiveDateKey ??
    (year === Number(getBangkokDateString().slice(0, 4))
      ? getBangkokDateString()
      : `${year}-01-01`);
  const hasEditablePattern = Boolean(plan && plan.scheduleMode !== PmAnnualScheduleMode.MANUAL && canManage && (plan.status === "DRAFT" || plan.status === "ACTIVE"));
  const patternResult = ["monthly-pattern", "monthly-generated", "pattern", "pattern-applied", "created"].includes(query.saved ?? "") || Boolean(query.monthlyPreview);
  const initialTask = !plan ? "settings" : query.workspace === "settings" ? "settings"
    : query.workspace === "pattern" && hasEditablePattern ? "pattern"
    : query.workspace === "calendar" || query.editWeek || query.date || (query.view && !patternResult) || !hasEditablePattern ? "calendar" : "pattern";
  return (
    <div className="min-h-screen rounded-2xl bg-slate-50 p-3 text-slate-900 sm:p-5" style={{ "--surface": "#ffffff", "--soft": "#f1f5f9", "--line": "#e2e8f0", "--muted": "#475569", "--ink": "#0f172a" } as CSSProperties}>
      <RestoreListPosition
        key={query.saved === "month-week" ? `${query.editWeek}:${plan?.schedules.map(row => row.id).join(":")}` : "setup"}
        enabled={Boolean(query.saved || query.error)}
        storageKey={positionKey}
      />
      <PmRouteShell
        artwork="settings"
        compact
        canManageGroups={false}
        currentPage="setup"
        description="วางแผน PM รายปี และจัดการรายการรายสัปดาห์"
        scope={scope}
        scopeAction="/dashboardpm/setup"
        title="Annual PM Setup"
      />
      <main
        className="mx-auto mt-5 grid w-full min-w-0 max-w-[1680px] gap-5"
        id="pm-setup-workspace"
      >
        {query.saved ? (
          <p
            className="rounded-2xl bg-emerald-500/10 p-4 text-sm font-bold text-emerald-700"
            role="status"
          >
            บันทึก Annual PM Setup แล้ว
            {query.saved === "monthly-pattern" ? " — บันทึกต้นแบบแล้ว แต่ยังไม่อัปเดต PM Calendar กรุณา Preview แล้ว Confirm Generate" : query.saved === "month-week" ? " — อัปเดตเฉพาะ Week ของเดือนนี้ใน PM Calendar แล้ว ไม่เปลี่ยนต้นแบบ" : ""}
          </p>
        ) : null}
        {query.error ? (
          <p
            className="rounded-2xl bg-red-500/10 p-4 text-sm font-bold text-red-700"
            role="alert"
          >
            {query.error}
          </p>
        ) : null}
        {inactiveScheduleCount ? (
          <p
            className="rounded-2xl border border-amber-400 bg-amber-50 p-4 text-sm font-bold text-amber-800"
            role="alert"
          >
            พบตาราง PM ที่อ้างถึงเป้าหมาย Inactive {inactiveScheduleCount}{" "}
            รายการ กรุณาเปลี่ยนหรือ No-PM ก่อน Activate/Apply Pattern
          </p>
        ) : null}
        <PmSetupWorkspace
          key={`${plan?.id ?? year}:${initialTask}:${query.workspace ?? ""}:${query.saved ?? ""}:${query.monthlyPreview ?? ""}`}
          hasPattern={hasEditablePattern}
          initialTask={initialTask}
        >
        <section
          className="dashboard-workspace-panel min-w-0"
          data-pm-setup-unified-card
        >
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h2 className="pm-ui-title">
                {plan?.name ?? "ยังไม่มี Annual PM Plan"}
              </h2>
              {plan ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="pm-ui-badge" data-tone={plan.status === PmAnnualPlanStatus.ACTIVE ? "green" : "amber"}>{plan.status}</span>
                  <span className="pm-ui-badge" data-tone="blue">{plan.scheduleMode === PmAnnualScheduleMode.MANUAL
                    ? "Manual"
                    : plan.scheduleMode === PmAnnualScheduleMode.MONTHLY_PATTERN
                      ? "Monthly Pattern"
                      : "Weekly Pattern"}</span>
                  <span className="pm-ui-badge">{plan.pmBy === PmAnnualBy.SYSTEM ? "System" : "Zone / Area"}</span>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                className="dashboard-workspace-control"
                scroll={false}
                href={setupUrl(scope, { year: year - 1 })}
              >
                <ChevronLeft aria-hidden="true" size={16} /> ปี {year - 1}
              </Link>
              <strong className="px-2 text-lg">{year}</strong>
              <Link
                className="dashboard-workspace-control"
                scroll={false}
                href={setupUrl(scope, { year: year + 1 })}
              >
                ปี {year + 1} <ChevronRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>
          {plan ? <PmSetupNavigation /> : null}
          <PmSetupPanel task="settings">
          <details className="mt-5 border-t border-[var(--line)] pt-5">
            <summary className="cursor-pointer text-base font-bold">
              ตั้งค่าขั้นสูง · Site PM Settings & Calendar
            </summary>
            <div className="mt-4 grid gap-5 xl:grid-cols-2">
              <PreserveListPositionForm
                action={saveSiteSettings}
                className="grid gap-3 rounded-2xl bg-[var(--soft)] p-4 sm:grid-cols-2"
                storageKey={positionKey}
                targetId="pm-setup-workspace"
              >
                <Hidden
                  scope={scope}
                  plan={plan ?? { id: "", year }}
                  view={view}
                  month={month}
                />
                <label className="grid gap-1 text-sm font-bold" data-form-field>
                  <span data-field-caption>Release Window (days)</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    defaultValue={siteSettings.releaseWindowDays}
                    min="1"
                    max="365"
                    name="releaseWindowDays"
                    type="number" data-form-control placeholder=" "
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold" data-form-field>
                  <span data-field-caption>Workload warning</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    defaultValue={siteSettings.workloadWarningThreshold}
                    min="1"
                    name="workloadWarningThreshold"
                    type="number" data-form-control placeholder=" "
                  />
                </label>
                <button
                  className="min-h-11 rounded-xl bg-emerald-600 font-bold text-white sm:col-span-2"
                  disabled={!canManage}
                >
                  บันทึก Site settings
                </button>
              </PreserveListPositionForm>
              <PreserveListPositionForm
                action={saveCalendarDay}
                className="grid gap-3 rounded-2xl bg-[var(--soft)] p-4 sm:grid-cols-2"
                storageKey={positionKey}
                targetId="pm-setup-workspace"
              >
                <Hidden
                  scope={scope}
                  plan={plan ?? { id: "", year }}
                  view={view}
                  month={month}
                />
                <label data-form-field>
                  <span data-field-caption>วันที่</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    name="calendarDateKey"
                    required
                    type="date" data-form-control
                  />
                </label>
                <label data-form-field>
                  <span data-field-caption>ประเภทวัน</span>
                  <select
                    className="min-h-11 rounded-xl border px-3"
                    name="calendarType" data-form-control
                  >
                    <option value={PmSiteCalendarType.PUBLIC_HOLIDAY}>
                      Public Holiday
                    </option>
                    <option value={PmSiteCalendarType.SITE_HOLIDAY}>
                      Site Holiday
                    </option>
                    <option value={PmSiteCalendarType.SHUTDOWN}>Shutdown</option>
                  </select>
                </label>
                <label data-form-field>
                  <span data-field-caption>ชื่อวันหยุด / Shutdown</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    name="calendarTitle"
                    placeholder="ชื่อวันหยุด / Shutdown"
                    required data-form-control
                  />
                </label>
                <label data-form-field>
                  <span data-field-caption>หมายเหตุ</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    name="calendarNote"
                    placeholder="หมายเหตุ" data-form-control
                  />
                </label>
                <button
                  className="min-h-11 rounded-xl bg-emerald-600 font-bold text-white sm:col-span-2"
                  disabled={!canManage}
                >
                  เพิ่มลง Site Calendar
                </button>
              </PreserveListPositionForm>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {calendarDays.map((day) => (
                <div
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] p-3 text-sm"
                  key={day.id}
                >
                  <div>
                    <b>
                      {day.dateKey} · {day.title}
                    </b>
                    <p className="text-xs text-[var(--muted)]">{day.type}</p>
                  </div>
                  {canManage ? (
                    <PreserveListPositionForm
                      action={removeCalendarDay}
                      storageKey={positionKey}
                      targetId="pm-setup-workspace"
                    >
                      <Hidden
                        scope={scope}
                        plan={plan ?? { id: "", year }}
                        view={view}
                        month={month}
                      />
                      <input
                        name="calendarDayId"
                        type="hidden"
                        value={day.id}
                      />
                      <ConfirmSubmitButton
                        className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-700"
                        message="ลบวันจาก Site Calendar หรือไม่?"
                      >
                        ลบ
                      </ConfirmSubmitButton>
                    </PreserveListPositionForm>
                  ) : null}
                </div>
              ))}
            </div>
            {canManage && previousPlans.length ? (
              <PreserveListPositionForm
                action={copyPreviousYear}
                className="mt-5 grid gap-3 rounded-2xl border border-dashed border-emerald-500 p-4 sm:grid-cols-[1fr_1fr_auto]"
                storageKey={positionKey}
                targetId="pm-setup-workspace"
              >
                <Hidden
                  scope={scope}
                  plan={plan ?? { id: "", year }}
                  view={view}
                  month={month}
                />
                <input name="targetYear" type="hidden" value={year} />
                <label data-form-field>
                  <span data-field-caption>แผนต้นทาง</span>
                  <select
                    className="min-h-11 rounded-xl border px-3"
                    name="sourcePlanId" data-form-control
                  >
                    {previousPlans.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.status}
                      </option>
                    ))}
                  </select>
                </label>
                <label data-form-field>
                  <span data-field-caption>{`Annual PM Plan ${year}`}</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    name="copyName"
                    placeholder={`Annual PM Plan ${year}`} data-form-control
                  />
                </label>
                <ConfirmSubmitButton
                  className="min-h-11 rounded-xl border border-emerald-600 px-4 font-bold text-emerald-700"
                  message="คัดลอก baseline จากปีก่อน โดยไม่คัดลอก Override, การยกเลิก และ PM Work?"
                >
                  Copy previous year
                </ConfirmSubmitButton>
              </PreserveListPositionForm>
            ) : null}
          </details>
          </PmSetupPanel>
          {!plans.some(
            (item) =>
              item.status === PmAnnualPlanStatus.DRAFT ||
              item.status === PmAnnualPlanStatus.ACTIVE,
          ) && canManage ? (
            <section className="mt-5 border-t border-[var(--line)] pt-5">
              <h2 className="text-xl font-extrabold">สร้าง Annual PM Plan</h2>
              <form
                action={createPlan}
                className="mt-4 grid gap-3 lg:grid-cols-5"
              >
                <AdminScopeHiddenFields scope={scope} />
                <input name="planYear" type="hidden" value={year} />
                <label data-form-field className="lg:col-span-2">
                  <span data-field-caption>{`Annual PM Plan ${year}`}</span>
                  <input
                    className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 lg:col-span-2"
                    name="name"
                    placeholder={`Annual PM Plan ${year}`} data-form-control
                  />
                </label>
                <label data-form-field>
                  <span data-field-caption>ผู้รับผิดชอบ PM</span>
                  <select
                    className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                    name="pmBy" data-form-control
                  >
                    <option value="SYSTEM">System</option>
                    <option value="ZONE">Zone / Area</option>
                  </select>
                </label>
                <label data-form-field>
                  <span data-field-caption>รูปแบบกำหนดรอบ</span>
                  <select
                    className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                    name="scheduleMode" data-form-control
                  >
                    <option value="MANUAL">Manual</option>
                    <option value="WEEKLY_PATTERN">Weekly Pattern</option>
                    <option value="MONTHLY_PATTERN">Monthly Pattern</option>
                  </select>
                </label>
                <button className="min-h-12 rounded-xl bg-emerald-600 px-4 font-bold text-white">
                  สร้าง Draft
                </button>
              </form>
            </section>
          ) : null}
          {plans.length > 1 ? (
            <section className="mt-5 flex gap-2 overflow-x-auto">
              {plans.map((item) => (
                <Link
                  className={`shrink-0 rounded-2xl border px-4 py-3 text-sm font-bold ${item.id === selectedId ? "border-emerald-600 bg-emerald-600 text-white" : "border-[var(--line)] bg-[var(--surface)]"}`}
                  href={setupUrl(scope, { year, planId: item.id, view, month })}
                  key={item.id}
                >
                  {item.name} · {item.status}
                </Link>
              ))}
            </section>
          ) : null}
          {plan ? (
            <>
              {plan.status === PmAnnualPlanStatus.CANCELED ? (
                <div className="rounded-2xl bg-red-500/10 p-4 text-sm font-bold text-red-800">
                  Canceled plan · {plan.cancellationReason ?? "ไม่ระบุเหตุผล"} ·
                  ใช้อ้างอิงย้อนหลังเท่านั้น
                </div>
              ) : plan.status === PmAnnualPlanStatus.SUPERSEDED ? (
                <div className="rounded-2xl bg-slate-500/10 p-4 text-sm font-bold text-slate-700">
                  Superseded plan · ใช้อ้างอิงย้อนหลังเท่านั้น
                </div>
              ) : null}
              {canManage &&
              (plan.status === PmAnnualPlanStatus.DRAFT ||
                plan.status === PmAnnualPlanStatus.ACTIVE) ? (
                <PmSetupPanel task="settings"><div
                  className="mt-5 grid gap-4 border-t border-[var(--line)] pt-5 lg:grid-cols-2"
                  data-pm-plan-settings
                >
                  <PreserveListPositionForm
                    action={renamePlan}
                    className="grid gap-2"
                    storageKey={positionKey}
                    targetId="pm-setup-workspace"
                  >
                    <Hidden
                      scope={scope}
                      plan={plan}
                      view={view}
                      month={month}
                    />
                    <label className="grid gap-1 text-sm font-bold" data-form-field>
                      <span data-field-caption>ชื่อแผน</span>
                      <input
                        className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                        defaultValue={plan.name}
                        name="name"
                        required data-form-control placeholder=" "
                      />
                    </label>
                    <button className="min-h-11 rounded-xl border border-emerald-600 font-bold text-emerald-700">
                      บันทึกชื่อแผน
                    </button>
                  </PreserveListPositionForm>
                  {plan.status === PmAnnualPlanStatus.DRAFT ? (
                    <PreserveListPositionForm
                      action={resetSettings}
                      className="grid grid-cols-2 gap-2"
                      storageKey={positionKey}
                      targetId="pm-setup-workspace"
                    >
                      <Hidden
                        scope={scope}
                        plan={plan}
                        view={view}
                        month={month}
                      />
                      <label className="grid gap-1 text-sm font-bold" data-form-field>
                        <span data-field-caption>PM By</span>
                        <select
                          className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                          defaultValue={plan.pmBy}
                          name="pmBy" data-form-control
                        >
                          <option value="SYSTEM">System</option>
                          <option value="ZONE">Zone / Area</option>
                        </select>
                      </label>
                      <label className="grid gap-1 text-sm font-bold" data-form-field>
                        <span data-field-caption>Schedule Mode</span>
                        <select
                          className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                          defaultValue={plan.scheduleMode}
                          name="scheduleMode" data-form-control
                        >
                          <option value="MANUAL">Manual</option>
                          <option value="WEEKLY_PATTERN">Weekly Pattern</option>
                          <option value="MONTHLY_PATTERN">Monthly Pattern</option>
                        </select>
                      </label>
                      <input name="confirmedReset" type="hidden" value="yes" />
                      <ConfirmSubmitButton
                        className="col-span-2 min-h-11 rounded-xl border border-amber-500 font-bold text-amber-800"
                        message="การเปลี่ยน PM By หรือ Schedule Mode จะล้าง Pattern, ตาราง และ Note ใน Draft นี้ ยืนยันหรือไม่?"
                      >
                        ยืนยันเปลี่ยนและรีเซ็ต Draft
                      </ConfirmSubmitButton>
                    </PreserveListPositionForm>
                  ) : (
                    <div className="rounded-2xl bg-[var(--soft)] p-4 text-sm text-[var(--muted)]">
                      แผน Active ล็อก PM By และ Schedule Mode แล้ว
                      แต่ยังแก้ชื่อและตารางอนาคตที่ยังไม่ปล่อยงานได้
                    </div>
                  )}
                </div></PmSetupPanel>
              ) : null}{" "}
              {plan.scheduleMode === PmAnnualScheduleMode.WEEKLY_PATTERN &&
              canManage &&
              (plan.status === PmAnnualPlanStatus.DRAFT ||
                plan.status === PmAnnualPlanStatus.ACTIVE) ? (
                <PmSetupPanel task="pattern"><div
                  className="mt-5 border-t border-[var(--line)] pt-5"
                  data-pm-weekly-pattern
                >
                  <div className="flex items-center gap-2 text-slate-950">
                    <Settings2 size={19} />
                    <h2 className="text-lg font-extrabold">Weekly Pattern</h2>
                  </div>
                  <PreserveListPositionForm
                    action={savePattern}
                    className="mt-4 grid gap-3"
                    storageKey={positionKey}
                    targetId="pm-setup-workspace"
                  >
                    <Hidden
                      scope={scope}
                      plan={plan}
                      view={view}
                      month={month}
                    />
                    <input name="pmBy" type="hidden" value={plan.pmBy} />
                    <PmWeeklyPatternFields
                      key={`${plan.id}:${plan.patternCycleWeeks}:${plan.rotationAnchorDateKey}:${plan.weeklyPatterns
                        .map(
                          (row) =>
                            `${row.weekIndex}:${row.dayOfWeek}:${row.assetSystemId ?? row.zoneId}`,
                        )
                        .sort()
                        .join("|")}`}
                      weekdays={weekdays}
                      targets={targets.map((target) => ({
                        id: target.id,
                        label: targetLabel(target),
                        active: target.active,
                      }))}
                      patterns={plan.weeklyPatterns}
                      pmBy={plan.pmBy}
                      year={plan.year}
                      initialCycleWeeks={plan.patternCycleWeeks}
                      initialAnchorDateKey={plan.rotationAnchorDateKey}
                    />
                    <button className="min-h-11 rounded-xl bg-emerald-600 px-4 font-bold text-white">
                      บันทึก Pattern
                    </button>
                  </PreserveListPositionForm>
                  <PreserveListPositionForm
                    action={applyPattern}
                    className="mt-3"
                    storageKey={positionKey}
                    targetId="pm-setup-workspace"
                  >
                    <Hidden
                      scope={scope}
                      plan={plan}
                      view={view}
                      month={month}
                    />
                    <ConfirmSubmitButton
                      className="min-h-11 rounded-xl border border-emerald-600 px-4 font-bold text-emerald-700"
                      message="Apply Pattern จะเพิ่มเฉพาะรายการที่ยังไม่มี และเก็บ Override/รายการที่ปล่อยงานแล้วไว้ ยืนยันหรือไม่?"
                    >
                      Apply Pattern
                    </ConfirmSubmitButton>
                  </PreserveListPositionForm>
                </div></PmSetupPanel>
              ) : null}
            </>
          ) : null}
        </section>
        {plan ? (
          <>
            {canManage &&
            plan.status === PmAnnualPlanStatus.DRAFT &&
            plan.scheduleMode !== PmAnnualScheduleMode.MONTHLY_PATTERN ? (
              <PmSetupPanel task="settings"><PreserveListPositionForm
                action={resetSettings}
                className="mt-5 border-t border-[var(--line)] pt-5"
                storageKey={positionKey}
                targetId="pm-setup-workspace"
              >
                <Hidden scope={scope} plan={plan} view={view} month={month} />
                <input name="pmBy" type="hidden" value={plan.pmBy} />
                <input
                  name="scheduleMode"
                  type="hidden"
                  value="MONTHLY_PATTERN"
                />
                <input name="confirmedReset" type="hidden" value="yes" />
                <ConfirmSubmitButton
                  className="min-h-11 rounded-xl border border-amber-500 px-4 font-bold text-amber-800"
                  message="เปลี่ยน Draft เป็น Monthly Pattern และล้าง Planning Data เดิมหรือไม่?"
                >
                  เปลี่ยน Draft เป็น Monthly Pattern
                </ConfirmSubmitButton>
              </PreserveListPositionForm></PmSetupPanel>
            ) : null}
            {plan.scheduleMode === PmAnnualScheduleMode.MONTHLY_PATTERN &&
            canManage &&
            (plan.status === PmAnnualPlanStatus.DRAFT ||
              plan.status === PmAnnualPlanStatus.ACTIVE) ? (
              <PmSetupPanel task="pattern"><div
                className="dashboard-workspace-panel min-w-0"
                data-pm-monthly-pattern
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="pm-ui-title"><WorkspaceArtwork name="checklist" placement="icon" />Pattern ต้นแบบ</h2>
                    <p className="mt-1 text-sm text-[var(--muted)]">กำหนดงานประจำแต่ละสัปดาห์ของเดือน</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PmSetupTaskLink task="calendar">แก้เฉพาะเดือน</PmSetupTaskLink>
                    <button className="dashboard-workspace-control dashboard-workspace-control-primary" form="pm-monthly-pattern-save" type="submit">บันทึกต้นแบบ</button>
                  </div>
                </div>
                <div className="pm-pattern-preview-bar">
                  <span className="pm-ui-badge" data-tone={monthlyInSync ? "green" : "amber"}>{monthlyInSync ? "In Sync" : "Regeneration Required"}</span>
                  <PreserveListPositionForm
                    action={previewMonthlyPattern}
                    className="flex flex-wrap items-end gap-2"
                    storageKey={positionKey}
                    targetId="pm-setup-workspace"
                  >
                    <Hidden scope={scope} plan={plan} view={view} month={month} />
                    <label className="grid gap-1 text-sm font-semibold" data-form-field>
                      <span data-field-caption>Effective Start Date</span>
                      <input className="min-h-11 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                        defaultValue={monthlyEffectiveDate} min={getBangkokDateString()} name="effectiveDateKey" required type="date" data-form-control />
                    </label>
                    <button className="dashboard-workspace-control" type="submit">Preview Annual Plan</button>
                  </PreserveListPositionForm>
                </div>
                <PreserveListPositionForm
                  action={saveMonthlyPattern}
                  id="pm-monthly-pattern-save"
                  className="mt-4 grid gap-3"
                  storageKey={positionKey}
                  targetId="pm-setup-workspace"
                >
                  <Hidden scope={scope} plan={plan} view={view} month={month} />
                  <input name="pmBy" type="hidden" value={plan.pmBy} />
                  <PmMonthlyPatternBuilder
                    initialWeek5Rule={plan.monthlyWeek5Rule}
                    key={`${plan.id}:${plan.monthlyPatternVersion}`}
                    patterns={plan.monthlyPatterns}
                    pmBy={plan.pmBy}
                    targets={targets.map((target) => ({
                      id: target.id,
                      label: targetLabel(target),
                      active: target.active,
                    }))}
                    weeks={plan.monthlyWeeks}
                  />
                  {plan.status === PmAnnualPlanStatus.ACTIVE ? (
                    <label data-form-field>
                      <span data-field-caption>เหตุผลที่แก้ Active Pattern</span>
                      <input
                        className="min-h-11 rounded-xl border px-3"
                        name="reason"
                        placeholder="เหตุผลที่แก้ Active Pattern"
                        required data-form-control
                      />
                    </label>
                  ) : null}
                  <p className="text-sm text-slate-600">บันทึกต้นแบบ แล้ว Preview ก่อนสร้างลงปฏิทิน · หากแก้เฉพาะเดือน ให้เลือก “ปฏิทินและรายเดือน”</p>
                </PreserveListPositionForm>
                  {monthlyPreview?.length === 4 ? (
                    <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm">
                      <p className="font-extrabold">Diff Preview</p>
                      <p>
                        เพิ่ม {monthlyPreview[0]} · นำออก {monthlyPreview[1]} ·
                        คงเดิม {monthlyPreview[2]} · รวม {monthlyPreview[3]}
                      </p>
                      <PreserveListPositionForm
                        action={generateMonthlyPattern}
                        className="mt-3 grid gap-2"
                        storageKey={positionKey}
                        targetId="pm-setup-workspace"
                      >
                        <Hidden
                          scope={scope}
                          plan={plan}
                          view={view}
                          month={month}
                        />
                        <input
                          name="effectiveDateKey"
                          type="hidden"
                          value={monthlyEffectiveDate}
                        />
                        {plan.status === PmAnnualPlanStatus.ACTIVE ? (
                          <label data-form-field>
                            <span data-field-caption>เหตุผลที่ Regenerate Active Plan</span>
                            <input
                              className="min-h-10 rounded-lg border px-3"
                              name="reason"
                              placeholder="เหตุผลที่ Regenerate Active Plan"
                              required data-form-control
                            />
                          </label>
                        ) : null}
                        <ConfirmSubmitButton
                          className="min-h-11 rounded-xl bg-emerald-600 px-4 font-bold text-white"
                          message="ยืนยัน Generate Annual PM Plan ตาม Diff Preview นี้?"
                        >
                          Confirm Generate
                        </ConfirmSubmitButton>
                      </PreserveListPositionForm>
                    </div>
                  ) : null}
              </div></PmSetupPanel>
            ) : null}
            <PmSetupPanel task="calendar">
            <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-2xl bg-[var(--soft)] p-1">
                  <Link
                    className={`rounded-xl px-4 py-2 text-sm font-bold ${view === "year" ? "bg-emerald-600 text-white" : ""}`}
                    href={setupUrl(scope, {
                      year,
                      planId: plan.id,
                      view: "year",
                    })}
                  >
                    Year
                  </Link>
                  <Link
                    className={`rounded-xl px-4 py-2 text-sm font-bold ${view === "month" ? "bg-emerald-600 text-white" : ""}`}
                    href={setupUrl(scope, {
                      year,
                      planId: plan.id,
                      view: "month",
                      month,
                    })}
                  >
                    Month
                  </Link>
                  <Link
                    className={`rounded-xl px-4 py-2 text-sm font-bold ${view === "week" ? "bg-emerald-600 text-white" : ""}`}
                    href={setupUrl(scope, {
                      year,
                      planId: plan.id,
                      view: "week",
                      month,
                      date: selectedDate ?? getBangkokDateString(),
                    })}
                  >
                    Week
                  </Link>
                </div>
                {view === "month" ? (
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <Link
                      className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--line)]"
                      href={setupUrl(scope, {
                        year,
                        planId: plan.id,
                        view,
                        month: month === 1 ? 12 : month - 1,
                      })}
                    >
                      <ChevronLeft />
                    </Link>
                    <strong className="min-w-0 flex-1 text-center sm:min-w-40 sm:flex-none">
                      {monthNames[month - 1]} {year}
                    </strong>
                    <Link
                      className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--line)]"
                      href={setupUrl(scope, {
                        year,
                        planId: plan.id,
                        view,
                        month: month === 12 ? 1 : month + 1,
                      })}
                    >
                      <ChevronRight />
                    </Link>
                  </div>
                ) : null}
              </div>
              <form
                className="mt-4 grid gap-3 rounded-2xl bg-[var(--soft)] p-3 lg:grid-cols-[1fr_1fr_1fr_auto]"
                method="get"
              >
                <AdminScopeHiddenFields scope={scope} />
                <input name="year" type="hidden" value={year} />
                <input name="planId" type="hidden" value={plan.id} />
                <input name="view" type="hidden" value={view} />
                <input name="month" type="hidden" value={month} />
                <label data-form-field>
                  <span data-field-caption>ค้นหา System / Zone</span>
                  <input
                    className="min-h-11 rounded-xl border px-3"
                    defaultValue={query.q}
                    name="q"
                    placeholder="ค้นหา System / Zone" data-form-control
                  />
                </label>
                <label data-form-field>
                  <span data-field-caption>เป้าหมาย</span>
                  <select
                    className="min-h-11 rounded-xl border px-3"
                    defaultValue={query.target ?? ""}
                    name="target" data-form-control
                  >
                    <option value="">ทุกเป้าหมาย</option>
                    {targets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {targetLabel(target)}
                      </option>
                    ))}
                  </select>
                </label>
                <label data-form-field>
                  <span data-field-caption>สถานะ</span>
                  <select
                    className="min-h-11 rounded-xl border px-3"
                    defaultValue={query.status ?? ""}
                    name="status" data-form-control
                  >
                    <option value="">ทุกสถานะ</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="RELEASED">Released</option>
                    <option value="CANCELED">No-PM</option>
                  </select>
                </label>
                <button className="min-h-11 rounded-xl bg-emerald-600 px-4 font-bold text-white">
                  Filter
                </button>
              </form>{" "}
              {view === "year" ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {monthNames.map((name, index) => {
                    const summary = annualSummaries.get(index + 1) ?? {
                      pattern: 0,
                      custom: 0,
                      override: 0,
                      noPm: 0,
                    };
                    return (
                      <Link
                        className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-5 hover:border-emerald-500"
                        href={setupUrl(scope, {
                          year,
                          planId: plan.id,
                          view: "month",
                          month: index + 1,
                        })}
                        key={name}
                      >
                        <p className="font-extrabold">{name}</p>
                        <p className="mt-6 text-3xl font-black text-emerald-700">
                          {counts.get(index + 1) ?? 0}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          schedule entries
                        </p>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                          <span>Pattern {summary.pattern}</span>
                          <span>Custom {summary.custom}</span>
                          <span>Override {summary.override}</span>
                          <span>No-PM {summary.noPm}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : view === "week" ? (
                <WeekCalendar
                  focusDate={
                    selectedDate ??
                    `${year}-${String(month).padStart(2, "0")}-01`
                  }
                  planId={plan.id}
                  scope={scope}
                  rows={filteredSchedules}
                  calendarDays={calendarDays}
                  mainAssetCounts={mainAssetCounts}
                  positionKey={positionKey}
                />
              ) : (
                <MonthCalendar
                  year={year}
                  month={month}
                  planId={plan.id}
                  scope={scope}
                  rows={filteredSchedules}
                  calendarDays={calendarDays}
                  mainAssetCounts={mainAssetCounts}
                  positionKey={positionKey}
                />
              )}
              <Link className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-emerald-600 px-4 text-sm font-bold text-emerald-700" href={`/dashboardpm/calendar?organizationId=${encodeURIComponent(scope.organization.id)}&plantId=${encodeURIComponent(scope.plant.id)}&view=month&month=${year}-${String(month).padStart(2, "0")}&date=${year}-${String(month).padStart(2, "0")}-01`}>เปิดเดือนนี้ใน PM Calendar</Link>
            </section>
            {canManage && plan.scheduleMode === PmAnnualScheduleMode.MONTHLY_PATTERN && (plan.status === "DRAFT" || plan.status === "ACTIVE") ? (
              <section id="pm-month-weeks" className="mt-4 grid min-w-0 gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4" aria-label="แก้ไข PM เฉพาะ Week ของเดือน">
                <h2 className="text-lg font-extrabold">รายการราย Week · {monthNames[month - 1]} {year}</h2>
                <p className="text-sm text-[var(--muted)]">เพิ่ม ลด เปลี่ยนเป้าหมายหรือวันได้โดยตรง มีผลเฉพาะ Week ของเดือนนี้ ไม่เปลี่ยน Pattern ต้นแบบ</p>
                <div className="grid min-w-0 gap-3 xl:grid-cols-2">
                  {[1, 2, 3, 4, 5].map(weekNumber => {
                    const dates = new Set(pmMonthWeekDates(year, month, weekNumber).map(day => day.date));
                    const rows = plan.schedules.filter(row => dates.has(row.scheduleDateKey));
                    const revision = pmMonthWeekRevision(rows);
                    return <PmMonthWeekEditor key={`${plan.id}:${month}:${weekNumber}:${revision}`} action={saveMonthWeek}
                      year={year} month={month} weekNumber={weekNumber} revision={revision} open={query.editWeek === String(weekNumber)}
                      today={getBangkokDateString()} effectiveDate={plan.effectiveDateKey} active={plan.status === "ACTIVE"} positionKey={positionKey}
                      hidden={{ organizationId: scope.organization.id, plantId: scope.plant.id, planId: plan.id, year: String(year), month: String(month), view, q: query.q ?? "", target: query.target ?? "", status: query.status ?? "" }}
                      targets={targets.map(target => ({ id: target.id, label: targetLabel(target), active: target.active }))}
                      rows={rows.filter(row => row.status === "SCHEDULED" || row.status === "RELEASED").map(row => ({ id: row.id, scheduleDateKey: row.scheduleDateKey, targetId: row.assetSystemId ?? row.zoneId ?? "", label: row.assetSystem?.nameTh ?? row.zone?.name ?? "", source: row.source,
                        locked: Boolean(row.releasedAt) || row.status === "RELEASED" || (plan.status === "ACTIVE" && row.scheduleDateKey < getBangkokDateString()) }))} />;
                  })}
                </div>
              </section>
            ) : null}
            </PmSetupPanel>
            {canManage &&
            (plan.status === PmAnnualPlanStatus.DRAFT ||
              plan.status === PmAnnualPlanStatus.ACTIVE) ? (
              <PmSetupPanel task="settings"><section className="grid gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 lg:grid-cols-3">
                {plan.status === PmAnnualPlanStatus.DRAFT ? (
                  <PreserveListPositionForm
                    action={activatePlan}
                    className="grid gap-2"
                    storageKey={positionKey}
                    targetId="pm-setup-workspace"
                  >
                    <Hidden
                      scope={scope}
                      plan={plan}
                      view={view}
                      month={month}
                    />
                    <label data-form-field>
                      <span data-field-caption>วันที่มีผล</span>
                      <input
                        className="min-h-11 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                        defaultValue={
                          year === Number(getBangkokDateString().slice(0, 4))
                            ? getBangkokDateString()
                            : `${year}-01-01`
                        }
                        name="effectiveDateKey"
                        type="date" data-form-control
                      />
                    </label>
                    <ConfirmSubmitButton
                      className="min-h-11 rounded-xl bg-emerald-600 px-4 font-bold text-white"
                      message="ยืนยันเปิดใช้งานแผนนี้? ถ้ามี Active plan ปีเดียวกัน แผนเดิมจะเป็น Superseded"
                    >
                      Activate Plan
                    </ConfirmSubmitButton>
                  </PreserveListPositionForm>
                ) : plan.status === PmAnnualPlanStatus.ACTIVE ? (
                  <div className="rounded-2xl bg-emerald-500/10 p-4 text-sm font-bold text-emerald-800">
                    Active plan ใช้งานอยู่
                  </div>
                ) : plan.status === PmAnnualPlanStatus.CANCELED ? (
                  <div className="rounded-2xl bg-red-500/10 p-4 text-sm font-bold text-red-800">
                    Canceled plan · {plan.cancellationReason ?? "ไม่ระบุเหตุผล"}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-500/10 p-4 text-sm font-bold text-slate-700">
                    Superseded plan · ใช้อ้างอิงย้อนหลังเท่านั้น
                  </div>
                )}
                <PmAnnualRangeCancel
                  action={cancelRange}
                  month={month}
                  organizationId={scope.organization.id}
                  planId={plan.id}
                  plantId={scope.plant.id}
                  schedules={plan.schedules
                    .filter(
                      (row) => row.status === "SCHEDULED" && !row.releasedAt,
                    )
                    .map((row) => ({
                      id: row.id,
                      scheduleDateKey: row.scheduleDateKey,
                      label:
                        row.assetSystem?.nameTh ?? row.zone?.name ?? row.id,
                    }))}
                  storageKey={positionKey}
                  view={view}
                  year={plan.year}
                />
                <PreserveListPositionForm
                  action={
                    plan.status === PmAnnualPlanStatus.DRAFT
                      ? deletePlan
                      : cancelPlan
                  }
                  className="grid gap-2"
                  storageKey={positionKey}
                  targetId="pm-setup-workspace"
                >
                  <Hidden scope={scope} plan={plan} view={view} month={month} />
                  {plan.status !== PmAnnualPlanStatus.DRAFT ? (
                    <label data-form-field>
                      <span data-field-caption>เหตุผลยกเลิกแผน</span>
                      <input
                        className="min-h-11 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3"
                        name="reason"
                        placeholder="เหตุผลยกเลิกแผน"
                        required data-form-control
                      />
                    </label>
                  ) : null}
                  <ConfirmSubmitButton
                    className="min-h-11 rounded-xl border border-red-500 px-4 font-bold text-red-700"
                    message={
                      plan.status === PmAnnualPlanStatus.DRAFT
                        ? "ลบ Draft นี้หรือไม่?"
                        : "ยกเลิก Annual PM Plan นี้หรือไม่?"
                    }
                  >
                    {plan.status === PmAnnualPlanStatus.DRAFT
                      ? "Delete Draft"
                      : "Cancel Plan"}
                  </ConfirmSubmitButton>
                </PreserveListPositionForm>
              </section></PmSetupPanel>
            ) : null}
          </>
        ) : null}
        </PmSetupWorkspace>
      </main>
      {plan && selectedDate ? (
        <>
          <PreserveListPositionLink
            aria-label="ปิดแถบแก้ไขรายวัน"
            className="fixed inset-0 z-[80] bg-slate-950/30 backdrop-blur-sm"
            href={setupUrl(scope, { year, planId: plan.id, view, month })}
            storageKey={positionKey}
            targetId={`pm-day-${selectedDate}`}
          />
          <aside
            aria-modal="true"
            className="fixed inset-y-0 right-0 z-[90] flex w-full max-w-xl flex-col border-l border-slate-200 bg-white text-slate-900 shadow-2xl"
            role="dialog"
          >
            <header className="flex items-start justify-between border-b p-5">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-700">
                  Daily PM Setup
                </p>
                <h2 className="mt-1 text-2xl font-extrabold">{selectedDate}</h2>
              </div>
              <Link
                className="grid size-11 place-items-center rounded-xl border"
                href={setupUrl(scope, { year, planId: plan.id, view, month })}
              >
                <X />
              </Link>
            </header>
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {canManage ? (
                <PreserveListPositionForm
                  action={addSchedule}
                  className="grid gap-3 rounded-2xl border p-4"
                  storageKey={positionKey}
                  targetId={`pm-day-${selectedDate}`}
                >
                  <Hidden
                    scope={scope}
                    plan={plan}
                    view={view}
                    month={month}
                    date={selectedDate}
                  />
                  <input name="pmBy" type="hidden" value={plan.pmBy} />
                  <label className="grid gap-1 text-sm font-bold" data-form-field>
                    <span data-field-caption>เพิ่ม {plan.pmBy === PmAnnualBy.SYSTEM ? "System" : "Zone / Area"}</span>
                    <select
                      className="min-h-12 rounded-xl border bg-slate-50 px-3"
                      name="targetId"
                      required data-form-control
                    >
                      <option value="">เลือกรายการ</option>
                      {targets
                        .filter((t) => t.active)
                        .map((target) => (
                          <option key={target.id} value={target.id}>
                            {targetLabel(target)}
                          </option>
                        ))}
                    </select>
                  </label>
                  {plan.scheduleMode === PmAnnualScheduleMode.MONTHLY_PATTERN &&
                  plan.status === "ACTIVE" ? (
                    <label className="grid gap-1 text-sm font-bold" data-form-field>
                      <span data-field-caption>เหตุผล Custom Assignment</span>
                      <input
                        className="min-h-12 rounded-xl border bg-slate-50 px-3"
                        name="reason"
                        placeholder="ระบุเหตุผลที่เพิ่มรายการนอก Pattern"
                        required data-form-control
                      />
                    </label>
                  ) : null}
                  <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 font-bold text-white">
                    <Plus size={17} />
                    เพิ่มรายการ
                  </button>
                </PreserveListPositionForm>
              ) : null}
              <section className="space-y-3">
                <h3 className="font-extrabold">
                  รายการประจำวัน ({selectedRows.length})
                </h3>
                {selectedRows.map((row) => (
                  <article
                    className={`rounded-2xl border p-4 ${row.status === "CANCELED" ? "border-amber-300 bg-amber-50" : ""}`}
                    key={row.id}
                  >
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(13rem,auto)]">
                      <div className="min-w-0">
                        <p className="break-words font-bold">
                          {row.assetSystem?.nameTh ?? row.zone?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {row.source} · {row.status}
                        </p>
                        {row.reason ? (
                          <p className="mt-2 break-words text-sm text-amber-800">
                            {row.reason}
                          </p>
                        ) : null}
                      </div>
                      {canManage && row.status === "SCHEDULED" ? (
                        <div className="grid min-w-0 gap-2">
                          <PreserveListPositionForm
                            action={moveScheduleDate}
                            className="grid gap-2 rounded-xl bg-blue-50 p-2"
                            storageKey={positionKey}
                            targetId={`pm-day-${selectedDate}`}
                          >
                            <Hidden
                              scope={scope}
                              plan={plan}
                              view={view}
                              month={month}
                              date={selectedDate}
                            />
                            <input
                              name="scheduleId"
                              type="hidden"
                              value={row.id}
                            />
                            <label data-form-field className="min-w-0">
                              <span data-field-caption>วันที่ปลายทาง</span>
                              <input
                                className="min-h-10 min-w-0 rounded-lg border px-2 text-sm"
                                min={getBangkokDateString()}
                                name="destinationDateKey"
                                required
                                type="date" data-form-control
                              />
                            </label>
                            <label data-form-field className="min-w-0">
                              <span data-field-caption>เหตุผลที่ย้ายวัน</span>
                              <input
                                className="min-h-10 min-w-0 rounded-lg border px-2 text-sm"
                                name="reason"
                                placeholder="เหตุผลที่ย้ายวัน"
                                required data-form-control
                              />
                            </label>
                            <ConfirmSubmitButton
                              className="min-h-10 rounded-lg border border-blue-500 px-3 text-sm font-bold text-blue-700"
                              message="ยืนยันย้ายกำหนดการ PM รายการนี้?"
                            >
                              Move date
                            </ConfirmSubmitButton>
                          </PreserveListPositionForm>
                          <PreserveListPositionForm
                            action={changeSchedule}
                            className="grid gap-2 rounded-xl bg-slate-50 p-2"
                            storageKey={positionKey}
                            targetId={`pm-day-${selectedDate}`}
                          >
                            <Hidden
                              scope={scope}
                              plan={plan}
                              view={view}
                              month={month}
                              date={selectedDate}
                            />
                            <input
                              name="scheduleId"
                              type="hidden"
                              value={row.id}
                            />
                            <input
                              name="pmBy"
                              type="hidden"
                              value={plan.pmBy}
                            />
                            <label data-form-field className="min-w-0">
                              <span data-field-caption>รายการเป้าหมาย</span>
                              <select
                                className="min-h-10 min-w-0 rounded-lg border px-2 text-sm"
                                name="targetId"
                                required data-form-control
                              >
                                <option value="">เปลี่ยนเป็น...</option>
                                {targets
                                  .filter(
                                    (t) =>
                                      t.active &&
                                      t.id !== (row.assetSystemId ?? row.zoneId),
                                  )
                                  .map((target) => (
                                    <option key={target.id} value={target.id}>
                                      {targetLabel(target)}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <label data-form-field className="min-w-0">
                              <span data-field-caption>เหตุผลที่เปลี่ยน</span>
                              <input
                                className="min-h-10 min-w-0 rounded-lg border px-2 text-sm"
                                name="reason"
                                placeholder="เหตุผลที่เปลี่ยน"
                                required data-form-control
                              />
                            </label>
                            <ConfirmSubmitButton
                              className="min-h-10 rounded-lg border border-blue-400 px-3 text-sm font-bold text-blue-700"
                              message="ยืนยันเปลี่ยนเป้าหมาย PM รายการนี้?"
                            >
                              Change
                            </ConfirmSubmitButton>
                          </PreserveListPositionForm>
                          <PreserveListPositionForm
                            action={cancelSchedule}
                            className="grid gap-2"
                            storageKey={positionKey}
                            targetId={`pm-day-${selectedDate}`}
                          >
                            <Hidden
                              scope={scope}
                              plan={plan}
                              view={view}
                              month={month}
                              date={selectedDate}
                            />
                            <input
                              name="scheduleId"
                              type="hidden"
                              value={row.id}
                            />
                            <label data-form-field className="min-w-0">
                              <span data-field-caption>เหตุผล No-PM</span>
                              <input
                                className="min-h-10 min-w-0 rounded-lg border px-2 text-sm"
                                name="reason"
                                placeholder="เหตุผล No-PM"
                                required data-form-control
                              />
                            </label>
                            <ConfirmSubmitButton
                              className="min-h-10 rounded-lg border border-red-400 px-3 text-sm font-bold text-red-700"
                              message="ยืนยันเปลี่ยนรายการนี้เป็น No-PM?"
                            >
                              No-PM
                            </ConfirmSubmitButton>
                          </PreserveListPositionForm>
                        </div>
                      ) : null}
                    </div>
                  </article>
                ))}
                {!selectedRows.length ? (
                  <p className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">
                    ยังไม่มีรายการ PM ในวันนี้
                  </p>
                ) : null}
              </section>
              {canManage ? (
                <PreserveListPositionForm
                  action={saveNote}
                  className="grid gap-2"
                  storageKey={positionKey}
                  targetId={`pm-day-${selectedDate}`}
                >
                  <Hidden
                    scope={scope}
                    plan={plan}
                    view={view}
                    month={month}
                    date={selectedDate}
                  />
                  <label className="grid gap-1 text-sm font-bold" data-form-field>
                    <span data-field-caption>Daily Note</span>
                    <textarea
                      className="min-h-28 rounded-xl border bg-slate-50 p-3"
                      defaultValue={selectedNote}
                      name="note" data-form-control placeholder=" "
                    />
                  </label>
                  <button className="min-h-11 rounded-xl border border-emerald-600 font-bold text-emerald-700">
                    บันทึก Note
                  </button>
                </PreserveListPositionForm>
              ) : null}
            </div>
          </aside>
        </>
      ) : null}
    </div>
  );
}
function Hidden({
  scope,
  plan,
  view,
  month,
  date,
}: {
  scope: { organization: { id: string }; plant: { id: string } };
  plan: { id: string; year: number };
  view: string;
  month: number;
  date?: string;
}) {
  return (
    <>
      <AdminScopeHiddenFields scope={scope as never} />
      <PmSetupWorkspaceField />
      <input name="planId" type="hidden" value={plan.id} />
      <input name="year" type="hidden" value={plan.year} />
      <input name="view" type="hidden" value={view} />
      <input name="month" type="hidden" value={month} />
      {date ? <input name="date" type="hidden" value={date} /> : null}
    </>
  );
}
function targetLabel(target: {
  id: string;
  active: boolean;
  code?: string;
  nameTh?: string;
  name?: string;
}) {
  return `${target.code ? `${target.code} · ` : ""}${target.nameTh ?? target.name ?? target.id}${target.active ? "" : " · Inactive"}`;
}
type CalendarMarker = {
  id: string;
  dateKey: string;
  type: string;
  title: string;
};
type SetupScheduleRow = {
  id: string;
  scheduleDateKey: string;
  status: string;
  source: string;
  overrideAction: string | null;
  assetSystemId: string | null;
  zoneId: string | null;
  assetSystem?: { nameTh: string } | null;
  zone?: { name: string } | null;
};

function shiftDate(dateKey: string, days: number) {
  const date = new Date(dateKey + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function weekStart(dateKey: string) {
  return shiftDate(dateKey, -new Date(dateKey + "T00:00:00Z").getUTCDay());
}

function scheduleLabel(row: SetupScheduleRow) {
  const target = row.assetSystem?.nameTh ?? row.zone?.name ?? row.id;
  return row.source === "OVERRIDE"
    ? `${target} · ${row.overrideAction === "ADD" ? "Custom" : "Override"}`
    : target;
}

function MonthCalendar({
  year,
  month,
  planId,
  scope,
  rows,
  calendarDays,
  mainAssetCounts,
  positionKey,
}: {
  year: number;
  month: number;
  planId: string;
  scope: { organization: { id: string }; plant: { id: string } };
  rows: SetupScheduleRow[];
  calendarDays: CalendarMarker[];
  mainAssetCounts: Record<string, number>;
  positionKey: string;
}) {
  const monthKey = year + "-" + String(month).padStart(2, "0");
  const dates = pmMonthGrid(monthKey);
  const today = getBangkokDateString();
  const byDate = new Map<string, SetupScheduleRow[]>();
  for (const row of rows) {
    const items = byDate.get(row.scheduleDateKey) ?? [];
    items.push(row);
    byDate.set(row.scheduleDateKey, items);
  }
  return (
    <div className="mt-5">
      <div className="hidden grid-cols-7 gap-3 px-1 lg:grid" role="row">
        {calendarWeekdays.map((day) => (
          <span
            className="rounded-full border border-[var(--line)] bg-[var(--surface-raised)] px-3 py-3 text-center text-sm font-black text-[var(--ink)] shadow-sm xl:text-base"
            key={day}
            role="columnheader"
          >
            {day}
          </span>
        ))}
      </div>
      <div
        aria-label={`PM Setup ${monthKey}`}
        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7"
        role="grid"
      >
        {dates.map((date, index) => {
          const outside = date.slice(0, 7) !== monthKey;
          const isToday = date === today;
          const dayRows = byDate.get(date) ?? [];
          const visibleRows = dayRows.slice(0, 2);
          const overflowCount = Math.max(
            0,
            dayRows.length - visibleRows.length,
          );
          const markers = calendarDays.filter((item) => item.dateKey === date);
          return (
            <PreserveListPositionLink
              aria-current={isToday ? "date" : undefined}
              aria-label={`${date} ${dayRows.length} รายการ PM`}
              className={[
                "group min-w-0 overflow-visible rounded-[1.75rem] border p-3.5 text-left transition duration-200 ease-out hover:shadow-[var(--card-hover-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] motion-reduce:transform-none lg:h-[156px]",
                outside
                  ? "hidden border-[var(--line)] bg-[var(--soft)]/45 opacity-55 lg:block"
                  : weekdayCardTones[index % 7],
                isToday
                  ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/15"
                  : "",
              ].join(" ")}
              data-pm-setup-day-card
              href={setupUrl(scope, {
                year,
                planId,
                view: "month",
                month,
                date,
              })}
              id={"pm-day-" + date}
              key={date}
              role="gridcell"
              storageKey={positionKey}
              targetId={"pm-day-" + date}
            >
              <span className="flex h-full min-h-0 flex-col">
                <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_3.5rem] items-start gap-2">
                  <span className="grid min-h-[4.75rem] min-w-0 content-start gap-1.5 overflow-visible">
                    {visibleRows.map((row) => {
                      const targetId =
                        row.assetSystemId ?? row.zoneId ?? row.id;
                      return (
                        <span
                          className="flex min-h-8 min-w-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-black transition duration-200 group-hover:brightness-[1.03]"
                          key={row.id}
                          style={pmTargetColor(targetId)}
                          title={scheduleLabel(row)}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {scheduleLabel(row)}
                          </span>
                          <span
                            aria-label={
                              "Main Assets " + (mainAssetCounts[targetId] ?? 0)
                            }
                            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/65 text-[9px] font-black"
                          >
                            {mainAssetCounts[targetId] ?? 0}
                          </span>
                        </span>
                      );
                    })}
                    {overflowCount ? (
                      <span className="w-fit rounded-full bg-white/45 px-2 py-0.5 text-[9px] font-black opacity-70">
                        +{overflowCount} รายการ
                      </span>
                    ) : null}
                    {!outside && !dayRows.length ? (
                      <span className="flex min-h-[4.75rem] items-center justify-center gap-1.5 rounded-[1.35rem] border border-dashed border-current/20 bg-white/30 px-2 text-center text-[10px] font-bold opacity-70">
                        <Plus aria-hidden="true" size={14} />
                        เลือกวันเพื่อวางแผน
                      </span>
                    ) : null}
                  </span>
                  <span className="grid size-14 shrink-0 place-items-center rounded-full border border-white/80 bg-white/85 text-2xl font-black text-slate-950 shadow-sm transition duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:shadow-md">
                    {Number(date.slice(-2))}
                  </span>
                </span>
                {markers.length ? (
                  <span className="mt-auto flex min-w-0 items-center gap-1.5 pt-1.5">
                    <span
                      className={
                        "min-w-0 flex-1 truncate rounded-full px-2 py-1 text-[9px] font-black " +
                        (markers[0].type === "SHUTDOWN"
                          ? "bg-red-100/85 text-red-800"
                          : "bg-amber-100/85 text-amber-800")
                      }
                    >
                      {markers[0].title}
                    </span>
                    {markers.length > 1 ? (
                      <span className="shrink-0 text-[9px] font-black opacity-65">
                        +{markers.length - 1}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </span>
            </PreserveListPositionLink>
          );
        })}
      </div>
    </div>
  );
}

function WeekCalendar({
  focusDate,
  planId,
  scope,
  rows,
  calendarDays,
  mainAssetCounts,
  positionKey,
}: {
  focusDate: string;
  planId: string;
  scope: { organization: { id: string }; plant: { id: string } };
  rows: SetupScheduleRow[];
  calendarDays: CalendarMarker[];
  mainAssetCounts: Record<string, number>;
  positionKey: string;
}) {
  const start = weekStart(focusDate);
  const dates = Array.from({ length: 7 }, (_, index) =>
    shiftDate(start, index),
  );
  const days = dates.map((date, index) => ({
    date,
    weekday: weekdays[index],
    href: setupUrl(scope, {
      year: Number(date.slice(0, 4)),
      planId,
      view: "week",
      month: Number(date.slice(5, 7)),
      date,
    }),
    markers: calendarDays.filter((item) => item.dateKey === date),
    items: rows
      .filter((row) => row.scheduleDateKey === date)
      .map((row) => ({
        id: row.id,
        label: scheduleLabel(row),
        status: row.status,
        color: pmTargetColor(row.assetSystemId ?? row.zoneId ?? row.id),
        mainAssetCount:
          mainAssetCounts[row.assetSystemId ?? row.zoneId ?? row.id] ?? 0,
      })),
  }));
  return (
    <PmAnnualWeekBoard
      action={moveScheduleDate}
      days={days}
      hidden={{
        organizationId: scope.organization.id,
        plantId: scope.plant.id,
        planId,
        year: Number(focusDate.slice(0, 4)),
        month: Number(focusDate.slice(5, 7)),
      }}
      positionKey={positionKey}
    />
  );
}
