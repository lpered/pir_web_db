import { LessonView } from "@/components/lesson-view";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LessonView slug={slug} />;
}
