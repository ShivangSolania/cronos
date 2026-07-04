## God Nodes (most connected - your core abstractions)
1. `FetchImpl` - 88 edges
2. `Model` - 65 edges
3. `AgentSession` - 61 edges
4. `InteractiveMode` - 57 edges
5. `ToolSession` - 51 edges
6. `Container` - 50 edges
7. `Component` - 49 edges
8. `AgentTool` - 48 edges
9. `Api` - 41 edges
10. `InteractiveModeContext` - 33 edges

## Surprising Connections (you probably didn't know these)
- `Agent` --references--> `AgentTurnEndContext`  [EXTRACTED]
  packages/agent/src/agent.ts → packages/agent/src/types.ts
- `ServiceTierChangeEntry` --references--> `ServiceTier`  [EXTRACTED]
  packages/agent/src/compaction/entries.ts → packages/ai/src/types.ts
- `ProxyStreamOptions` --references--> `FetchImpl`  [EXTRACTED]
  packages/agent/src/proxy.ts → packages/catalog/src/types.ts
- `TelemetryAttributeContext` --references--> `Model`  [EXTRACTED]
  packages/agent/src/telemetry.ts → packages/catalog/src/types.ts
- `SessionContext` --references--> `AgentMessage`  [EXTRACTED]
  packages/coding-agent/src/session/session-context.ts → packages/agent/src/types.ts

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `InteractiveMode` connect `Community 9` to `Community 2`, `Community 5`, `Community 7`, `Community 8`, `Community 10`, `Community 16`, `Community 18`, `Community 24`, `Community 29`, `Community 35`, `Community 38`, `Community 40`, `Community 41`, `Community 44`, `Community 45`, `Community 46`, `Community 47`, `Community 48`, `Community 73`, `Community 95`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `Component` connect `Community 5` to `Community 34`, `Community 37`, `Community 40`, `Community 73`, `Community 9`, `Community 10`, `Community 8`, `Community 46`, `Community 47`, `Community 48`, `Community 51`, `Community 29`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Model` connect `Community 2` to `Community 64`, `Community 33`, `Community 34`, `Community 7`, `Community 200`, `Community 9`, `Community 41`, `Community 11`, `Community 176`, `Community 49`, `Community 18`, `Community 16`, `Community 84`, `Community 22`, `Community 87`, `Community 25`, `Community 122`, `Community 59`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **What connects `helloExtension`, `myPlugin`, `safetyHook` to the rest of the system?**
  _9518 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.030303030303030304 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.050072568940493466 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08326530612244898 - nodes in this community are weakly interconnected._