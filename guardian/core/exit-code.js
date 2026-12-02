/**
 * Compute the pipeline exit code from configured merge-blocking severities.
 * Unknown/unverified results always fail closed.
 */
export function getGuardianExitCode(results, config, selfValidationIncomplete = false) {
  if (selfValidationIncomplete || results.length === 0) return 1;
  if (results.some(r => ['UNKNOWN', 'NOT_TESTED', 'SKIPPED'].includes(r.status))) return 1;
  let exitCode = 0;
  for (const result of results) {
    if (!['FAIL', 'ERROR'].includes(result.status)) continue;
    const policy = config?.severity?.[result.severity];
    const blocksMerge = policy?.block_merge ?? ['critical', 'high'].includes(result.severity);
    if (!blocksMerge) continue;
    exitCode = Math.max(exitCode, policy?.exit_code ?? (result.severity === 'critical' ? 2 : 1));
  }
  return exitCode;
}
