import { PageLoadingSkeleton } from "@/components/PageLoadingSkeleton";

export default function AdminAiLoading() {
  return <PageLoadingSkeleton title="正在加载平台默认模型设置..." cards={3} />;
}
