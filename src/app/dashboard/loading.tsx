import { PageLoadingSkeleton } from "@/components/PageLoadingSkeleton";

export default function DashboardLoading() {
  return <PageLoadingSkeleton title="正在加载控制台..." cards={6} />;
}
