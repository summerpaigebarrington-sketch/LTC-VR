import { pgTable, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { simulationRunsTable } from "./simulationRuns";

export const stepCompletionsTable = pgTable("step_completions", {
  id: serial("id").primaryKey(),
  simulationRunId: integer("simulation_run_id")
    .notNull()
    .references(() => simulationRunsTable.id, { onDelete: "cascade" }),
  stepNumber: integer("step_number").notNull(),
  completed: boolean("completed").notNull().default(true),
  timeTakenSeconds: integer("time_taken_seconds").notNull().default(0),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertStepCompletionSchema = createInsertSchema(
  stepCompletionsTable
).omit({ id: true, recordedAt: true });
export type InsertStepCompletion = z.infer<typeof insertStepCompletionSchema>;
export type StepCompletion = typeof stepCompletionsTable.$inferSelect;
