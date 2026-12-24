import { createSite } from './site.mjs';

const app = createSite();
if (import.meta.main && !process.env.VERCEL) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, '127.0.0.1', () => console.log('Overline at http://localhost:' + port));
}
export default app;
