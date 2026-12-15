import HelpBand from "../components/HelpBand";
import PageHero from "../components/PageHero";
import useDocumentTitle from "../hooks/useDocumentTitle";

export default function About() {
  useDocumentTitle("About");
  return (
    <>
      <PageHero title="About Pro Electronic Hub" subtitle="Haier home appliances for every corner of your home." crumbs={[{ label: "Home", to: "/" }, { label: "About" }]} />
      <section className="section-y">
        <div className="wrap max-w-[860px]">
          <p className="mb-4">
            Pro Electronic Hub brings together Haier refrigerators, air conditioners, washing machines, LED TVs and deep freezers in one easy-to-browse catalogue, so you can compare official
            specifications and find an authorised dealer near you.
          </p>
          {/* TODO: add your company story, location and team details */}
          <p className="rounded-xl bg-[#FFF4E0] px-4 py-3 text-sm text-[#7A4A00]">Add your company story, location and team details here before launch.</p>
        </div>
      </section>
      <HelpBand />
    </>
  );
}
