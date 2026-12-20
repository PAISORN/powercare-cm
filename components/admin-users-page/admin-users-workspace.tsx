import { WorkspaceArtwork } from "../workspace-artwork";
import { CheckCircle2, XCircle } from "lucide-react";
import { RoleName } from "../../modules/cm-work/cm-work-types";
import {
  formatUserCategories,
  getUserCategoryIds,
} from "../../modules/users/admin-user-page-model";
import type { AdminUsersPageData } from "../../modules/users/admin-users-page-data";
import { formatRoleName } from "../../modules/users/role-labels";
import {
  createUser,
  deleteUser,
  updateUserProfile,
} from "../../app/admin/users/actions";
import { AdminStructureTabs } from "../admin-structure-tabs";
import { AdminUserEditModal } from "../admin-user-edit-modal";
import { AdminUserRoleScopeController } from "../admin-user-role-scope-controller";
import { AutoSubmitSelect } from "../auto-submit-select";
import { DeleteUserDialog } from "../delete-user-dialog";
import { RestoreListPosition } from "../preserve-list-position";
import { ProfilePhotoPreview } from "../profile-photo-preview";
import { UserAvatar } from "../user-avatar";
import { InventoryUserScopeFields } from "../inventory-user-scope-fields";

export function AdminUsersWorkspace({ data }: { data: AdminUsersPageData }) {
  const {
    adminUsersReturnHref,
    canFilterByPlant,
    categories,
    createFormCategories,
    createFormPlants,
    createStatus,
    defaultCreateUserRole,
    deleteStatus,
    editFormCategories,
    editFormPlants,
    formOrganizationId,
    organizationName,
    organizations,
    roleFilterOptions,
    roleOptions,
    selectedOrganizationId,
    selectedPlantId,
    selectedRole,
    updateStatus,
    user,
    userPermissions,
    users,
    visiblePlants,
  } = data;
  const adminUsersListPositionKey = "admin-users:list";
  return (
    <>
      <RestoreListPosition enabled storageKey={adminUsersListPositionKey} />
      <h1 className="text-3xl font-bold"><WorkspaceArtwork name="team" placement="title" />Users</h1>
      <AdminStructureTabs activeTab="users" />
      <DuplicateUsernameNotice createStatus={createStatus} updateStatus={updateStatus} />
      <CreateQuotaNotice createStatus={createStatus} />
      <OrganizationRequiredNotice createStatus={createStatus} />
      <InventoryScopeRequiredNotice
        createStatus={createStatus}
        updateStatus={updateStatus}
      />
      <DeleteStatusNotice status={deleteStatus} />

      {canFilterByPlant ? (
        <form className="mt-6 grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] md:grid-cols-[minmax(180px,260px)_minmax(180px,280px)_1fr_auto_auto] md:items-end" method="get">
          {user.role === RoleName.ADMIN ? (
            <label className="grid gap-1 text-sm font-semibold" data-form-field>
              <span data-field-caption>Organization</span>
              <AutoSubmitSelect className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3" defaultValue={selectedOrganizationId} name="organizationId" data-form-control>
                <option value="">All Organizations</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>{organization.name}</option>
                ))}
              </AutoSubmitSelect>
            </label>
          ) : null}
          <label className="grid gap-1 text-sm font-semibold" data-form-field>
            <span data-field-caption>Role / Level</span>
            <AutoSubmitSelect className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3" defaultValue={selectedRole} name="role" data-form-control>
              <option value="">All Roles</option>
              {roleFilterOptions.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </AutoSubmitSelect>
          </label>
          <label className="grid gap-1 text-sm font-semibold" data-form-field>
            <span data-field-caption>Site</span>
            <AutoSubmitSelect className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3" defaultValue={selectedPlantId} name="plantId" data-form-control>
              <option value="">All Sites</option>
              {visiblePlants.map((plant) => (
                <option key={plant.id} value={plant.id}>{plant.name}</option>
              ))}
            </AutoSubmitSelect>
          </label>
          <button className="min-h-12 rounded-xl bg-[var(--primary)] px-5 font-bold text-white" type="submit">Filter</button>
          <a className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--line)] px-5 font-semibold" href="/admin/users">Clear</a>
        </form>
      ) : null}

      {userPermissions.canCreate ? (
      <form id="create-user-form" action={createUser} className="mt-6 grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5">
        <AdminUserRoleScopeController formId="create-user-form" organizationName={organizationName} />
        {user.role === RoleName.ADMIN ? (
          <label className="grid gap-1 text-sm font-semibold" data-form-field>
            <span data-field-caption>Organization</span>
            <select name="organizationId" defaultValue={formOrganizationId} data-filters-scope-options="true" className="rounded-md border p-3 text-black" data-form-control>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>{organization.name}</option>
              ))}
            </select>
          </label>
        ) : null}
        <p data-organization-admin-scope-control className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] px-4 py-3 text-xs font-semibold text-[var(--muted)]">
          Organization Admin must be assigned to an existing Organization. Create the Organization first from Admin Settings &gt; Organization.
        </p>
        <label data-form-field>
          <span data-field-caption>Username</span>
          <input name="username" required placeholder="Username" className="rounded-md border p-3 text-black" data-form-control />
        </label>
        <label data-form-field>
          <span data-field-caption>Password</span>
          <input name="password" required placeholder="Password" type="password" className="rounded-md border p-3 text-black" data-form-control />
        </label>
        <label data-form-field>
          <span data-field-caption>ชื่อ-นามสกุล</span>
          <input name="fullName" required placeholder="ชื่อ-นามสกุล" className="rounded-md border p-3 text-black" data-form-control />
        </label>
        <label data-form-field>
          <span data-field-caption>หน่วยงาน</span>
          <input name="department" placeholder="หน่วยงาน" className="rounded-md border p-3 text-black" data-form-control />
        </label>
        {userPermissions.canAssignRole ? (
          <label data-form-field>
            <span data-field-caption>Role</span>
            <select name="role" required defaultValue={defaultCreateUserRole} className="rounded-md border p-3 text-black" data-form-control>
              {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </label>
        ) : <input name="role" type="hidden" value={defaultCreateUserRole} />}
        {userPermissions.canAssignPlant ? (
        <div data-site-scope-control>
          <label data-form-field className="w-full">
            <span data-field-caption>Site</span>
            <select name="plantId" className="w-full rounded-md border p-3 text-black" data-form-control>
              <option value="">ไม่ผูก Site</option>
              {createFormPlants.map((plant) => (
                <option key={plant.id} value={plant.id} data-organization-id={plant.organizationId}>
                  {plant.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        ) : null}
        {userPermissions.canAssignCategories ? (
          <div data-category-scope-control>
            <CategoryCheckboxList categories={createFormCategories} selectedIds={[]} />
          </div>
        ) : null}
        {userPermissions.canAssignInventory ? <InventoryUserScopeFields approvalKinds={["SPARE_PART"]} responsibilityKinds={["SPARE_PART"]} /> : null}
        <p className="text-xs font-semibold text-[var(--muted)]">
          ถ้าเลือก Organization Admin ระบบจะใช้หน่วยงานเป็นชื่อองค์กร และไม่ผูก Site/Category
        </p>
        <button className="w-fit rounded-md bg-[var(--primary)] px-4 py-2 text-white">สร้างผู้ใช้</button>
      </form>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {users.map((item) => (
          <div key={item.id} id={`user-${item.id}`} aria-label={`User ${item.username}`} className="reveal-on-scroll min-w-0 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] transition hover:shadow-[var(--card-hover-shadow)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar fullName={item.fullName} hasPhoto={Boolean(item.profilePhoto)} size="md" userId={item.id} version={item.profilePhoto?.updatedAt.getTime()} />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">{item.fullName}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {item.username} • {item.department || "-"} • {item.signature ? "มีลายเซ็น" : "ยังไม่มีลายเซ็น"} • {item.profilePhoto ? "มีรูปโปรไฟล์" : "ยังไม่มีรูปโปรไฟล์"}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--muted)]">Site: {item.plant?.name ?? "-"}</p>
                </div>
              </div>
              {item.id === user.id ? <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-semibold text-[var(--muted)]">บัญชีปัจจุบัน</span> : null}
            </div>

            {item.id === user.id ? (
              <div className="mt-4 grid gap-3 rounded-2xl bg-[var(--soft)] p-4 text-sm text-[var(--muted)] md:grid-cols-4">
                <span>Role: {formatRoleName(item.role)}</span>
                <span>Site: {item.plant?.name ?? "-"}</span>
                <span>Category: {formatUserCategories(item) || "-"}</span>
                <span>Status: {item.active ? "Active" : "Inactive"}</span>
              </div>
            ) : userPermissions.canUpdate ? (
              <AdminUserEditModal
                fullName={item.fullName}
                storageKey={adminUsersListPositionKey}
                targetId={`user-${item.id}`}
                username={item.username}
              >
              <form
                id={`edit-user-form-${item.id}`}
                action={updateUserProfile}
                aria-label={`Edit ${item.username}`}
                className="grid min-w-0 gap-4"
              >
                <AdminUserRoleScopeController formId={`edit-user-form-${item.id}`} organizationName={organizationName} />
                <input name="userId" type="hidden" value={item.id} />
                <input name="returnTo" type="hidden" value={adminUsersReturnHref} />
                {user.role === RoleName.ADMIN ? (
                  <label className="grid gap-1 text-sm font-semibold" data-edit-user-organization-scope data-form-field>
                    <span data-field-caption>Organization</span>
                    <select
                      name="organizationId"
                      defaultValue={item.organizationId ?? formOrganizationId}
                      data-filters-scope-options="true"
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control
                    >
                      {organizations.map((organization) => (
                        <option key={organization.id} value={organization.id}>{organization.name}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <div className="grid min-w-0 gap-3 xl:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold" data-form-field>
                    <span data-field-caption>Username</span>
                    <input name="username" required defaultValue={item.username} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control placeholder=" " />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold" data-form-field>
                    <span data-field-caption>ชื่อ-นามสกุล</span>
                    <input name="fullName" required defaultValue={item.fullName} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control placeholder=" " />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold" data-form-field>
                    <span data-field-caption>หน่วยงาน</span>
                    <input name="department" defaultValue={item.department ?? ""} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control placeholder=" " />
                  </label>
                </div>
                <div className="user-edit-single-column-grid grid min-w-0 gap-3 xl:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold" data-form-field>
                    <span data-field-caption>Role</span>
                    {userPermissions.canAssignRole ? (
                      <select name="role" defaultValue={item.role} required className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control>
                        {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                      </select>
                    ) : (
                      <>
                        <input name="role" type="hidden" value={item.role} />
                         <span className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--muted)]">{formatRoleName(item.role)}</span>
                      </>
                    )}
                  </label>
                  <label className="grid gap-1 text-sm font-semibold xl:col-span-2" data-site-scope-control data-form-field>
                    <span data-field-caption>Site</span>
                    {userPermissions.canAssignPlant ? (
                    <select name="plantId" defaultValue={item.plantId ?? ""} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control>
                      <option value="">ไม่ผูก Site</option>
                      {editFormPlants.map((plant) => (
                        <option key={plant.id} value={plant.id} data-organization-id={plant.organizationId}>
                          {plant.name}
                        </option>
                      ))}
                    </select>
                    ) : (
                      <span className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--muted)]">{item.plant?.name ?? "-"}</span>
                    )}
                  </label>
                  <div className="grid min-w-0 gap-1 text-sm font-semibold xl:col-span-2" data-category-scope-control>
                    Category
                    {userPermissions.canAssignCategories ? (
                      <CategoryCheckboxList categories={editFormCategories} selectedIds={getUserCategoryIds(item)} />
                    ) : (
                      <span className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--muted)]">{formatUserCategories(item) || "-"}</span>
                    )}
                  </div>
                  {userPermissions.canAssignInventory ? <div className="xl:col-span-2">
                    <InventoryUserScopeFields
                      approvalKinds={item.inventoryScopes.filter((scope) => scope.approvalEnabled).map((scope) => scope.itemKind)}
                      responsibilityKinds={item.inventoryScopes.filter((scope) => scope.responsibilityEnabled).map((scope) => scope.itemKind)}
                    />
                  </div> : null}
                  <label className="grid gap-1 text-sm font-semibold" data-form-field>
                    <span data-field-caption>Reset password</span>
                    {userPermissions.canResetPassword ? (
                      <input name="password" placeholder="ใส่รหัสใหม่เมื่อต้องการ reset" type="password" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" data-form-control />
                    ) : <span className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--muted)]">No permission</span>}
                  </label>
                  {userPermissions.canDeactivate ? (
                    <label className="flex h-12 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-semibold">
                      <input name="active" type="checkbox" defaultChecked={item.active} className="h-4 w-4" />
                      Active
                    </label>
                  ) : (
                    <span className="flex h-12 items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--muted)]">
                      {item.active ? "Active" : "Inactive"}
                    </span>
                  )}
                </div>
                <div className="user-edit-file-grid grid min-w-0 gap-3 xl:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold">
                    Upload signature PNG/JPG, max 500 KB
                    <input name="signature" type="file" accept="image/png,image/jpeg" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]" />
                  </label>
                  <div className="grid gap-1 text-sm font-semibold">
                    Upload profile photo PNG/JPG/WebP, max 1 MB
                    <ProfilePhotoPreview />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button className="h-12 rounded-xl bg-[var(--primary)] px-4 font-bold text-white shadow-sm" type="submit">
                    บันทึกทั้งหมด
                  </button>
                </div>
              </form>
              </AdminUserEditModal>
            ) : (
              <div className="mt-4 grid gap-3 rounded-2xl bg-[var(--soft)] p-4 text-sm text-[var(--muted)] md:grid-cols-4">
                 <span>Role: {formatRoleName(item.role)}</span>
                <span>Site: {item.plant?.name ?? "-"}</span>
                <span>Category: {formatUserCategories(item) || "-"}</span>
                <span>Status: {item.active ? "Active" : "Inactive"}</span>
              </div>
            )}

            {item.id !== user.id && userPermissions.canDelete ? (
              <div className="mt-3 flex justify-end">
                <DeleteUserDialog action={deleteUser} fullName={item.fullName} userId={item.id} username={item.username} />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </>
  );
}

function DeleteStatusNotice({ status }: { status?: string }) {
  if (status === "success") {
    return (
      <div role="status" className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-emerald-200 bg-emerald-50 px-5 py-7 text-center text-emerald-700 shadow-sm">
        <CheckCircle2 aria-hidden="true" size={74} strokeWidth={2.2} />
        <strong className="mt-3 text-2xl">ลบสำเร็จ</strong>
        <span className="mt-1 text-sm font-semibold text-emerald-600">ระบบบันทึกประวัติการลบไว้เรียบร้อยแล้ว</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-red-200 bg-red-50 px-5 py-7 text-center text-red-700 shadow-sm">
        <XCircle aria-hidden="true" size={74} strokeWidth={2.2} />
        <strong className="mt-3 text-2xl">ไม่สำเร็จ</strong>
        <span className="mt-1 text-sm font-semibold text-red-600">โปรดตรวจสอบรหัสผ่าน</span>
      </div>
    );
  }

  return null;
}

function CreateQuotaNotice({ createStatus }: { createStatus?: string }) {
  if (createStatus !== "quota") return null;
  return (
    <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-800 shadow-sm">
      Site นี้มีจำนวน Users ถึง limit แล้ว กรุณาปรับ quota ก่อนสร้างผู้ใช้เพิ่ม
    </div>
  );
}

function OrganizationRequiredNotice({ createStatus }: { createStatus?: string }) {
  if (createStatus !== "orgRequired") return null;
  return (
    <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-800 shadow-sm">
      Please create or select an Organization before creating an Organization Admin.
    </div>
  );
}
function InventoryScopeRequiredNotice({
  createStatus,
  updateStatus,
}: {
  createStatus?: string;
  updateStatus?: string;
}) {
  const status = createStatus ?? updateStatus;
  if (
    status !== "inventoryScopeRequired" &&
    status !== "approvalScopeRequired"
  )
    return null;
  return (
    <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-800 shadow-sm">
      {status === "inventoryScopeRequired"
        ? "Store Officer ที่ Active ต้องรับผิดชอบประเภทสต็อกอย่างน้อยหนึ่งประเภท"
        : "Engineer ที่ Active ต้องมีประเภทใบเบิกที่อนุมัติอย่างน้อยหนึ่งประเภท"}
    </div>
  );
}

function DuplicateUsernameNotice({
  createStatus,
  updateStatus,
}: {
  createStatus?: string;
  updateStatus?: string;
}) {
  if (createStatus !== "duplicate" && updateStatus !== "duplicate") return null;
  const actionLabel = createStatus === "duplicate" ? "สร้างผู้ใช้" : "บันทึกข้อมูลผู้ใช้";

  return (
    <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-800 shadow-sm">
      <XCircle aria-hidden="true" className="mt-0.5 shrink-0" size={28} strokeWidth={2.2} />
      <div>
        <strong className="text-base">Username นี้ถูกใช้งานแล้ว</strong>
        <p className="mt-1 text-sm font-semibold text-amber-700">
          ไม่สามารถ{actionLabel}ได้ กรุณาเปลี่ยน Username เป็นชื่ออื่นแล้วลองอีกครั้ง
        </p>
      </div>
    </div>
  );
}

function CategoryCheckboxList({
  categories,
  selectedIds,
}: {
  categories: { id: string; name: string; organizationId?: string | null; plantId?: string | null }[];
  selectedIds: string[];
}) {
  const selected = new Set(selectedIds);
  return (
    <div className="grid min-w-0 gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
      <span data-category-empty-message className="hidden text-sm font-semibold text-[var(--muted)]">
        กรุณาเลือก Site เพื่อแสดง Category
      </span>
      {categories.length === 0 ? (
        <span className="text-sm font-semibold text-[var(--muted)]">No Category</span>
      ) : (
        categories.map((category) => (
          <label
            key={category.id}
            data-category-organization-id={category.organizationId ?? ""}
            data-category-plant-id={category.plantId ?? ""}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-sm font-semibold"
          >
            <input
              className="h-4 w-4 shrink-0 accent-[var(--primary)]"
              defaultChecked={selected.has(category.id)}
              name="categoryIds"
              type="checkbox"
              value={category.id}
            />
            <span className="min-w-0 flex-1 truncate">{category.name}{category.plantId ? "" : " · ส่วนกลาง"}</span>
          </label>
        ))
      )}
    </div>
  );
}
