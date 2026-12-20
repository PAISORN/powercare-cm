import { db } from "../../lib/db";
import { bangkokDayWindow, getBangkokDateString } from "../../lib/date-time/bangkok-time";
import {
  getActiveCategoriesForPlantScope,
  getActiveClaimantsForReportScope,
  getActiveZonesForReportScope,
} from "../../lib/query-cache";
import type { requireUser } from "../../lib/session";
import { canUseUserPermission, PermissionKey } from "../auth/site-admin-permissions";
import { hasExplicitCmDateFilter } from "../filters/cm-date-filter";
import {
  getUnreadSummary,
  getUnreadWorkIds,
} from "../notifications/notification-service";
import { buildUserOperationalScope } from "../organization/user-plant-scope";
import { WorkStatus, type Actor } from "./cm-work-types";
import {
  buildWorkListHref,
  buildWorkWhere,
  normalizePage,
  normalizeWorkFilters,
  orderWorkListRows,
  safeParseDateFilter,
  WORK_LIST_PAGE_SIZE,
  type WorkSearchParams,
} from "./work-list-query";
import { previousWorkStatusCounts } from "./work-list-status-comparison";

type AuthenticatedUser = Awaited<ReturnType<typeof requireUser>>;

export async function loadWorkListPageData(
  user: AuthenticatedUser,
  rawFilters: WorkSearchParams,
) {
  const filters = normalizeWorkFilters(rawFilters);
  const hasExplicitDateFilter = hasExplicitCmDateFilter(filters);
  const dateFilter = safeParseDateFilter(filters, hasExplicitDateFilter);
  const scope = buildUserOperationalScope(user);
  const where = buildWorkWhere(filters, dateFilter, scope);
  const statusSummaryWhere = buildWorkWhere(
    { ...filters, status: undefined, statusGroup: undefined },
    dateFilter,
    scope,
  );
  const requestedPage = normalizePage(filters.page);
  const actor: Actor = {
    id: user.id,
    role: user.role as Actor["role"],
    categoryId: user.categoryId,
    categoryIds: user.categories.map((category) => category.categoryId),
    plantId: user.plantId,
    siteAdminPermissions: user.siteAdminPermissions,
  };
  const returnTo = buildWorkListHref(filters);
  const canEditWorkRequest = canUseUserPermission(
    user,
    PermissionKey.EDIT_WORK_REQUEST,
  );
  const todayStart = bangkokDayWindow(getBangkokDateString()).start;
  const todayHistory = { changedAt: { gte: todayStart } };
  const currentStatusCounts = db.cmWork.groupBy({
    by: ["status"],
    where: statusSummaryWhere,
    _count: { _all: true },
  });

  const [{ works, total, currentPage, totalPages }, categories, zones, claimants, [byStatus, dailyChanges], unreadSummary] =
    await Promise.all([
      loadOrderedWorkPage(where, requestedPage),
      getActiveCategoriesForPlantScope(
        scope.plantId,
        scope.organizationId ?? user.organizationId,
      ),
      getActiveZonesForReportScope(scope),
      getActiveClaimantsForReportScope(scope),
      db.$transaction([
        currentStatusCounts,
        db.cmWork.findMany({
          where: {
            AND: [statusSummaryWhere, {
              OR: [{ createdAt: { gte: todayStart } }, { statusHistory: { some: todayHistory } }],
            }],
          },
          select: {
            status: true,
            createdAt: true,
            statusHistory: {
              where: todayHistory,
              orderBy: [{ changedAt: "asc" }, { id: "asc" }],
              take: 1,
              select: { fromStatus: true },
            },
          },
        }),
      ], { isolationLevel: "Serializable" }),
      getUnreadSummary(user.id, scope),
    ]);

  const unreadWorkIds = await getUnreadWorkIds(
    user.id,
    works.map((work) => work.id),
    scope,
  );
  const editWork =
    canEditWorkRequest && filters.editWorkId
      ? (works.find((work) => work.id === filters.editWorkId) ?? null)
      : null;
  const [editCategories, editZones, editAssets] = editWork?.plantId
    ? await Promise.all([
        db.category.findMany({
          where: {
            active: true,
            AND: [
              {
                OR: [
                  { organizationId: editWork.organizationId },
                  { organizationId: null },
                ],
              },
              {
                OR: [
                  { plantId: editWork.plantId },
                  { plantId: null },
                ],
              },
            ],
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        db.zone.findMany({
          where: {
            active: true,
            OR: [{ plantId: editWork.plantId }, { plantId: null }],
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        db.asset.findMany({
          where: {
            registrationStatus: "ACTIVE",
            plantId: editWork.plantId,
          },
          select: {
            id: true,
            code: true,
            nameEn: true,
            nameTh: true,
            zoneId: true,
          },
          orderBy: [{ code: "asc" }, { nameTh: "asc" }],
        }),
      ])
    : [[], [], []];

  const statusCountByKey = new Map(byStatus.map((row) => [row.status as WorkStatus, row._count._all]));

  return {
    actor,
    filters,
    hasExplicitDateFilter,
    returnTo,
    workListPositionKey: `work:${returnTo}`,
    canEditWorkRequest,
    works,
    total,
    categories,
    zones,
    claimants,
    unreadSummary,
    unreadWorkIds,
    editWork,
    editCategories,
    editZones,
    editAssets,
    statusCountByKey,
    previousStatusCountByKey: previousWorkStatusCounts(statusCountByKey, dailyChanges, todayStart),
    totalPages,
    currentPage,
  };
}

async function loadOrderedWorkPage(
  where: ReturnType<typeof buildWorkWhere>,
  requestedPage: number,
) {
  return db.$transaction(async (tx) => {
    // Order across all matches before loading the details for a single page.
    const candidates = await tx.cmWork.findMany({
      where,
      select: {
        id: true,
        status: true,
        createdAt: true,
        claimedAt: true,
        inProgressAt: true,
        waitingToCloseAt: true,
        closedAt: true,
        canceledAt: true,
        statusHistory: {
          orderBy: { changedAt: "desc" },
          take: 1,
          select: { changedAt: true },
        },
        auditEvents: {
          where: { entityType: "CmWork", action: "UPDATE_WORK_REQUEST" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
    const total = candidates.length;
    const totalPages = Math.max(1, Math.ceil(total / WORK_LIST_PAGE_SIZE));
    const currentPage = Math.min(requestedPage, totalPages);
    const start = (currentPage - 1) * WORK_LIST_PAGE_SIZE;
    const page = orderWorkListRows(candidates).slice(start, start + WORK_LIST_PAGE_SIZE);
    const records = page.length ? await tx.cmWork.findMany({
      where: { id: { in: page.map(({ id }) => id) } },
      include: {
        category: true,
        zone: true,
        claimant: { include: { profilePhoto: true } },
      },
    }) : [];
    const recordsById = new Map(records.map((work) => [work.id, work]));
    const works = page.flatMap(({ id, listDate }) => {
      const work = recordsById.get(id);
      return work ? [{ ...work, listDate }] : [];
    });

    return { works, total, currentPage, totalPages };
  }, { isolationLevel: "Serializable" });
}

export type WorkListPageData = Awaited<
  ReturnType<typeof loadWorkListPageData>
>;
