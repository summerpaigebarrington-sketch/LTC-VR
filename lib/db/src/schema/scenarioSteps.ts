import { pgTable, text, serial, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { scenariosTable } from "./scenarios";

export const choiceSchema = z.object({
  text: z.string(),
  isCorrect: z.boolean(),
});

export type Choice = z.infer<typeof choiceSchema>;

export const scenarioStepsTable = pgTable("scenario_steps", {
  id: serial("id").primaryKey(),
  scenarioId: integer("scenario_id")
    .notNull()
    .references(() => scenariosTable.id, { onDelete: "cascade" }),
  stepNumber: integer("step_number").notNull(),
  title: text("title").notNull(),
  instruction: text("instruction").notNull(),
  objectId: text("object_id"),
  actionType: text("action_type"),
  pointValue: integer("point_value").notNull().default(10),
  isOptional: boolean("is_optional").notNull().default(false),
  choices: jsonb("choices").$type<Choice[]>().default([]),
  feedbackCorrect: text("feedback_correct"),
  feedbackIncorrect: text("feedback_incorrect"),
});

export const insertScenarioStepSchema = createInsertSchema(
  scenarioStepsTable
).omit({ id: true });
export type InsertScenarioStep = z.infer<typeof insertScenarioStepSchema>;
export type ScenarioStep = typeof scenarioStepsTable.$inferSelect;
