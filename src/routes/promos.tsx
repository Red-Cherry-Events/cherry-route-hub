import { ogImageMeta, appOgImageUrl, OG_SITE } from "@/lib/og";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ui-bits";
import { SponsorScroller } from "@/components/sponsor-scroller";
import { useAdminStore } from "@/lib/store";
import { useHydratedStore } from "@/lib/use-hydrated-store";
import { PromoCodeCard } from "@/components/promo-code-card";
import { useShuffledPromos } from "@/lib/use-shuffled-promos";
import { isPromoLive, toEventPromo, type EventPromo } from "@/lib/event-promos";


export const Route = createFileRoute("/promos")({
  head: () => ({
    meta: [
      ...ogImageMeta(appOgImageUrl("Supplier promos", "Discount codes from our partners"), "Supplier promos"),
      { title: "Supplier Promos — Red Cherry Events" },
      { name: "description", content: "Discount codes and offers from Red Cherry sponsors and suppliers." },
      { property: "og:title", content: "Supplier Promos — Red Cherry Events" },
      { property: "og:description", content: "Discount codes and offers from Red Cherry sponsors and suppliers." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${OG_SITE}/promos` },
    ],
    links: [{ rel: "canonical", href: `${OG_SITE}/promos` }],
  }),
  component: Promos,
});

function Promos() {
  useHydratedStore();
  const storePromos = useAdminStore((s) => s.promos);

  const mapped: EventPromo[] = storePromos.filter(isPromoLive).map(toEventPromo);

  const promos = useShuffledPromos(mapped);

  return (
    <div>
      <PageHeader title="Supplier Promos" subtitle="Perks from our sponsors" />
      {/* The full list is the page; a carousel of the same offers above it only repeated them. */}
      <ul className="grid grid-cols-1 gap-3 px-5 py-5">

        {promos.map((promo: EventPromo) => (
          <li key={promo.id} className="min-w-0">
            <PromoCodeCard promo={promo} />
          </li>
        ))}
      </ul>

      <SponsorScroller title="Our sponsors" />
      <div className="pb-6" />
    </div>
  );
}
