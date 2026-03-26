import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scenariosRouter from "./scenarios";
import simulationRunsRouter from "./simulationRuns";
import leaderboardRouter from "./leaderboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scenariosRouter);
router.use(simulationRunsRouter);
router.use(leaderboardRouter);

export default router;
