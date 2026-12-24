# Progress

- **Phase 1, done:** login, signup, waiting for approval, home, teachers (admin)
- **Phase 2, done:** new test, upload, arrange pages, confirm students
- **Phase 3, built, waiting for the first real check:** confirm answers and marks, mark where each student starts, check, see results, cost and problems
- **Phase 4, done:** review, approve, download report, past results
- **Phase 5, built, waiting for owner's sheet:** Google Sheet status on the "Cost and problems" screen
- **Phase 6, done:** change password, forgot password; web code in student papers never runs
- **Phase 7, ready but not online:** `npm run release` puts the finished website into the backend; steps are in GOING-LIVE.md of the backend

Full status: [backend PROGRESS.md](https://github.com/dreamline-automation/dreamline-question-paper-checker-backend/blob/main/PROGRESS.md)
- Taking photos with the phone camera, page by page (`src/components/Uploader.jsx`)
- Automatic marking: staff see marks and notes; only the admin gets the Change buttons
- Choose the student from the Dreamline Tracker list (`src/components/StudentPicker.jsx`)
- Phone use: can be added to the home screen, one "Make report" button, "Share report" (WhatsApp), questions folded away; staff skip the answers screen
