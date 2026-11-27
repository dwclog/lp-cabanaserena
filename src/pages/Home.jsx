import { useEffect } from 'react';
import { useSiteData } from '../context/SiteData.jsx';
import Hero from '../components/sections/Hero.jsx';
import About from '../components/sections/About.jsx';
import Gallery from '../components/sections/Gallery.jsx';
import Amenities from '../components/sections/Amenities.jsx';
import Outdoor from '../components/sections/Outdoor.jsx';
import Family from '../components/sections/Family.jsx';
import Tariff from '../components/sections/Tariff.jsx';
import Packages from '../components/sections/Packages.jsx';
import Location from '../components/sections/Location.jsx';
import Faq from '../components/sections/Faq.jsx';
import FinalCta from '../components/sections/FinalCta.jsx';
import MobileBar from '../components/MobileBar.jsx';

export default function Home() {
  const { site } = useSiteData();
  const info = site.generalInfo;

  useEffect(() => {
    document.title = 'Cabana Serena: lazer e hospedagem para casais';
  }, []);

  return (
    <>
      <Hero info={info} />
      <About info={info} outdoor={site.outdoor} />
      <Gallery photos={site.gallery} />
      <Amenities areas={site.amenities} />
      <Outdoor areas={site.outdoor} />
      <Family blocks={site.childrenInfo} intro={info.childrenIntro} />
      <Tariff tariff={site.tariff} />
      <Packages packages={site.packages} />
      <Location info={info} />
      <Faq items={site.faq} />
      <FinalCta info={info} />
      <MobileBar />
    </>
  );
}
