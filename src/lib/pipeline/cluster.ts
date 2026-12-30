import { cosine } from "./embed";
import { jaccard, tokenize } from "./text";
import type { Candidate, StoryCluster } from "./types";

const EVENT_WORDS = new Set([
  "hack", "hacker", "hackers", "breach", "stolen", "stole", "exfiltration", "leak", "outage", "launch", "released",
]);

export function sameStory(a: Candidate, b: Candidate): boolean {
  const titleA = tokenize(a.title);
  const titleB = tokenize(b.title);
  const titleSim = jaccard(titleA, titleB);
  const bodySim = cosine(a.embedding, b.embedding);
  if (titleSim >= 0.55) return true;
  if (titleSim >= 0.35 && bodySim >= 0.72) return true;
  if (bodySim >= 0.8) return true;
  const sharedEvent = titleA.some((token) => EVENT_WORDS.has(token) && titleB.includes(token));
  const sharedNames = titleA.filter((token) => token.length > 4 && titleB.includes(token));
  if (sharedEvent && sharedNames.length >= 1 && bodySim >= 0.45) return true;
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
