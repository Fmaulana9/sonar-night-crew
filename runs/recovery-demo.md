# Morning report — recovery-demo

- Model: echo (keyless, deterministic)
- Target: /home/hatch/workspace/night-shift/sample-service
- Evidence collected: 2026-12-17T10:41:44.779Z
- Workflow status: succeeded

## Facts (deterministic, trust these)

```
Missing scripts: demo
README scripts: demo, test
Defined scripts: demo:local, test
Dependency drift: none
Markers: TODO=0 FIXME=0 in 3 files
SonarQube issues: no sonar-issues.json supplied
```

## Steps
- input: succeeded
- inspect: succeeded
- review: succeeded
- output: succeeded

## Crew output (model text, verify against facts above)

{
  "id": "run_c6453069-2fbc-4f24-b268-c183fe9a4b2b",
  "sessionId": "session_2af88017-f75f-4377-85a5-62f827fa44d1",
  "traceId": "trace_d1889f0f-ce28-40de-8840-ba11f4727c30",
  "content": "Echo: {\"id\":\"run_da3ab28b-a9ef-467a-9cf5-75954652eae5\",\"sessionId\":\"session_24ef7b32-bd0d-472a-80e5-71f4999a0b7b\",\"traceId\":\"trace_388c3b02-1ab4-4662-b4ec-af223bf131ec\",\"content\":\"Echo: Evidence collected at 2026-12-17T10:41:23.937Z for /home/hatch/workspace/night-shift/sample-service:\\nMissing scripts: demo\\nREADME scripts: demo, test\\nDefined scripts: demo:local, test\\nDependency drift: none\\nMarkers: TODO=0 FIXME=0 in 3 files\\nSonarQube issues: no sonar-issues.json supplied\\n\\nInspector: explain. Reviewer: verify against this evidence.\",\"toolResults\":[],\"learningItems\":0,\"memoriesWritten\":0}",
  "toolResults": [],
  "learningItems": 0,
  "memoriesWritten": 0
}
