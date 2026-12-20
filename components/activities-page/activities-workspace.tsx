import { DashboardHeading, DashboardScopeControl } from "../dashboard-workspace";
import { AdminSiteScopeSelector } from "../admin-site-scope-selector";
import { activityCloseHref } from "../../modules/activities/activity-page-model";
import type { ActivityPageData, ActivityPageQuery, ActivityScope } from "../../modules/activities/activity-types";
import { ActivityActionDrawer } from "./activity-action-drawer";
import { ActivityBoardView, ActivityViewToggle } from "./activity-board";

export function ActivitiesWorkspace({ data, query, scope }: {
  data: ActivityPageData;
  query: ActivityPageQuery;
  scope: ActivityScope;
}) {
  const { actor, activityView, activityBoardFilters, combinedActivities, filteredBoardActivities, selectedItem, totalActivities } = data;

  return (
    <div className="powercare-dashboard my-activities">
      <DashboardHeading
        artwork="checklist"
        title="กิจกรรมของฉัน"
        detail={scope.plant.name}
        scopeControl={scope.canSelectOrganization || scope.canSelectPlant ? (
          <DashboardScopeControl artwork="assets">
            <AdminSiteScopeSelector
              action="/activities"
              scope={scope}
              title="ไซต์สำหรับกิจกรรม"
              description="เลือกไซต์สำหรับดูงานที่ต้องดำเนินการ"
              unframed
            />
          </DashboardScopeControl>
        ) : undefined}
      />

      {query.storeSaved ? <p className="my-activities-notice" role="status">บันทึกกิจกรรม Store เรียบร้อยแล้ว</p> : null}
      {query.storeError ? <p className="my-activities-notice" data-error role="alert">ดำเนินการ Store ไม่สำเร็จ: {query.storeError}</p> : null}

      <section className="dashboard-workspace-panel my-activities-panel" aria-labelledby="my-activities-title">
        <header className="my-activities-panel-header">
          <div>
            <h2 id="my-activities-title">งานที่ต้องดำเนินการ</h2>
            <span>{totalActivities} งาน</span>
          </div>
          <ActivityViewToggle activeView={activityView} filters={activityBoardFilters} scope={scope} />
        </header>
        <ActivityBoardView
          allItems={combinedActivities}
          filters={activityBoardFilters}
          items={filteredBoardActivities}
          scope={scope}
          selectedKey={selectedItem?.key}
          view={activityView}
        />
      </section>

      {selectedItem ? (
        <ActivityActionDrawer
          actor={actor}
          closeHref={activityCloseHref(scope, activityBoardFilters, activityView)}
          item={selectedItem}
          scope={scope}
        />
      ) : null}
    </div>
  );
}
