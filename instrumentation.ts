/** Next.js runs this once when the server starts. */
export const register = async () => {
  // Production only, so `npm run dev` never sends a second copy.
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  if (process.env.SCHEDULE_ENABLED !== 'true') return;

  const { startScheduler } = await import('./lib/scheduler');
  startScheduler();
};
