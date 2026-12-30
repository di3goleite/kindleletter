import { env } from "../src/lib/env";

async function tick() {
  const response = await fetch(`${env.appUrl}/api/cron/tick`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.cronSecret}` },
  });
  const data = await response.json();
  console.log(new Date().toISOString(), data);
}

await tick();
setInterval(() => {
  tick().catch((error) => console.error(error));
}, 15 * 60 * 1000);
