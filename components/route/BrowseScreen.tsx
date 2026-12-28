"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import type { Route } from "@/lib/types";
import { Icon } from "../Icon";
import { Card, Chip, Empty, LineDot, PageHeader, RouteBadge } from "../ui";
import { findRoutes, GROUPS, type GroupId } from "./groups";

const FILTERS: { id: GroupId | "all"; name: string }[] = [{ id: "all", name: "All" }, ...GROUPS];

export function BrowseScreen({ routes }: { routes: Route[] }) {
  const [text, setText] = useState("");
  const [only, setOnly] = useState<GroupId | "all">("all");
  const wanted = useDeferredValue(text);
  const groups = useMemo(() => findRoutes(routes, wanted, only), [routes, wanted, only]);
  return (
    <>
      <PageHeader title="Routes" />
      <label className="glass flex min-h-14 items-center gap-3 rounded-[20px]! px-4 focus-within:outline-3 focus-within:outline-teal">
        <Icon name="search" size={20} />
        <span className="sr-only">Find a route</span>
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Find a route by number or name"
          className="min-h-12 w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-mute"
        />
      </label>
      <fieldset aria-label="Show" className="m-0 flex flex-wrap gap-2 p-0">
        {FILTERS.map(({ id, name }) => (
          <Chip key={id} on={only === id} onClick={() => setOnly(id)}>
            {name}
          </Chip>
        ))}
      </fieldset>
      {groups.length === 0 && (
        <Empty title="No route fits that">
          Try its number, or part of its name. For a stop or a station, use{" "}
          <Link href="/search" className="font-semibold text-teal">
            Search
          </Link>
          .
        </Empty>
      )}
      {groups.map((group) => (
        <Card key={group.id} className="pb-2!">
          <h2 className="font-semibold text-base">{group.name}</h2>
          <ul className="mt-1 list-none divide-y divide-line p-0">
            {group.routes.map((route) => (
              <li
                key={route.id}
                className="[content-visibility:auto] [contain-intrinsic-height:48px]"
              >
                <Link
                  href={`/routes/${route.id}`}
                  prefetch={false}
                  className="flex min-h-12 items-center gap-3 text-ink no-underline"
                >
                  <span className="flex w-[52px] flex-none">
                    {route.mode === "subway" ? (
                      <LineDot id={route.id} size={30} />
                    ) : (
                      <RouteBadge id={route.id} mode={route.mode} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">{route.name}</span>
                  <Icon name="next" size={17} className="text-mute" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
