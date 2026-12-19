# LOOP_LOG.md — Per-task loop record (derived by the scribe)

Rows are added when a task enters the loop and updated at every VERDICT. Rounds = verify attempts. Result values: `PASS`, `FAIL (→ FIX)`, `ESCALATED`.

| Task | Builder | Verifier | Round | Verdict | Defects raised | Evidence ref | Final |
|---|---|---|---|---|---|---|---|
| T-001 | builder-infra | verifier | 2 | PASS | D-1 (fixed round 2) | EVT-20261212T0803Z-verifier-002 | PASS |
| T-002 | builder-infra | verifier | 1 | PASS | none | EVT-20261212T0758Z-verifier-001 | PASS |
| T-003 | builder-infra | verifier | 1 | PASS | none | EVT-20261212T0758Z-verifier-001 | PASS |
| T-004 | builder-auth | verifier | 1 | PASS | none | EVT-20261212T0758Z-verifier-001 | PASS |
| T-005 | builder-auth | verifier | 1 | PASS | none | EVT-20261212T0758Z-verifier-001 | PASS |
| T-006 | builder-infra | verifier | 1 | PASS | none | EVT-20261212T0758Z-verifier-001 | PASS |
| T-010 | builder-data | verifier-1 | 1 | PASS | none | EVT-20261219T1852Z-verifier-003 | PASS |
| T-011 | builder-data | verifier-1 | 1 | PASS | none | EVT-20261219T1852Z-verifier-003 | PASS |
| T-012 | builder-data | verifier-1 | 1 | PASS | none | EVT-20261219T1852Z-verifier-003 | PASS |
| T-013 | builder-data | verifier-1 | 1 | PASS | none | EVT-20261219T1852Z-verifier-003 | PASS |
| T-014 | builder-data | verifier-1 | 1 | PASS | none | EVT-20261219T1852Z-verifier-003 | PASS |
| T-020 | builder-engine | verifier | 1 | PASS | none | EVT-20261219T1859Z-verifier-004 | PASS |
| T-021 | builder-engine | verifier | 1 | PASS | none | EVT-20261219T1859Z-verifier-004 | PASS |
| T-022 | builder-engine | verifier | 1 | PASS | none | EVT-20261219T1859Z-verifier-004 | PASS |
| T-023 | builder-ai | verifier | 1 | FAIL (→ FIX) | D-1 (@google/genai in dist/index.html importmap) | EVT-20261219T1859Z-verifier-004 | FIXING |
| T-024 | builder-engine | verifier | 1 | PASS | none | EVT-20261219T1859Z-verifier-004 | PASS |
| T-030 | | | | | | | TODO |
| T-031 | | | | | | | TODO |
| T-032 | | | | | | | TODO |
| T-033 | | | | | | | TODO |
| T-034 | | | | | | | TODO |
