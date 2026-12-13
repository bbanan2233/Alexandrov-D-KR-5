try {
  const response = await fetch('http://127.0.0.1:5505/health/live', {
    signal: AbortSignal.timeout(2000),
  });
  if (!response.ok) {
    process.exitCode = 1;
  }
} catch {
  process.exitCode = 1;
}
