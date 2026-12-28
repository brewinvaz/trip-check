import { Home } from "@/components/home/Home";
import { commuteAnswers } from "@/lib/server/commutes";
import { getCounts } from "@/lib/server/counts";
import { getLineStatuses } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";
import { pageUser } from "@/lib/server/session";

export default async function Page() {
  const user = await pageUser();
  const [answers, lines, counts] = await Promise.all([
    user ? first(commuteAnswers(user)) : undefined,
    first(getLineStatuses()),
    first(getCounts()),
  ]);
  return (
    <Home
      signedIn={user !== null}
      answers={answers}
      lines={lines}
      counts={counts}
      now={Date.now()}
    />
  );
}
