import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import coursesRouter from "./courses";
import lessonsRouter from "./lessons";
import lessonDetailRouter from "./lesson-detail";
import quizzesRouter from "./quizzes";
import usersRouter from "./users";
import progressRouter from "./progress";
import dashboardRouter from "./dashboard";
import clientsRouter from "./clients";
import notificationsRouter from "./notifications";
import settingsRouter from "./settings";
import trainingTopicsRouter from "./training-topics";
import governanceRouter from "./governance";
import ownerSetupRouter from "./owner-setup";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/owner-setup", ownerSetupRouter);
router.use("/storage", storageRouter);
router.use("/courses", coursesRouter);
router.use("/courses/:courseId/lessons", lessonsRouter);
router.use("/courses/:courseId", quizzesRouter);
router.use("/lessons", lessonDetailRouter);
router.use(progressRouter);
router.use("/users", usersRouter);
router.use("/dashboard", dashboardRouter);
router.use("/clients", clientsRouter);
router.use("/notifications", notificationsRouter);
router.use("/settings", settingsRouter);
router.use("/training-topics", trainingTopicsRouter);
router.use("/governance", governanceRouter);

export default router;
