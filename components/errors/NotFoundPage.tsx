import { ButtonLink } from "../ui";
import { ErrorPage } from "./ErrorPage";

/** The 404 page, in words that fit what is missing. */
export function NotFoundPage({ what, text }: { what: string; text: string }) {
  return (
    <ErrorPage code={404} title={`We can't find that ${what}`} text={text}>
      <ButtonLink href="/search">Search routes and stops</ButtonLink>
      <ButtonLink href="/" kind="quiet">
        Go to Home
      </ButtonLink>
    </ErrorPage>
  );
}
