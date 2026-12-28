import { ButtonLink, Empty, PageHeader } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Commute" back="/" />
      <Empty title="We can't find that commute">
        <p className="mb-4">It may have been deleted, or it belongs to another account.</p>
        <ButtonLink href="/" kind="quiet">
          See your commutes
        </ButtonLink>
      </Empty>
    </>
  );
}
