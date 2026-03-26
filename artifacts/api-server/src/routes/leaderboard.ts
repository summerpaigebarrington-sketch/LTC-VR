import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { simulationRunsTable, scenariosTable } from "@workspace/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 100);
    const scenarioId = req.query.scenarioId
      ? Number(req.query.scenarioId)
      : undefined;

    const rows = await db
      .select({
        userName: simulationRunsTable.userName,
        scenarioId: simulationRunsTable.scenarioId,
        scenarioTitle: scenariosTable.title,
        score: simulationRunsTable.score,
        durationSeconds: simulationRunsTable.durationSeconds,
        stepsCompleted: simulationRunsTable.stepsCompleted,
        stepsTotal: simulationRunsTable.stepsTotal,
        completedAt: simulationRunsTable.completedAt,
      })
      .from(simulationRunsTable)
      .innerJoin(
        scenariosTable,
        eq(simulationRunsTable.scenarioId, scenariosTable.id)
      )
      .where(eq(simulationRunsTable.status, "completed"))
      .orderBy(
        desc(simulationRunsTable.score),
        asc(simulationRunsTable.durationSeconds)
      )
      .limit(limit * 3);

    const filteredRows =
      scenarioId !== undefined
        ? rows.filter((r) => r.scenarioId === scenarioId)
        : rows;

    const topRows = filteredRows.slice(0, limit);

    const result = topRows.map((row, index) => ({
      rank: index + 1,
      userName: row.userName,
      scenarioId: row.scenarioId,
      scenarioTitle: row.scenarioTitle,
      score: row.score ?? 0,
      durationSeconds: row.durationSeconds ?? 0,
      stepsCompleted: row.stepsCompleted ?? 0,
      stepsTotal: row.stepsTotal ?? 0,
      completedAt: row.completedAt ?? new Date(),
    }));

    const data = GetLeaderboardResponse.parse(result);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to get leaderboard");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
