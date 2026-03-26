import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { scenariosTable } from "./scenarios";

export const simulationRunsTable = pgTable("simulation_runs", {
  id: serial("id").primaryKey(),
  scenarioId: integer("scenario_id")
    .notNull()
    .references(() => scenariosTable.id),
  userName: text("user_name").notNull(),
  status: text("status").notNull().default("in_progress"),
  score: integer("score"),
  durationSeconds: integer("duration_seconds"),
  stepsCompleted: integer("steps_completed"),
  stepsTotal: integer("steps_total"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertSimulationRunSchema = createInsertSchema(
  simulationRunsTable
).omit({ id: true, startedAt: true });
export type InsertSimulationRun = z.infer<typeof insertSimulationRunSchema>;
export type SimulationRun = typeof simulationRunsTable.$inferSelect;
