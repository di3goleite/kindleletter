import { cosine } from "./embed";
import { jaccard, tokenize } from "./text";
import type { Candidate, StoryCluster } from "./types";

export function sameStory(a: Candidate, b: Candidate): boolean {
  const titleSim = jaccard(tokenize(a.title), tokenize(b.title));
  const bodySim = cosine(a.embedding, b.embedding);
  if (titleSim >= 0.55) return true;
  if (titleSim >= 0.35 && bodySim >= 0.72) return true;
  if (bodySim >= 0.86) return true;
  return false;
}

export function clusterStories(candidates: Candidate[]): StoryCluster[] {
  const clusters: StoryCluster[] = [];
  for (const candidate of candidates) {
    const match = clusters.find((cluster) =>
      cluster.members.some((member) => sameStory(member, candidate)),
    );
    if (match) {
      match.members.push(candidate);
      match.representative = pickRepresentative(match.members);
    } else {
      clusters.push({
        id: candidate.id,
        members: [candidate],
        representative: candidate,
      });
    }
  }
  return clusters.map((cluster) => ({
    ...cluster,
    representative: {
      ...cluster.representative,
      clusterId: cluster.id,
      outletCount: new Set(cluster.members.map((member) => member.source)).size,
    },
  }));
}

function pickRepresentative(members: Candidate[]): Candidate {
  return [...members].sort((a, b) => {
    if (a.fullTextAllowed !== b.fullTextAllowed) return a.fullTextAllowed ? -1 : 1;
    if ((b.wordCount ?? 0) !== (a.wordCount ?? 0)) return (b.wordCount ?? 0) - (a.wordCount ?? 0);
    return (b.hnScore ?? 0) - (a.hnScore ?? 0);
  })[0];
}
