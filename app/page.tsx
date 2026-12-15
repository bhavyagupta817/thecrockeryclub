import Storefront from "../src/components/Storefront";

// No route segment config here: this project uses Next 16 Cache
// Components, where `export const dynamic = "force-dynamic"` is not
// compatible (the build rejects it). Freshness is guaranteed because
// the client Storefront component fetches live Supabase inventory on
// mount via useEffect — product data is never part of the prerendered
// HTML, so newly added products appear immediately without a redeploy.
export default function Home() {
  return <Storefront />;
}
