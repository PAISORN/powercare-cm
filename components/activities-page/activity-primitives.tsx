import { activityBoardType, activityFeedToneClass, activityStatusLabel } from "../../modules/activities/activity-page-model";
import type { ActivityFeedItem } from "../../modules/activities/activity-types";
import { WorkspaceArtwork } from "../workspace-artwork";

const activityArtwork = { cm: "cm", review: "checklist", store: "inventory" } as const;

export function ActivityIdentifier({ item }: { item: ActivityFeedItem }) {
  return (
    <div className="my-activity-id">
      <WorkspaceArtwork name={activityArtwork[activityBoardType(item)]} placement="icon" />
      <span>{item.title}</span>
    </div>
  );
}

export function ActivityStatus({ item }: { item: ActivityFeedItem }) {
  return <span className={`my-activity-status ${activityFeedToneClass(item.status, item.kind)}`}>{activityStatusLabel(item.status)}</span>;
}
