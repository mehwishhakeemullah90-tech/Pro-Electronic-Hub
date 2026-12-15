import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import HelpBand from "../components/HelpBand";
import PageHero from "../components/PageHero";
import useDocumentTitle from "../hooks/useDocumentTitle";

export default function DealerLocator() {
  useDocumentTitle("Find a dealer");
  return (
    <>
      <PageHero title="Find a dealer" subtitle="Locate an authorised Pro Electronic Hub dealer in your city." crumbs={[{ label: "Home", to: "/" }, { label: "Dealer locator" }]} />
      <section className="section-y">
        <div className="wrap">
          {/* TODO: add real dealer names, cities, addresses and phone numbers */}
          <EmptyState>
            Dealer list coming soon. Please <Link to="/contact">contact us</Link> and we will direct you to the nearest authorised dealer.
          </EmptyState>
        </div>
      </section>
      <HelpBand />
    </>
  );
}
