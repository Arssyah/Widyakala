export interface RankCandidate {
  studentId: string;
  classId: string;
  totalScore: number;
  alpaCount: number;
  libraryActivityCount?: number;
}

export interface ComputedRank {
  classRank: number;
  classTotal: number;
  gradeRank: number;
  gradeTotal: number;
}

function compareCandidates(a: RankCandidate, b: RankCandidate): number {
  if (b.totalScore !== a.totalScore) {
    return b.totalScore - a.totalScore;
  }
  if (a.alpaCount !== b.alpaCount) {
    return a.alpaCount - b.alpaCount;
  }
  return (b.libraryActivityCount ?? 0) - (a.libraryActivityCount ?? 0);
}

function assignCompetitionRanks(items: RankCandidate[]): Map<string, number> {
  const sorted = [...items].sort(compareCandidates);
  const rankByStudent = new Map<string, number>();

  for (let i = 0; i < sorted.length; i += 1) {
    const current = sorted[i]!;
    if (i === 0) {
      rankByStudent.set(current.studentId, 1);
      continue;
    }
    const prev = sorted[i - 1]!;
    const isTie =
      current.totalScore === prev.totalScore &&
      current.alpaCount === prev.alpaCount &&
      (current.libraryActivityCount ?? 0) === (prev.libraryActivityCount ?? 0);
    const rank = isTie ? rankByStudent.get(prev.studentId)! : i + 1;
    rankByStudent.set(current.studentId, rank);
  }

  return rankByStudent;
}

/**
 * Compute both per-class rank and per-grade (parallel classes of the same grade)
 * rank using total score descending and alpa count ascending (SPEC.md 5.3).
 */
export function computeClassAndGradeRankings(
  gradeCandidates: RankCandidate[],
): Map<string, ComputedRank> {
  const gradeRanks = assignCompetitionRanks(gradeCandidates);
  const byClass = new Map<string, RankCandidate[]>();

  for (const c of gradeCandidates) {
    const list = byClass.get(c.classId) ?? [];
    list.push(c);
    byClass.set(c.classId, list);
  }

  const classRankMaps = new Map<string, Map<string, number>>();
  for (const [classId, members] of byClass.entries()) {
    classRankMaps.set(classId, assignCompetitionRanks(members));
  }

  const result = new Map<string, ComputedRank>();
  for (const c of gradeCandidates) {
    const classMembers = byClass.get(c.classId) ?? [];
    result.set(c.studentId, {
      classRank: classRankMaps.get(c.classId)?.get(c.studentId) ?? 1,
      classTotal: classMembers.length,
      gradeRank: gradeRanks.get(c.studentId) ?? 1,
      gradeTotal: gradeCandidates.length,
    });
  }

  return result;
}
