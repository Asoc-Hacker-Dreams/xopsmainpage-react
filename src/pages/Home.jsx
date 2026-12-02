import React from 'react';
import XOpsSection from "../components/XOpsSection";
import EcosystemSection from "../components/EcosystemSection";
import EditionsSection from "../components/EditionsSection";
import Themes from "../components/Themes";
import Ubication from "../components/Ubication";
import Collaborators from "../components/Collaborators";
import LastEditionData from "../components/LastEditionData";
import PricingTable from "../components/PricingTable";
import SponsorEcosystemBenefits from "../components/SponsorEcosystemBenefits";
import SEO from "../components/SEO";
import "../styles/SponsorEcosystemOverrides.css";


const Home = () => {

  return (
    <>
      <SEO
        title="X-Ops Conference · Madrid aplazado · Dubái 2027"
        description="Aviso oficial: X-Ops Madrid 2026 se aplaza, nueva fecha por confirmar. X-Ops Dubai 2026 se celebró el 30 de noviembre de 2026 y X-Ops Dubai 2027 se anuncia para finales de noviembre de 2027."
        path="/"
        image="https://xopsconference.com/icon-512x512.png"
        keywords="X-Ops Conference, DevOps, DevSecOps, AIOps, MLOps, Platform Engineering, Ciberseguridad, SecOps, Kubernetes, Madrid, Dubai, Dubai 2027, conferencia tecnología"
        lang="es"
        alternates={[
          { hrefLang: 'es', href: 'https://xopsconference.com/' },
          { hrefLang: 'en', href: 'https://xopsconference.com/' },
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "url": "https://madrid.xopsconference.com",
              "name": "X-Ops Madrid 2026"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "url": "https://xopsconference.com/dubai",
              "name": "X-Ops Dubai 2027"
            }
          ]
        }}
      />
      <XOpsSection />
      <EcosystemSection />
      <EditionsSection />

      <Themes />
      <Ubication />
      <LastEditionData />
      <PricingTable />
      <SponsorEcosystemBenefits />
      <Collaborators />
    </>
  );
};

export default Home;
