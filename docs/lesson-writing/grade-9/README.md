# Class 9 production guide

Start with the [Sets unit and video script](sets.md). The [production report](progress.md) counts chapters across all available subjects, including optional and technical courses. It does not describe one student's required workload.

## Where work lives

- The imported [curriculum](../../../packages/content/curriculum/grade-9) owns chapter IDs, titles and provenance. Keep production edits outside this directory so a curriculum import cannot overwrite them.
- Add one JSON file here per started chapter. Copy the [Sets plan](g9-maths-01.json). List **all** intended lesson IDs in teaching order, including unwritten lessons. Keep IDs stable through title changes. Put the detailed teaching sequence and media script in a companion Markdown file. No plan is needed to list an untouched chapter.
- The [interactive lesson](../../../packages/content/lessons/grade-9/maths/g9-maths-01.json) owns the learner-facing words, answers and review state. Follow the [format](../../../packages/content/FORMAT.md). For Class 9 follow the teaching guide's तपाईं register. A fluent reader moves draft to checked, a teacher moves checked to approved. Playable drafts may already appear in the app.
- Video moves from planned to scripted when narration, visuals and pause points are written. For recorded, supply an `asset` containing a stable media ID or versioned path. Keep large masters in media storage. Verified means the final cut, both language tracks and captions have been reviewed. The player still needs video support.
- Set `qa` true only after testing the approved lesson with the verified video in both languages on a phone, including retry, replay, resume and the no-video fallback. Reset QA after content or media changes. Set `scopeReviewed` true only once a subject teacher checks the complete plan against curriculum outcomes. Reopen it when scope changes.

From the repository root run `npm run progress` and commit the report with the plan. Run `npm run progress -- --check` to detect a stale report and `npm run check` to validate lessons and code. The cross-grade chapters.csv is a legacy lesson inventory. Use the generated report for Class 9 production.

**Remaining** means no plan or lesson exists. **Ongoing** includes planning, drafts, production and review. **Done** requires reviewed scope, at least one planned lesson, all lesson QA passed and no unplanned drafts. Done tracks production readiness. Publication is a separate release decision.

## Keep learning evidence separate

Do not put student records in the public repo. For a later learner dashboard, record lesson version, stable step ID, first independent response, hints, retries and later recall separately in private learner storage. Resume position can tell us where to continue. A completed video cannot tell us whether the learner can solve a new problem. Avoid a mastery label until a teacher has piloted the checks.
