import { Icon } from "@/components/Icon";

/** How to add the app on an iPhone or iPad, where a page can't offer it. */
export function InstallSteps({ then }: { then?: string }) {
  return (
    <div className="grid gap-1.5 text-sm">
      <p>On an iPhone or iPad, add Trip Check to your Home Screen first:</p>
      <ol className="grid list-decimal gap-1 pl-5">
        <li>
          Tap Share <Icon name="share" size={16} className="inline align-[-3px]" /> in your browser
        </li>
        <li>Choose Add to Home Screen, then Add</li>
        {then && <li>{then}</li>}
      </ol>
    </div>
  );
}
