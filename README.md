# IssueMate AI

Triages open GitHub issues and writes a daily report.

## How it works
Four steps run through Omega workflows:
1. Fetch open issues from facebook/react
2. Categorize them using keyword rules
3. Flag possible duplicates by comparing titles
4. Save the report to `reports/latest.md`

Progress is checkpointed in `logs/state.json`, so an interrupted run resumes after the last completed step.

## Run it
Needs Node 22.18 or higher.

    npm install
    npm start

## Run log
See `runs/night-run.txt`. The unattended run uses an earlier version, started at 7:07 PM IST on 23 Dec, and is shorter than the required 6 hours.

## Tools used
Tirion, Omega, SonarQube Cloud, ChatGPT, Claude
