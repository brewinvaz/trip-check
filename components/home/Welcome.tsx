import Link from "next/link";
import { Icon } from "@/components/Icon";
import { ButtonLink, Card } from "@/components/ui";

const HEADLINE = "text-balance font-semibold text-[32px] leading-[1.06] tracking-[-.035em]";

/** What the app does and who it is for, before anyone has an account. */
export function SignedOut() {
  return (
    <>
      <Card tone="teal" className="p-[22px]">
        <h2 className={HEADLINE}>Is my trip okay right now?</h2>
        <p className="mt-3 text-pretty">
          For anyone who takes the TTC. Save your commute once, and this screen answers yes or no
          before you leave, from live times and alerts.
        </p>
        <ButtonLink href="/signin?next=/commutes/new" className="mt-5 w-full">
          Sign in and set up a commute
        </ButtonLink>
        <p className="mt-3 text-center text-[13.5px] text-mute">
          We email you a code. There is no password.
        </p>
      </Card>
      <Card className="flex min-h-[58px] items-center gap-3 px-[18px] py-3">
        <Icon name="search" />
        <Link
          href="/search"
          className="flex-1 text-mute no-underline after:absolute after:inset-0 after:rounded-[inherit]"
        >
          Where are you going from?
        </Link>
        <Icon name="next" size={16} className="text-mute" />
      </Card>
    </>
  );
}

export function FirstCommute() {
  return (
    <Card tone="teal" className="p-[22px]">
      <h2 className={HEADLINE}>Which trip should we check?</h2>
      <p className="mt-3 text-pretty">
        Tell us where you get on, what you take and where you get off. Then this screen says if your
        trip is okay each time you open it.
      </p>
      <ButtonLink href="/commutes/new" className="mt-5 w-full">
        Add your first commute
      </ButtonLink>
    </Card>
  );
}

/** The owner's own words. Don't edit them. */
export function WhyIMadeThis() {
  return (
    <Card className="p-[22px]">
      <h2 className="font-semibold text-[17px]">Why I made this</h2>
      <figure className="m-0 mt-2.5">
        <blockquote className="m-0 text-pretty text-[17px] leading-relaxed">
          “My wife takes transit to work and to pick up our kids from school. When there's a delay
          or a closure, our kids are the ones left waiting. I made this so we know before we leave.”
        </blockquote>
        <figcaption className="mt-3 text-mute">Brewin</figcaption>
      </figure>
    </Card>
  );
}
