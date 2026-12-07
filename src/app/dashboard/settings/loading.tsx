import { PageLoadingSkeleton } from "@/components/PageLoadingSkeleton";

export default function AiSettingsLoading() {
  return <PageLoadingSkeleton title="正在加载 AI 模型设置..." cards={3} />;
}
