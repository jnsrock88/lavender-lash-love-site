import { BookingCTA, PageHero } from "../components/PageElements";
import { LightboxGallery } from "../components/LightboxGallery";
import { media } from "../media";

export const metadata = {
  title: "Gallery | Lavender Lash Love",
  description: "A curated portfolio of Lavender Lash Love artistry.",
};

export default function GalleryPage() {
  return (
    <main id="main" className="inner-page">
      <PageHero
        eyebrow="Selected work"
        title="Portraits in softness, shape, and light."
        intro="A curated study of detail and expression. Current images are temporary selections from Lavender Lash Love’s existing portfolio."
        image={media.pageHeroes.gallery}
        imageAlt="Client portrait showcasing a finished custom eyelash extension set"
        imageFit="contain"
        label="Approved client portrait"
      />
      <section className="portfolio section-pad" aria-label="Lash artistry portfolio">
        <LightboxGallery />
      </section>
      <BookingCTA title="Let’s create your portrait." />
    </main>
  );
}
