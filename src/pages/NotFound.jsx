import { ButtonLink } from "../components/Button";
import PageHero from "../components/PageHero";
import useDocumentTitle from "../hooks/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <>
      <PageHero title="Page not found" subtitle="The page you are looking for does not exist or has moved." crumbs={[{ label: "Home", to: "/" }, { label: "404" }]} />
      <section className="section-y">
        <div className="wrap flex flex-wrap gap-3">
          <ButtonLink to="/">Go to home</ButtonLink>
          <ButtonLink to="/products" variant="outline">Browse products</ButtonLink>
        </div>
      </section>
    </>
  );
}
