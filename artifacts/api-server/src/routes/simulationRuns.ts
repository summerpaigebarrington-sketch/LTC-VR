import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  simulationRunsTable,
  stepCompletionsTable,
  scenariosTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  CreateSimulationRunBody,
  GetSimulationRunResponse,
  CompleteSimulationRunBody,
  RecordStepCompletionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/simulation-runs", async (req, res) => {
  try {
    const body = CreateSimulationRunBody.parse(req.body);

    const [scenario] = await db
      .select({ id: scenariosTable.id, title: scenariosTable.title })
      .from(scenariosTable)
      .where(eq(scenariosTable.id, body.scenarioId));

    if (!scenario) {
      res.status(400).json({ error: "Scenario not found" });
      return;
    }

    const [run] = await db
      .insert(simulationRunsTable)
      .values({
        scenarioId: body.scenarioId,
        userName: body.userName,
        status: "in_progress",
      })
      .returning();

    const result = GetSimulationRunResponse.parse({
      id: run.id,
      scenarioId: run.scenarioId,
      scenarioTitle: scenario.title,
      userName: run.userName,
      status: run.status,
      score: run.score ?? null,
      durationSeconds: run.durationSeconds ?? null,
      stepsCompleted: run.stepsCompleted ?? null,
      stepsTotal: run.stepsTotal ?? null,
      startedAt: run.startedAt,
      completedAt: run.completedAt ?? null,
    });

    res.status(201).json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to create simulation run");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/simulation-runs/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid run ID" });
      return;
    }

    const rows = await db
      .select({
        id: simulationRunsTable.id,
        scenarioId: simulationRunsTable.scenarioId,
        scenarioTitle: scenariosTable.title,
        userName: simulationRunsTable.userName,
        status: simulationRunsTable.status,
        score: simulationRunsTable.score,
        durationSeconds: simulationRunsTable.durationSeconds,
        stepsCompleted: simulationRunsTable.stepsCompleted,
        stepsTotal: simulationRunsTable.stepsTotal,
        startedAt: simulationRunsTable.startedAt,
        completedAt: simulationRunsTable.completedAt,
      })
      .from(simulationRunsTable)
      .innerJoin(
        scenariosTable,
        eq(simulationRunsTable.scenarioId, scenariosTable.id)
      )
      .where(eq(simulationRunsTable.id, id));

    if (rows.length === 0) {
      res.status(404).json({ error: "Simulation run not found" });
      return;
    }

    const row = rows[0];
    const result = GetSimulationRunResponse.parse({
      id: row.id,
      scenarioId: row.scenarioId,
      scenarioTitle: row.scenarioTitle,
      userName: row.userName,
      status: row.status,
      score: row.score ?? null,
      durationSeconds: row.durationSeconds ?? null,
      stepsCompleted: row.stepsCompleted ?? null,
      stepsTotal: row.stepsTotal ?? null,
      startedAt: row.startedAt,
      completedAt: row.completedAt ?? null,
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get simulation run");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/simulation-runs/:id/complete", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid run ID" });
      return;
    }

    const body = CompleteSimulationRunBody.parse(req.body);

    const existing = await db
      .select({
        id: simulationRunsTable.id,
        scenarioId: simulationRunsTable.scenarioId,
        scenarioTitle: scenariosTable.title,
        userName: simulationRunsTable.userName,
        startedAt: simulationRunsTable.startedAt,
      })
      .from(simulationRunsTable)
      .innerJoin(
        scenariosTable,
        eq(simulationRunsTable.scenarioId, scenariosTable.id)
      )
      .where(eq(simulationRunsTable.id, id));

    if (existing.length === 0) {
      res.status(404).json({ error: "Simulation run not found" });
      return;
    }

    const now = new Date();
    const [updated] = await db
      .update(simulationRunsTable)
      .set({
        status: "completed",
        score: body.score,
        durationSeconds: body.durationSeconds,
        stepsCompleted: body.stepsCompleted,
        stepsTotal: body.stepsTotal,
        completedAt: now,
      })
      .where(eq(simulationRunsTable.id, id))
      .returning();

    const result = GetSimulationRunResponse.parse({
      id: updated.id,
      scenarioId: updated.scenarioId,
      scenarioTitle: existing[0].scenarioTitle,
      userName: updated.userName,
      status: updated.status,
      score: updated.score ?? null,
      durationSeconds: updated.durationSeconds ?? null,
      stepsCompleted: updated.stepsCompleted ?? null,
      stepsTotal: updated.stepsTotal ?? null,
      startedAt: updated.startedAt,
      completedAt: updated.completedAt ?? null,
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to complete simulation run");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/simulation-runs/:id/steps", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid run ID" });
      return;
    }

    const body = RecordStepCompletionBody.parse(req.body);

    const [existing] = await db
      .select({ id: simulationRunsTable.id })
      .from(simulationRunsTable)
      .where(eq(simulationRunsTable.id, id));

    if (!existing) {
      res.status(404).json({ error: "Simulation run not found" });
      return;
    }

    const [step] = await db
      .insert(stepCompletionsTable)
      .values({
        simulationRunId: id,
        stepNumber: body.stepNumber,
        completed: body.completed,
        timeTakenSeconds: body.timeTakenSeconds,
      })
      .returning();

    res.status(201).json({
      id: step.id,
      simulationRunId: step.simulationRunId,
      stepNumber: step.stepNumber,
      completed: step.completed,
      timeTakenSeconds: step.timeTakenSeconds,
      recordedAt: step.recordedAt,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to record step completion");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/history", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);

    const rows = await db
      .select({
        id: simulationRunsTable.id,
        scenarioId: simulationRunsTable.scenarioId,
        scenarioTitle: scenariosTable.title,
        userName: simulationRunsTable.userName,
        status: simulationRunsTable.status,
        score: simulationRunsTable.score,
        durationSeconds: simulationRunsTable.durationSeconds,
        stepsCompleted: simulationRunsTable.stepsCompleted,
        stepsTotal: simulationRunsTable.stepsTotal,
        startedAt: simulationRunsTable.startedAt,
        completedAt: simulationRunsTable.completedAt,
      })
      .from(simulationRunsTable)
      .innerJoin(
        scenariosTable,
        eq(simulationRunsTable.scenarioId, scenariosTable.id)
      )
      .where(eq(simulationRunsTable.status, "completed"))
      .orderBy(desc(simulationRunsTable.completedAt))
      .limit(limit);

    const result = rows.map((row) => ({
      id: row.id,
      scenarioId: row.scenarioId,
      scenarioTitle: row.scenarioTitle,
      userName: row.userName,
      status: row.status,
      score: row.score ?? null,
      durationSeconds: row.durationSeconds ?? null,
      stepsCompleted: row.stepsCompleted ?? null,
      stepsTotal: row.stepsTotal ?? null,
      startedAt: row.startedAt,
      completedAt: row.completedAt ?? null,
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get history");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
