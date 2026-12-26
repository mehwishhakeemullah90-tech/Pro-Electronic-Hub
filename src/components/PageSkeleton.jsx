import Button from "./Button";
import EmptyState from "./EmptyState";

const bar = "rounded-full bg-brand-100";

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-white p-2.5 sm:rounded-[18px] sm:p-4">
      <div className="mb-1.5 aspect-square rounded-[14px] bg-card-media" />
      <div className={`h-3 w-1/3 ${bar}`} />
      <div className={`h-4 w-3/4 ${bar}`} />
      <div className={`h-3 w-1/2 ${bar}`} />
      <div className={`h-5 w-2/5 ${bar}`} />
      <div className={`mt-2 h-8 w-full sm:w-28 ${bar}`} />
    </div>
  );
}

// Shown in place of the page while the product list loads (at most about 4 seconds).
export default function PageSkeleton({ error = false }) {
  if (error)
    return (
      <section className="section-y">
        <div className="wrap">
          <EmptyState>
            <p className="mb-4">We couldn’t load the products. Please check your internet connection.</p>
            <Button onClick={() => window.location.reload()}>Try again</Button>
          </EmptyState>
        </div>
      </section>
    );

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading products…</span>
      <div aria-hidden="true" className="animate-pulse">
        <section className="bg-grad py-[clamp(44px,6vw,72px)]">
          <div className="wrap">
            <div className="mb-3.5 h-3.5 w-40 rounded-full bg-white/25" />
            <div className="mb-3 h-10 w-[min(420px,80%)] rounded-xl bg-white/30" />
            <div className="h-4 w-[min(560px,92%)] rounded-full bg-white/20" />
          </div>
        </section>
        <section className="section-y">
          <div className="wrap grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
