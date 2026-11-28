
# ROSAIRE workflow pilot demo

**Live demo:** [Open the ROSAIRE document review workflow](https://kingbondannn-png.github.io/rosaire-workflow-demo/).

> Prototype only: all records are synthetic. The demo makes no AI/OCR calls and connects to no customer or accounting systems.

A browser-only interaction demo for the ROSAIRE document exception workflow.

## What it demonstrates

- A synthetic document queue with cross-currency examples.
- Exception flags for totals, missing purchase-order references, duplicate candidates, and low-confidence fields.
- Human review, required notes for exception overrides, local audit events, and CSV export of approved demo records.
- Responsive Quiet Luxury styling using ROSAIRE's ivory, espresso, and restrained champagne palette.

## Data and connections

This is a prototype, not production software. It contains synthetic records only. It makes no AI/OCR calls and connects to no customer systems. Decisions are stored in this browser's local storage; the CSV is a local demonstration export. No financial records are approved or posted.

Reviewer notes remain in local browser storage. Formula-like notes are escaped before CSV export so spreadsheet software treats them as text.

For a local copy, open `index.html` in a modern browser. No packages, build step, server, or external font download is required.

## Five-minute discovery walkthrough

Use this only after the interviewee has described their current process. The demo is a conversation aid, not evidence that ROSAIRE has a production system.

1. **Set expectations (30 sec):** explain that every record is synthetic and the prototype runs locally. Ask the interviewee not to share real invoices, personal data, or confidential information.
2. **Show a clear record (1 min):** select a record with no flagged exceptions. Ask whether these fields and approval steps match their real workflow, and what is missing.
3. **Show an exception (2 min):** select an amount mismatch or missing purchase order. Walk through the flagged check, reviewer note, and human decision. Ask who would resolve this case today, what happens if it waits, and how often this occurs.
4. **Show the boundary (1 min):** point out that approval only adds a synthetic row to a local CSV; nothing is sent to accounting or another system. Ask what controls, audit evidence, or handoffs would be required before a real pilot.
5. **Ask for evidence (30 sec):** ask how they currently measure volume and handling time, who owns the process and budget, and what a safe, bounded paid pilot would need to prove. Record only their answers and agreed next step; do not imply a commitment.

After the walkthrough, use the interview guide and discovery worksheet to record evidence. Treat compliments or general interest as feedback, not purchase intent. Reset the sample queue before the next walkthrough; do not enter live customer data.
