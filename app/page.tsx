import { Card, Status } from "@/components/ui";

export default function Home() {
  return (
    <>
      <header className="h-[150px] px-2">
        <h1 className="font-semibold text-[26px] tracking-[-.025em]">Trip Check</h1>
      </header>
      <Card tone="ok" className="p-[22px]">
        <Status tone="ok">Live soon</Status>
        <p className="mt-4 font-semibold text-[32px] leading-[1.06] tracking-[-.035em]">
          Is my trip okay right now?
        </p>
      </Card>
    </>
  );
}
