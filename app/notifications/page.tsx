import { Bell, CheckCheck } from "lucide-react";
import { DashboardHeading, DashboardWorkspacePanel } from "../../components/dashboard-workspace";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { requireUser } from "../../lib/session";
import { getUnreadCount, listNotifications } from "../../modules/notifications/notification-service";
import { buildUserOperationalScope } from "../../modules/organization/user-plant-scope";

export default async function NotificationsPage() {
  const user = await requireUser();
  const scope = buildUserOperationalScope(user);
  const [notifications, unreadCount] = await Promise.all([
    listNotifications(user.id, 1, 50, scope),
    getUnreadCount(user.id, scope),
  ]);

  return (
    <div className="module-workspace">
      <DashboardHeading
        artwork="work-order"
        title="การแจ้งเตือน"
        detail={`ยังไม่ได้อ่าน ${new Intl.NumberFormat("th-TH").format(unreadCount)} รายการ`}
        actions={
          <form action="/notifications/read-all" method="post">
            <button className="dashboard-workspace-control" type="submit">
              <CheckCheck aria-hidden="true" size={17} /> อ่านทั้งหมด
            </button>
          </form>
        }
      />
      <DashboardWorkspacePanel title="ล่าสุด" icon={<Bell />}>
        <div className="grid gap-2">
          {notifications.length ? notifications.map((notification) => (
            <form action="/notifications/read" key={notification.id} method="post">
              <input name="notificationId" type="hidden" value={notification.id} />
              <button className={`relative w-full rounded-2xl border border-[var(--line)] p-4 text-left transition hover:bg-[var(--soft)] ${notification.readAt ? "bg-[var(--surface)]" : "bg-[var(--soft)] ring-1 ring-[var(--primary)]/20"}`} type="submit">
                {!notification.readAt ? <span aria-label="Unread" className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-600 shadow-sm ring-2 ring-[var(--surface)]" /> : null}
                <strong className="block pr-8">{notification.title}</strong>
                <span className="mt-1 block text-sm text-[var(--muted)]">{notification.message}</span>
                <span className="mt-3 block text-xs text-[var(--muted)]">{formatThaiDateTime(notification.createdAt)}</span>
              </button>
            </form>
          )) : <p className="rounded-2xl bg-[var(--soft)] p-8 text-center text-[var(--muted)]">ยังไม่มีการแจ้งเตือน</p>}
        </div>
      </DashboardWorkspacePanel>
    </div>
  );
}
