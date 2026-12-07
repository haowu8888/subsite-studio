import { PageLoadingSkeleton } from "@/components/PageLoadingSkeleton";

export default function AdminUsersLoading() {
  return <PageLoadingSkeleton title="正在加载账号审批..." cards={3} />;
}
