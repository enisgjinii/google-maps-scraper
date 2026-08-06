import type { FieldKey, JobState } from "@/lib/api";
import {
  Briefcase,
  Building2,
  Code2,
  Dumbbell,
  Gavel,
  Globe2,
  Headphones,
  Landmark,
  Mic2,
  Scale,
  Scissors,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Stethoscope,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export const FIELD_LABELS: Record<FieldKey, { title: string; hint: string }> = {
  name: { title: "Business name", hint: "Company or place name" },
  email: { title: "Email", hint: "Pulled from their website" },
  phone: { title: "Phone number", hint: "From Google Maps" },
  address: { title: "Street address", hint: "Full mailing address" },
  website: { title: "Website", hint: "Business website URL" },
  category: { title: "Lead type", hint: "Which list they came from" },
  maps_url: { title: "Google Maps link", hint: "Open the listing" },
  place_id: { title: "Listing ID", hint: "Internal Maps identifier" },
  city: { title: "City", hint: "City when available" },
  state: { title: "State", hint: "US state code" },
  country: { title: "Country", hint: "Country code" },
};

const CATEGORY_META: Record<
  string,
  { icon: LucideIcon; blurb: string; accent: string }
> = {
  "marketing-agency": {
    icon: Sparkles,
    blurb: "Digital & advertising agencies",
    accent: "bg-teal-500/15 text-teal-700",
  },
  "website-agency": {
    icon: Globe2,
    blurb: "Agencies that build websites",
    accent: "bg-sky-500/15 text-sky-700",
  },
  "shopify-store": {
    icon: ShoppingBag,
    blurb: "Shopify shops and Shopify experts",
    accent: "bg-emerald-500/15 text-emerald-700",
  },
  "ecommerce-store": {
    icon: Store,
    blurb: "Online stores and e‑commerce teams",
    accent: "bg-violet-500/15 text-violet-700",
  },
  "seo-agency": {
    icon: Search,
    blurb: "SEO and search marketing firms",
    accent: "bg-amber-500/15 text-amber-800",
  },
  "software-company": {
    icon: Code2,
    blurb: "Software and SaaS companies",
    accent: "bg-indigo-500/15 text-indigo-700",
  },
  "web-designer": {
    icon: Briefcase,
    blurb: "Independent web designers",
    accent: "bg-cyan-500/15 text-cyan-700",
  },
  restaurant: {
    icon: UtensilsCrossed,
    blurb: "Restaurants, cafes, and bistros",
    accent: "bg-orange-500/15 text-orange-700",
  },
  "dental-clinic": {
    icon: Stethoscope,
    blurb: "Dentists and dental offices",
    accent: "bg-rose-500/15 text-rose-700",
  },
  "real-estate-agency": {
    icon: Building2,
    blurb: "Realtors and brokerages",
    accent: "bg-blue-500/15 text-blue-700",
  },
  "gym-fitness": {
    icon: Dumbbell,
    blurb: "Gyms and fitness studios",
    accent: "bg-lime-500/15 text-lime-800",
  },
  "salon-spa": {
    icon: Scissors,
    blurb: "Hair salons, beauty, and spas",
    accent: "bg-pink-500/15 text-pink-700",
  },
  "law-firm": {
    icon: Gavel,
    blurb: "Law offices and attorneys",
    accent: "bg-stone-500/15 text-stone-700",
  },
  "accounting-firm": {
    icon: Scale,
    blurb: "CPAs and accounting firms",
    accent: "bg-slate-500/15 text-slate-700",
  },
  "book-publisher": {
    icon: Landmark,
    blurb: "Book publishers",
    accent: "bg-yellow-500/15 text-yellow-800",
  },
  "literary-agency": {
    icon: Briefcase,
    blurb: "Literary agents",
    accent: "bg-fuchsia-500/15 text-fuchsia-700",
  },
  "podcast-production": {
    icon: Mic2,
    blurb: "Podcast production studios",
    accent: "bg-red-500/15 text-red-700",
  },
  "audiobook-production": {
    icon: Headphones,
    blurb: "Audiobook recording studios",
    accent: "bg-purple-500/15 text-purple-700",
  },
};

export function categoryMeta(slug: string) {
  return (
    CATEGORY_META[slug] ?? {
      icon: Store,
      blurb: "Custom business list",
      accent: "bg-muted text-muted-foreground",
    }
  );
}

export function friendlyJobLabel(job: JobState | null): string {
  if (!job) return "Ready";
  if (job.running) {
    if (job.kind === "scrape") return "Finding businesses…";
    if (job.kind === "enrich") return "Finding emails…";
    return "Preparing your list…";
  }
  if (job.exitCode === 0) {
    if (job.kind === "scrape") return "Search finished";
    if (job.kind === "enrich") return "Emails ready";
    return "List ready to download";
  }
  return "Stopped — try again";
}

export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "new-list";
}
