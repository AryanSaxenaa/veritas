import React from 'react';
import Hero from '../components/Hero';
import ConceptualScroll from '../components/ConceptualScroll';
import InteractiveDiagram from '../components/InteractiveDiagram';
import FeatureCarousel from '../components/FeatureCarousel';

const Home: React.FC = () => {
    // Home no longer manages the specialized background/cursor logic itself,
    // as it is now lifted to Layout.
    // However, Home has specific scroll components that fit well within the main slot.
    return (
        <>
            <Hero />
            <ConceptualScroll />
            <InteractiveDiagram />
            <FeatureCarousel />
        </>
    );
};

export default Home;
