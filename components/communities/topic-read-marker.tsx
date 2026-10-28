"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { acknowledgeCommunityTopic } from "@/src/actions/communities";

const clearedTopics = new Set<string>();

export function TopicReadMarker({ topicId }: { topicId: string }) {
  const router = useRouter();

  useEffect(() => {
    if (clearedTopics.has(topicId)) return;
    clearedTopics.add(topicId);
    void acknowledgeCommunityTopic(topicId).then((result) => {
      if (result.ok) router.refresh();
    });
  }, [router, topicId]);

  return null;
}
