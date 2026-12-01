## 🛡️ Guardian Report

**Overall:** {{overall_health}}

### ❌ Failures ({{failures.length}})
{{#if failures.length}}
| Check | Severity | Message |
|-------|----------|---------|
{{#each failures}}
| `{{name}}` | {{severity}} | {{message}} |
{{/each}}
{{else}}
None
{{/if}}

### ⚠️ Unknown - Could Not Verify ({{unknowns.length}})
*UNKNOWN ≠ PASS. These checks could not complete verification.*

{{#if unknowns.length}}
| Check | Severity | Message |
|-------|----------|---------|
{{#each unknowns}}
| `{{name}}` | {{severity}} | {{message}} |
{{/each}}
{{else}}
None
{{/if}}

### 🔵 Not Tested ({{not_tested.length}})
*NOT TESTED ≠ PASS. These areas lack test coverage.*

{{#if not_tested.length}}
| Check | Severity | Message |
|-------|----------|---------|
{{#each not_tested}}
| `{{name}}` | {{severity}} | {{message}} |
{{/each}}
{{else}}
None
{{/if}}

### ✅ Passed ({{passes.length}})
<details><summary>Show passed checks</summary>

| Check | Severity |
|-------|----------|
{{#each passes}}
| `{{name}}` | {{severity}} |
{{/each}}
</details>

---

*Guardian: Never lies about the health of OrderDesk.*  
*Report generated at {{timestamp}}*