import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  scenariosTable,
  scenarioStepsTable,
} from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { ListScenariosResponse, GetScenarioResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/scenarios", async (req, res) => {
  try {
    const scenarios = await db
      .select({
        id: scenariosTable.id,
        title: scenariosTable.title,
        description: scenariosTable.description,
        category: scenariosTable.category,
        difficulty: scenariosTable.difficulty,
        durationMinutes: scenariosTable.durationMinutes,
        stepCount: scenariosTable.stepCount,
        thumbnailUrl: scenariosTable.thumbnailUrl,
      })
      .from(scenariosTable)
      .orderBy(asc(scenariosTable.id));

    const data = ListScenariosResponse.parse(scenarios);
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to list scenarios");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/scenarios/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid scenario ID" });
      return;
    }

    const [scenario] = await db
      .select()
      .from(scenariosTable)
      .where(eq(scenariosTable.id, id));

    if (!scenario) {
      res.status(404).json({ error: "Scenario not found" });
      return;
    }

    const steps = await db
      .select()
      .from(scenarioStepsTable)
      .where(eq(scenarioStepsTable.scenarioId, id))
      .orderBy(asc(scenarioStepsTable.stepNumber));

    const data = GetScenarioResponse.parse({
      ...scenario,
      steps: steps.map((s) => ({
        id: s.id,
        stepNumber: s.stepNumber,
        title: s.title,
        instruction: s.instruction,
        objectId: s.objectId,
        actionType: s.actionType,
        pointValue: s.pointValue,
        choices: s.choices ?? [],
        feedbackCorrect: s.feedbackCorrect ?? null,
        feedbackIncorrect: s.feedbackIncorrect ?? null,
      })),
    });

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Failed to get scenario");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
