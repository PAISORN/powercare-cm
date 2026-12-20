import type { WorkspaceArtworkName } from "./workspace-artwork";
import Link from "next/link";
import { DashboardHeading, DashboardMetricBody, DashboardScopeControl } from "./dashboard-workspace";
import {
  CirclePlus,
  Download,
  FolderTree,
  List,
  Search,
  Settings2,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { AdminSiteScopeSelector } from "./admin-site-scope-selector";
import { assetLevelLabel } from "./asset-hierarchy";
import { AssetListTable } from "./asset-list-table";
import { AssetTreeWorkspace } from "./asset-tree-workspace";
import { AutoSubmitSelect } from "./auto-submit-select";
import {
  PreserveListPositionForm,
  RestoreListPosition,
} from "./preserve-list-position";
import { resolveAssetScope } from "../modules/assets/asset-scope";
import type { AssetListPageData } from "../modules/assets/asset-list-page-data";
import type { AssetListPageModel } from "../modules/assets/asset-list-page-model";
import {
  assetViewUrl,
  isAssetHierarchyView,
  type AssetListQuery,
} from "../modules/assets/asset-list-query";
import { assetStatusLabel } from "../modules/assets/asset-service";
import {
  createTreeAsset,
  deleteTreeAsset,
  editTreeAsset,
} from "../app/assets/actions";
export function AssetRegistryPage({
  query,
  scope,
  data,
  model,
  permissions,
}: {
  query: AssetListQuery;
  scope: Awaited<ReturnType<typeof resolveAssetScope>>;
  data: AssetListPageData;
  model: AssetListPageModel;
  permissions: {
    canManageAssets: boolean;
    canManageAssetMasters: boolean;
    canRecodeAssets: boolean;
  };
}) {
  const {
    assets: shown,
    assetClasses,
    families,
    zones,
    total,
    underRepair,
    critical,
    systems,
    types,
    filteredTotal,
  } = data;
  const { listUrl, treeSystems, reviewItems } = model;
  const hierarchy = isAssetHierarchyView(query);
  return (
    <div className="module-workspace">
      <RestoreListPosition storageKey="assets" enabled />
      <DashboardHeading
        artwork="assets"
        title="ทะเบียนเครื่องจักรและอุปกรณ์"
        detail={scope.plant.name}
        scopeControl={scope.canSelectPlant || scope.canSelectOrganization ? (
          <DashboardScopeControl>
            <AdminSiteScopeSelector action="/assets" scope={scope} title="Asset scope" description="ข้อมูลทะเบียนถูกแยกตาม Site" unframed />
          </DashboardScopeControl>
        ) : undefined}
        actions={<>
          <a
            href={`/assets/export?organizationId=${scope.organization.id}&plantId=${scope.plant.id}`}
            className={secondaryButton}
          >
            <Download size={17} />
            Export Excel
          </a>
          {permissions.canManageAssets ? (
            <Link
              href={`/assets/import?organizationId=${scope.organization.id}&plantId=${scope.plant.id}`}
              className={secondaryButton}
            >
              <Upload size={17} />
              Import Excel
            </Link>
          ) : null}
          {permissions.canManageAssetMasters ? (
            <Link
              href={`/assets/master-data?organizationId=${scope.organization.id}&plantId=${scope.plant.id}`}
              className={secondaryButton}
            >
              <Settings2 size={17} />
              Master Data
            </Link>
          ) : null}
          {permissions.canManageAssets ? (
            <Link
              href={`/assets/new?organizationId=${scope.organization.id}&plantId=${scope.plant.id}`}
              className={primaryButton}
            >
              <CirclePlus size={17} />
              สร้าง Asset
            </Link>
          ) : null}
        </>}
      />
      <section className="dashboard-workspace-metrics module-metrics-three" aria-label="Asset KPI strip">
        <Kpi artwork="assets" label="Assets ทั้งหมด" value={total} />
        <Kpi artwork="cm" label="ปิดซ่อม" value={underRepair} />
        <Kpi artwork="warning" label="Critical" value={critical} />
      </section>
      <PreserveListPositionForm
        className="module-filter-panel grid gap-3"
        id="asset-filters"
        storageKey="assets"
        targetId="asset-filters"
      >
        <input
          type="hidden"
          name="organizationId"
          value={scope.organization.id}
        />
        <input type="hidden" name="plantId" value={scope.plant.id} />
        <input type="hidden" name="view" value={query.view || "tree"} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[min(100%,15rem)] flex-1" data-form-field><span data-field-caption aria-hidden="true">ค้นหา Asset</span>
            <Search
              className="absolute left-3 top-3.5 text-[var(--muted)]"
              size={17}
            />
            <input
              aria-label="ค้นหา Asset"
              name="search"
              defaultValue={query.search}
              className={`${inputClass} w-full pl-10`}
              placeholder="ค้นหารหัส ชื่อ Tag/KKS Serial ผู้ผลิต รุ่น" data-form-control
            />
          </label>
          <button className={primaryButton}>ค้นหา</button>
        </div>
        <details>
          <summary className="dashboard-workspace-control cursor-pointer list-none">
            <SlidersHorizontal aria-hidden="true" size={16} /> ตัวกรองเพิ่มเติม
          </summary>
          <div className="mt-3 grid min-w-0 gap-2 md:grid-cols-2 xl:grid-cols-4">
            <label data-form-field>
              <span data-field-caption aria-hidden="true">System</span>
              <AutoSubmitSelect
                aria-label="System"
                name="systemId"
                defaultValue={query.systemId}
                className={inputClass} data-form-control
              >
                <option value="">ทุก System</option>
                {systems.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.code} · {x.nameEn || x.nameTh}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Asset Type</span>
              <AutoSubmitSelect
                aria-label="Asset Type"
                name="assetTypeId"
                defaultValue={query.assetTypeId}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Asset Type</option>
                {types.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nameEn || x.nameTh}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Asset Level</span>
              <AutoSubmitSelect
                aria-label="Asset Level"
                name="assetLevel"
                defaultValue={query.assetLevel}
                className={inputClass} data-form-control
              >
                <option value="">ทุกระดับ</option>
                {["MAIN_ASSET", "SUB_ASSET", "PART"].map((x) => (
                  <option key={x} value={x}>
                    {assetLevelLabel(x)}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Discipline</span>
              <AutoSubmitSelect
                aria-label="Discipline"
                name="discipline"
                defaultValue={query.discipline}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Discipline</option>
                {["Mechanical", "Electrical", "Instrument", "Control"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">เรียงลำดับ</span>
              <AutoSubmitSelect
                aria-label="เรียงลำดับ"
                name="sort"
                defaultValue={query.sort}
                className={inputClass} data-form-control
              >
                <option value="">รหัส น้อยไปมาก</option>
                <option value="codeDesc">รหัส มากไปน้อย</option>
                <option value="name">ชื่อ</option>
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Asset Class</span>
              <AutoSubmitSelect
                aria-label="Asset Class"
                name="assetClassId"
                defaultValue={query.assetClassId}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Asset Class</option>
                {assetClasses.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nameEn || x.nameTh}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Asset Families</span>
              <AutoSubmitSelect
                aria-label="Asset Families"
                name="familyId"
                defaultValue={query.familyId}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Asset Families</option>
                {families.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.code} · {x.nameEn || x.nameTh || "ไม่ระบุชื่อ"}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Zone</span>
              <AutoSubmitSelect
                aria-label="Zone"
                name="zoneId"
                defaultValue={query.zoneId}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Area / Zone</option>
                {zones.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Asset status</span>
              <AutoSubmitSelect
                aria-label="Asset status"
                name="status"
                defaultValue={query.status}
                className={inputClass} data-form-control
              >
                <option value="">ทุกสถานะ</option>
                {[
                  "IN_SERVICE",
                  "UNDER_REPAIR",
                  "STANDBY",
                  "TEMPORARILY_OUT",
                  "RETIRED",
                ].map((x) => (
                  <option key={x} value={x}>
                    {assetStatusLabel(x)}
                  </option>
                ))}
              </AutoSubmitSelect>
            </label>
            <label data-form-field>
              <span data-field-caption aria-hidden="true">Criticality</span>
              <AutoSubmitSelect
                aria-label="Criticality"
                name="criticality"
                defaultValue={query.criticality}
                className={inputClass} data-form-control
              >
                <option value="">ทุก Criticality</option>
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </AutoSubmitSelect>
            </label>
          </div>
        </details>
      </PreserveListPositionForm>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">พบ {filteredTotal} รายการ</p>
        <div
          aria-label="เลือกรูปแบบการแสดง Assets"
          id="asset-view-toggle"
          className="module-view-switch"
          role="group"
        >
          <ViewLink
            active={!hierarchy}
            href={assetViewUrl(query, "list")}
            icon={List}
            label="รายการ"
          />
          <ViewLink
            active={hierarchy}
            href={assetViewUrl(query, "tree")}
            icon={FolderTree}
            label="โครงสร้าง"
          />
        </div>
      </div>
      {hierarchy ? (
        <div className="mt-3">
          <AssetTreeWorkspace
            canCreateAssets={permissions.canManageAssets}
            canRecodeAssets={permissions.canRecodeAssets}
            createAction={createTreeAsset}
            editAction={editTreeAsset}
            deleteAction={deleteTreeAsset}
            createOptions={{
              organizationId: scope.organization.id,
              plantId: scope.plant.id,
              assetTypes: types.map((type) => ({
                id: type.id,
                code: type.code,
                name: type.nameTh || type.nameEn || type.code,
                discipline: type.discipline,
              })),
              zones: zones.map((zone) => ({ id: zone.id, name: zone.name })),
            }}
            siteCode={scope.plant.code}
            systems={treeSystems}
            review={reviewItems}
          />
        </div>
      ) : (
        <AssetListTable assets={shown} listUrl={listUrl} />
      )}
    </div>
  );
}
const inputClass =
  "min-h-11 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 text-sm outline-none focus:border-emerald-500";
const primaryButton = "dashboard-workspace-control dashboard-workspace-control-primary";
const secondaryButton = "dashboard-workspace-control";

function Kpi({ artwork, label, value }: {
  artwork: WorkspaceArtworkName;
  label: string;
  value: number;
}) {
  return <div className="dashboard-workspace-metric">
    <DashboardMetricBody label={label} value={value} artwork={artwork} />
  </div>;
}

function ViewLink({
  active,
  href,
  icon: Icon,
  label,
}: {
  active: boolean;
  href: string;
  icon: typeof List;
  label: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={label}
      href={href}
      scroll={false}
      className="dashboard-workspace-control"
    >
      <Icon aria-hidden="true" size={18} />
      <span>{label}</span>
    </Link>
  );
}
